import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type Dispatch,
  type RefObject,
  type SetStateAction,
} from 'react';
import { CoachApiError } from '../../coach/apiClient';
import { getCandidateWithMessages } from '../../coach/candidateSnapshotApi';
import {
  changeMemory,
  sendCoachTurn,
  type CandidateMemory,
  type CoachTurnStage,
  type CoachTurnSubject,
} from '../../coach/coachApi';
import { consultantTurns } from '../../journey/consultantHistory';
import type { ProfilePackageDecision, ProfilePackageView } from '../../../../shared/profilePackage';
import { PROFILE_CHANGED } from '../profile/profileChanged';
import {
  actOnPackage,
  confirmFact,
  fetchCurrentConversation,
  type PackageAction,
} from './consultantApi';
import { draftsSaved } from './packageDraftSync';
import { CONSULTATION_EXHAUSTED_CODE, CONSULTATION_FULL_CODE } from '../../tariffs/tariffQuotaApi';
import { refusalOf, type ChatMessage, type TurnRefusal } from './model';
import type { ConsultantReplyExtras } from './replyModel';

interface PendingTurn {
  readonly idempotencyKey: string;
  readonly messageId: string;
  readonly content: string;
}

/** Пока идёт фоновый разбор ответа, разговор перечитывается с этим шагом. */
export const ANALYSIS_POLL_MS = 5_000;

export type FactDecision =
  | { readonly action: 'confirm' | 'delete' }
  | { readonly action: 'correct'; readonly statement: string };

interface Feed {
  readonly messages: readonly ChatMessage[];
  readonly memory: readonly CandidateMemory[];
  /** Действия и ссылки под ответами консультанта. */
  readonly replies: readonly ConsultantReplyExtras[];
  /** Лента читается в первый раз. */
  readonly loading: boolean;
  readonly loadFailed: boolean;
  readonly reload: () => void;
  readonly decideFact: (id: string, decision: FactDecision) => Promise<void>;
  /** B930: правки профиля из рассказов, по пакету на рассказ. */
  readonly packages: readonly ProfilePackageView[];
  readonly decidePackage: (
    id: string,
    action: PackageAction,
    decision?: ProfilePackageDecision,
  ) => Promise<void>;
}

interface FeedInternals extends Feed {
  readonly alive: RefObject<boolean>;
  /** Вопрос в пути: снимок, прочитанный до него, ленту не заменяет. */
  readonly asking: { current: boolean };
  readonly refresh: () => Promise<void>;
  readonly setMessages: Dispatch<SetStateAction<readonly ChatMessage[]>>;
  /** Тема, в которую идут вопросы: у продолжённого из истории разговора — своя. */
  readonly turnStage: CoachTurnStage;
  readonly opening?: Promise<void>;
}

interface Turns {
  /** Ответ пишется: текст на эту минуту, пустая строка — ещё ни слова. */
  readonly reply: string | null;
  /** Ответ не пришёл: вопрос остаётся в ленте, «Повторить» шлёт его же. */
  readonly sendFailed: boolean;
  /** Сервер отказал: сообщения по тарифу закончились. */
  readonly refused: TurnRefusal | null;
  /** Сколько ходов завершено: по нему перечитывается остаток квоты. */
  readonly turnCount: number;
  readonly send: (text: string) => void;
  readonly retry: () => void;
}

export type DialogState = Feed & Turns;

export function withFact(
  memory: readonly CandidateMemory[],
  id: string,
  decision: FactDecision,
): CandidateMemory[] {
  if (decision.action === 'delete') return memory.filter((item) => item.id !== id);
  return memory.map((item): CandidateMemory => {
    if (item.id !== id) return item;
    return decision.action === 'correct'
      ? { ...item, status: 'corrected', statement: decision.statement }
      : { ...item, status: 'confirmed' };
  });
}

/** «Верно» идёт через историю профиля (B688), правка и удаление — прежним путём. */
export async function sendFactDecision(id: string, decision: FactDecision): Promise<void> {
  if (decision.action === 'confirm') await confirmFact(id);
  else await changeMemory(id, decision);
}

/** Компонент ещё на экране: ответ, пришедший после ухода, ленту не трогает. */
export function useAlive(): RefObject<boolean> {
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);
  return alive;
}

type SetPackages = Dispatch<SetStateAction<readonly ProfilePackageView[]>>;

/** Пакеты ленты: снимок, прочитанный до решения кандидата, решение не перекрывает. */
export function usePackages() {
  const [packages, put] = useState<readonly ProfilePackageView[]>([]);
  const version = useRef(0);
  const setPackages = useCallback<SetPackages>((next) => {
    version.current += 1;
    put(next);
  }, []);
  const reading = useCallback(() => {
    const at = version.current;
    return (next: readonly ProfilePackageView[]) => {
      if (at === version.current) put(next);
    };
  }, []);
  return { packages, setPackages, reading };
}

