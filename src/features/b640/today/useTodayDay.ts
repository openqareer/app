import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type Dispatch,
  type SetStateAction,
} from 'react';
import { API_READ_TIMEOUT_MS, apiRequestSignal, CoachApiError } from '../../coach/apiClient';
import {
  TODAY_DECISION_CHANGED,
  getTodayQueueRemainder,
  getTodaySnapshot,
  keepOpenedQueue,
  recordCandidateVisit,
  type TodaySnapshot,
} from '../../today/todayApi';

/**
 * День кандидата для нового «Сегодня». Один сбой сети или затянувшийся ответ
 * `/candidate/today` не должен прятать дела: чтение ограничено сроком ожидания
 * и само повторяется, ошибка показывается только после трёх сбоев подряд.
 * Причину сбоя пишем в консоль: молчаливый сбой на проде не разобрать.
 */
export interface TodayDay {
  readonly snapshot: TodaySnapshot | null;
  /** Прочитать день не удалось: блок показывает ошибку и «Повторить». */
  readonly failed: boolean;
  /** Растёт, когда подборка досчиталась: блок вакансий перечитывает строки (B940). */
  readonly vacanciesRevision: number;
  readonly queueRemainderLoading: boolean;
  readonly queueRemainderFailed: boolean;
  refresh(): Promise<void>;
  loadQueueRemainder(): Promise<void>;
}

const READ_ATTEMPTS = 3;
const RETRY_PAUSE_MS = 1_000;
/** B940: пока подборка считается, день перечитывается сам, но не дольше трёх минут. */
const RECOUNT_MS = 5_000;
const MAX_RECOUNT_READS = 36;

function timeZone(): string {
  return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
}

function pause(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve) => {
    const done = () => {
      clearTimeout(timer);
      signal.removeEventListener('abort', done);
      resolve();
    };
    const timer = setTimeout(done, ms);
    signal.addEventListener('abort', done, { once: true });
  });
}

/** Отказ сервера, который повтор не исправит: истёкшая сессия, нет доступа. */
function isFinal(reason: unknown): boolean {
  return reason instanceof CoachApiError && !reason.retryable;
}

function report(what: string, reason: unknown): void {
  // eslint-disable-next-line no-console -- причина сбоя нужна при разборе на проде
  console.error(`B640 today: ${what}`, reason);
}

/**
 * Читает день; при сбое сети, истёкшем ожидании и ошибке сервера пробует ещё.
 * `signal` — уход с экрана: после него не повторяем. Последнюю причину бросает вызывающему.
 */
async function readDay(signal: AbortSignal): Promise<TodaySnapshot> {
  let lastReason: unknown = null;
  for (let attempt = 1; attempt <= READ_ATTEMPTS; attempt += 1) {
    try {
      // Свой срок на каждую попытку: с переданным сигналом клиент API срок не ставит.
      return await getTodaySnapshot(timeZone(), apiRequestSignal(signal, API_READ_TIMEOUT_MS));
    } catch (reason) {
      lastReason = reason;
      if (signal.aborted || isFinal(reason)) break;
      if (attempt < READ_ATTEMPTS) await pause(RETRY_PAUSE_MS, signal);
    }
  }
  throw lastReason;
}

async function recordVisit(signal: AbortSignal): Promise<void> {
  try {
    await recordCandidateVisit(signal);
  } catch (reason) {
    // Отметка визита не должна прятать дела дня.
    if (!signal.aborted) report('recordVisit', reason);
  }
}

type SetSnapshot = Dispatch<SetStateAction<TodaySnapshot | null>>;

