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

/** Пока готовая форма открыта, следит за окном; `jobId = null` — следить не за чем. */
export function useSentWatch(jobId: string | null, onSent: (appliedAt?: string) => void): void {
  const latest = useRef(onSent);
  latest.current = onSent;
  useEffect(() => {
    if (!jobId) return undefined;
    const left = new AbortController();
    void watchUntilSent({
      check: () => checkEasyApplySent(jobId),
      onSent: (appliedAt) => latest.current(appliedAt),
      signal: left.signal,
    });
    return () => left.abort();
  }, [jobId]);
}