export const isPreparing = ({ status }: ProfilePackageView) => status === 'preparing';

/** Решение по пакету правок: новое состояние встаёт на место прежнего, профиль перечитывается. */
export function useDecidePackage(
  refresh: () => Promise<void>,
  alive: RefObject<boolean>,
  setPackages: SetPackages,
  from?: 'history',
): Feed['decidePackage'] {
  return useCallback(
    async (id: string, action: PackageAction, decision?: ProfilePackageDecision) => {
      try {
        // Отклонённую карточку можно вернуть: последнее решение по ней сохраняется раньше.
        if (action === 'dismiss') await draftsSaved();
        const next = await actOnPackage(id, action, decision, from);
        if (alive.current && next)
          setPackages((current) => current.map((item) => (item.id === id ? next : item)));
      } catch (error) {
        // Пакет уже решён в другом месте или вошёл в новый: лента показывает, как есть на сервере.
        const moved =
          error instanceof CoachApiError &&
          ['package_state_changed', 'package_not_found'].includes(error.code);
        if (!moved) throw error;
        await refresh();
      }
      if (action === 'apply' || action === 'revert')
        window.dispatchEvent(new Event(PROFILE_CHANGED));
      // Повтор заводит пакет заново, под новым номером.
      if (action === 'retry') await refresh().catch(() => undefined);
    },
    [refresh, alive, setPackages, from],
  );
}

