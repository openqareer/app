import { useEffect, useRef } from 'react';
import { checkEasyApplySent, type EasyApplyReport } from './easyApplyDesktop';

const PAUSE_MS = 2_000;
/** Около пятнадцати минут: столько человек может проверять готовую форму. */
const ATTEMPTS = 450;

interface SentWatch {
  readonly check: () => Promise<EasyApplyReport>;
  readonly onSent: (appliedAt?: string) => void;
  readonly signal: AbortSignal;
  readonly pause?: () => Promise<unknown>;
  readonly attempts?: number;
}

const wait = () => new Promise((resolve) => setTimeout(resolve, PAUSE_MS));

/** Ждёт, пока кандидат нажмёт «Submit application» в самом окне LinkedIn. */
export async function watchUntilSent(watch: SentWatch): Promise<void> {
  const { check, onSent, signal, pause = wait, attempts = ATTEMPTS } = watch;
  for (let attempt = 0; attempt < attempts && !signal.aborted; attempt += 1) {
    const report = await check().catch(() => null);
    if (signal.aborted || !report || report.outcome === 'failed') return;
    if (report.outcome === 'sent') return onSent(report.appliedAt ?? undefined);
    await pause();
  }
}

interface CurrentWatch {
  readonly jobId: string;
  readonly stop: AbortController;
  /** Кому сообщить: экран, открытый последним для этой вакансии. */
  readonly listener: { onSent: (appliedAt?: string) => void };
}

/** Окно LinkedIn одно, поэтому и наблюдение одно; живёт вне экрана: форму досылают и уйдя с него. */
let current: CurrentWatch | null = null;

/** Окно уходит на новое заполнение или отправку: прежняя форма в нём кончилась. */
export function stopSentWatch(): void {
  current?.stop.abort();
  current = null;
}

function startSentWatch(jobId: string, listener: CurrentWatch['listener']): void {
  stopSentWatch();
  const watch: CurrentWatch = { jobId, listener, stop: new AbortController() };
  current = watch;
  void watchUntilSent({
    check: () => checkEasyApplySent(jobId),
    onSent: (appliedAt) => watch.listener.onSent(appliedAt),
    signal: watch.stop.signal,
  }).finally(() => {
    if (current === watch) current = null;
  });
}

/**
 * Пока готовая форма открыта (`active`), следит за окном. Уход с экрана наблюдение не прекращает;
 * вернувшийся на ту же вакансию экран получает отметку вместо прежнего.
 */
export function useSentWatch(
  jobId: string | null,
  active: boolean,
  onSent: (appliedAt?: string) => void,
): void {
  const latest = useRef(onSent);
  latest.current = onSent;
  useEffect(() => {
    if (!jobId) return;
    const listener = { onSent: (appliedAt?: string) => latest.current(appliedAt) };
    if (active) startSentWatch(jobId, listener);
    else if (current?.jobId === jobId) current.listener.onSent = listener.onSent;
  }, [jobId, active]);
}
