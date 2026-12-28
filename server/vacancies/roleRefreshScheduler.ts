/** Правки идут серией: пересчёт ждёт, пока она допишется. */
export const ROLE_REFRESH_PAUSE_MS = 2 * 60_000;
/** Один кандидат пересчитывается не чаще: каждый пересчёт при новых фактах зовёт модель. */
export const ROLE_REFRESH_MIN_GAP_MS = 60 * 60_000;

export interface RoleRefreshScheduler {
  /** Кандидат что-то изменил. Повторы до запуска входят в тот же пересчёт. */
  schedule(candidateId: string): void;
  stop(): void;
}

export function createRoleRefreshScheduler(input: {
  readonly run: (candidateId: string) => Promise<void>;
  readonly onFailure: (errorName: string) => void;
}): RoleRefreshScheduler {
  const waiting = new Map<string, NodeJS.Timeout>();
  const lastRunMs = new Map<string, number>();
  const start = (candidateId: string): void => {
    waiting.delete(candidateId);
    lastRunMs.set(candidateId, Date.now());
    void input.run(candidateId).catch((error: unknown) => {
      input.onFailure(error instanceof Error ? error.name : 'UnknownError');
    });
  };
  return {
    schedule(candidateId) {
      if (waiting.has(candidateId)) return;
      const last = lastRunMs.get(candidateId);
      const gapMs = last === undefined ? 0 : last + ROLE_REFRESH_MIN_GAP_MS - Date.now();
      const timer = setTimeout(() => start(candidateId), Math.max(ROLE_REFRESH_PAUSE_MS, gapMs));
      timer.unref();
      waiting.set(candidateId, timer);
    },
    stop() {
      for (const timer of waiting.values()) clearTimeout(timer);
      waiting.clear();
    },
  };
}