/** Лента разговора и записи из него: первое чтение, повтор, решение по записи. */
function useFeed(stage: CoachTurnStage, opening?: Promise<void>): FeedInternals {
  const [messages, setMessages] = useState<readonly ChatMessage[]>([]);
  const [memory, setMemory] = useState<readonly CandidateMemory[]>([]);
  const [replies, setReplies] = useState<readonly ConsultantReplyExtras[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [revision, setRevision] = useState(0);
  const [analysisPending, setAnalysisPending] = useState(false);
  const [turnStage, setTurnStage] = useState(stage);
  const { packages, setPackages, reading } = usePackages();
  const alive = useAlive();
  const asking = useRef(false);

  const refresh = useCallback(async () => {
    await Promise.all([settled(opening), draftsSaved()]);
    const putPackages = reading();
    const [snapshot, current] = await Promise.all([
      getCandidateWithMessages(stage),
      fetchCurrentConversation(stage),
    ]);
    if (!alive.current) return;
    if (!asking.current) setMessages(consultantTurns(current?.messages.map(chatMessage) ?? []));
    setTurnStage(current?.stage ?? stage);
    setReplies(current?.replies ?? []);
    setAnalysisPending(current?.analysisPending ?? false);
    putPackages(current?.packages ?? []);
    setMemory(snapshot.memory);
  }, [stage, opening, reading]);

  useAnalysisPoll(analysisPending || packages.some(isPreparing), refresh);

  useEffect(() => {
    let active = true;
    refresh()
      .then(() => active && setLoadFailed(false))
      .catch(() => active && setLoadFailed(true))
      .finally(() => active && setLoading(false));
    return () => void (active = false);
  }, [refresh, revision]);

  const decideFact = useCallback(async (id: string, decision: FactDecision) => {
    await sendFactDecision(id, decision);
    if (alive.current) setMemory((current) => withFact(current, id, decision));
  }, []);
  const reload = useCallback(() => {
    setLoading(true);
    setRevision((value) => value + 1);
  }, []);

  return {
    ...{ messages, memory, replies, loading, loadFailed, reload, decideFact, packages },
    decidePackage: useDecidePackage(refresh, alive, setPackages),
    ...{ alive, asking, refresh, setMessages, turnStage, opening },
  };
}

/**
 * Действия под ответом приносит фоновый разбор эксперта и стратега: пока он идёт,
 * разговор перечитывается. Сбой чтения не трогает ленту, следующий шаг пробует снова.
 */
export function useAnalysisPoll(pending: boolean, refresh: () => Promise<void>): void {
  const [tick, setTick] = useState(0);
  useEffect(() => {
    if (!pending) return undefined;
    const timer = window.setTimeout(() => {
      refresh()
        .catch(() => undefined)
        .finally(() => setTick((value) => value + 1));
    }, ANALYSIS_POLL_MS);
    return () => window.clearTimeout(timer);
  }, [pending, refresh, tick]);
}

function chatMessage(message: ChatMessage & { readonly createdAt?: string }): ChatMessage {
  const { id, role, content, createdAt } = message;
  return createdAt ? { id, role, content, at: createdAt } : { id, role, content };
}

/** Ждёт закрытия прошлого разговора; сбой закрытия показывает панель, лента остаётся в текущем. */
async function settled(opening: Promise<void> | undefined): Promise<void> {
  await opening?.catch(() => undefined);
}

function newTurn(content: string): PendingTurn {
  return { idempotencyKey: crypto.randomUUID(), messageId: crypto.randomUUID(), content };
}

/** Отказ по тарифу; `null` — сбой другого рода. */
type TurnInput = Parameters<typeof sendCoachTurn>[0];

/** B746: объекта экрана нет у кандидата (удалён, чужой) — тот же вопрос уходит без него. */
async function sendAboutScreen(input: TurnInput) {
  try {
    return await sendCoachTurn(input);
  } catch (error) {
    const missing = error instanceof CoachApiError && error.code === 'subject_not_found';
    if (!input.subject || !missing) throw error;
    return sendCoachTurn({ ...input, subject: undefined });
  }
}

/** B786: вопрос сразу после «Новый разговор» уходит, когда прошлый разговор закрыт. */
async function sendAfter(opening: Promise<void> | undefined, input: TurnInput) {
  if (opening) await settled(opening);
  return sendAboutScreen(input);
}

function refusalIn(error: unknown): TurnRefusal | null {
  if (!(error instanceof CoachApiError)) return null;
  if (error.code === CONSULTATION_FULL_CODE) return refusalOf(error.details, 'dialog_full');
  const spent = error.code === CONSULTATION_EXHAUSTED_CODE || error.code === 'quota_exhausted';
  return spent ? refusalOf(error.details) : null;
}

function questionOf(turn: PendingTurn, content: string): ChatMessage {
  return { id: turn.messageId, role: 'user', content, at: new Date().toISOString() };
}

function answerOf(turn: PendingTurn, content: string): ChatMessage {
  return {
    id: `reply:${turn.idempotencyKey}`,
    role: 'assistant',
    content,
    at: new Date().toISOString(),
  };
}

/**
 * Отправка вопроса: ответ по мере записи, сбой с повтором тем же ключом, отказ по тарифу.
 * После ответа снимок перечитывается: с ним приходят записи в профиль из этого хода.
 */
function useTurns(feed: FeedInternals, subject: CoachTurnSubject | undefined): Turns {
  const { alive, asking, refresh, setMessages, turnStage: stage, opening } = feed;
  const [reply, setReply] = useState<string | null>(null);
  const [sendFailed, setSendFailed] = useState(false);
  const [refused, setRefused] = useState<TurnRefusal | null>(null);
  const [turnCount, setTurnCount] = useState(0);
  const pending = useRef<PendingTurn | null>(null);

  const deliver = useCallback(
    async (turn: PendingTurn) => {
      if (asking.current) return;
      asking.current = true;
      setSendFailed(false);
      setReply('');
      try {
        const onMessageText = (text: string) => alive.current && setReply(text);
        const input = { ...turn, stage, subject, onMessageText, profilePackage: true };
        const result = await sendAfter(opening, input);
        if (!alive.current) return;
        pending.current = null;
        setMessages((current) => [...current, answerOf(turn, result.message)]);
        setTurnCount((count) => count + 1);
        void refresh().catch(() => undefined);
      } catch (error) {
        if (!alive.current) return;
        const refusal = refusalIn(error);
        if (refusal) pending.current = null;
        setRefused(refusal);
        setSendFailed(!refusal);
      } finally {
        asking.current = false;
        if (alive.current) setReply(null);
      }
    },
    [stage, subject, alive, asking, refresh, setMessages, opening],
  );

  const send = useCallback(
    (content: string) => {
      if (pending.current) return;
      const turn = newTurn(content);
      pending.current = turn;
      setMessages((current) => [...current, questionOf(turn, content)]);
      void deliver(turn);
    },
    [deliver, setMessages],
  );
  const retry = useCallback(() => {
    if (pending.current) void deliver(pending.current);
  }, [deliver]);

  return { reply, sendFailed, refused, turnCount, send, retry };
}

/** Текущий разговор по теме раздела: лента, отправка с ответом по мере записи, записи в профиль. */
export function useDialog(
  stage: CoachTurnStage,
  subject?: CoachTurnSubject,
  opening?: Promise<void>,
): DialogState {
  const feed = useFeed(stage, opening);
  const turns = useTurns(feed, subject);
  const { messages, memory, replies, loading, loadFailed, reload, decideFact } = feed;
  const { packages, decidePackage } = feed;
  return {
    ...{ messages, memory, replies, loading, loadFailed, reload, decideFact },
    ...{ packages, decidePackage, ...turns },
  };
}