/** «Показать ещё» у очереди дня: следующая порция дописывается к показанной. */
function useQueueRemainder(
  snapshot: TodaySnapshot | null,
  setSnapshot: SetSnapshot,
  refresh: () => Promise<void>,
) {
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const inFlight = useRef(false);
  const load = useCallback(async () => {
    const revision = snapshot?.queueRevision;
    const offset = snapshot?.queue.length ?? 0;
    const total = snapshot?.queueTotal ?? offset;
    if (!snapshot || !revision || offset >= total || inFlight.current) return;
    inFlight.current = true;
    setLoading(true);
    setFailed(false);
    try {
      const page = await getTodayQueueRemainder(timeZone(), offset, revision);
      if (page.queueRevision !== revision || page.queueOffset !== offset) {
        await refresh();
        return;
      }
      setSnapshot((current) =>
        current?.queueRevision === revision && current.queue.length === offset
          ? { ...current, queue: [...current.queue, ...page.queue] }
          : current,
      );
    } catch (reason) {
      report('queueRemainder', reason);
      setFailed(true);
    } finally {
      inFlight.current = false;
      setLoading(false);
    }
  }, [refresh, setSnapshot, snapshot]);
  return { loading, failed, load };
}

const isRecounting = (snapshot: TodaySnapshot | null): boolean =>
  Boolean(snapshot?.vacanciesPending || snapshot?.vacanciesRefreshing);

/** Подборка досчиталась — новое число; до этого день перечитывается без ошибок на экране. */
function useRecount(snapshot: TodaySnapshot | null, setSnapshot: SetSnapshot): number {
  const [revision, setRevision] = useState(0);
  const wasRecounting = useRef(false);
  // Готовый день мог принести и не этот опрос, а перечитывание после действия человека.
  useEffect(() => {
    const recounting = isRecounting(snapshot);
    if (wasRecounting.current && !recounting) setRevision((value) => value + 1);
    wasRecounting.current = recounting;
  }, [snapshot]);
  useEffect(() => {
    // Новый день на экране (действие человека) отменяет чтение, начатое до него.
    if (!isRecounting(snapshot)) return undefined;
    const controller = new AbortController();
    const { signal } = controller;
    const follow = async () => {
      for (let read = 0; read < MAX_RECOUNT_READS; read += 1) {
        await pause(RECOUNT_MS, signal);
        if (signal.aborted) return;
        const next = await readDay(signal).catch(() => null);
        if (signal.aborted) return;
        if (!next || isRecounting(next)) continue;
        setSnapshot((shown) => keepOpenedQueue(shown, next));
        return;
      }
    };
    void follow();
    return () => controller.abort();
  }, [snapshot, setSnapshot]);
  return revision;
}

export function useTodayDay(): TodayDay {
  const [snapshot, setSnapshot] = useState<TodaySnapshot | null>(null);
  const [failed, setFailed] = useState(false);
  const unmounted = useRef<AbortController | null>(null);

  const sequence = useRef(0);

  const load = useCallback(async (signal: AbortSignal, visit: boolean) => {
    // Ответ более раннего чтения не должен перезаписать более новое.
    sequence.current += 1;
    const id = sequence.current;
    const current = () => !signal.aborted && id === sequence.current;
    setFailed(false);
    if (visit) await recordVisit(signal);
    if (!current()) return;
    try {
      const next = await readDay(signal);
      if (current()) setSnapshot(next);
    } catch (reason) {
      if (!current()) return;
      report('readDay', reason);
      setFailed(true);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    unmounted.current = controller;
    void load(controller.signal, true);
    // Действие дня выполнено на этом же экране — перечитываем очередь.
    const onDecision = () => void load(controller.signal, false);
    window.addEventListener(TODAY_DECISION_CHANGED, onDecision);
    return () => {
      window.removeEventListener(TODAY_DECISION_CHANGED, onDecision);
      controller.abort();
    };
  }, [load]);

  const refresh = useCallback(async () => {
    if (unmounted.current) await load(unmounted.current.signal, false);
  }, [load]);
  const vacanciesRevision = useRecount(snapshot, setSnapshot);
  const more = useQueueRemainder(snapshot, setSnapshot, refresh);

  return {
    snapshot,
    failed,
    vacanciesRevision,
    queueRemainderLoading: more.loading,
    queueRemainderFailed: more.failed,
    refresh,
    loadQueueRemainder: more.load,
  };
}
