import type { AutoApplyPlatform } from '../../shared/autoApply';
import type { SqliteCandidateActionRepository } from './sqliteCandidateActionRepository';
import type { SqliteCandidateAutomationRepository } from './sqliteCandidateAutomationRepository';

/** B922: почему отклики одной площадки стоят до «Продолжить»; другие площадки идут дальше. */
export interface PlatformStop {
  readonly code: string;
  /** Отклик, на котором встали; `null` — шаг нужен всей площадке: вход, проверка, язык. */
  readonly itemId: string | null;
}

const REASON = /^auto_apply:([a-z][a-z0-9_]{0,63})(?::([0-9a-f-]{36}))?$/u;
const CODE = /^[a-z][a-z0-9_]{0,63}$/u;

/** Свой выключатель автооткликов: посты, комментарии и ручные отклики он не трогает. */
const scopeOf = (candidateId: string, platform: AutoApplyPlatform): string =>
  `candidate:${candidateId}:${platform}_apply`;

export function platformStopOf(
  actions: Pick<SqliteCandidateActionRepository, 'getKillSwitch'>,
  candidateId: string,
  platform: AutoApplyPlatform,
): PlatformStop | null {
  const stored = actions.getKillSwitch(scopeOf(candidateId, platform));
  const [, code, itemId] = (stored?.active && REASON.exec(stored.reason ?? '')) || [];
  return code ? { code, itemId: itemId ?? null } : null;
}

export function stopPlatform(
  actions: Pick<SqliteCandidateActionRepository, 'setKillSwitch'>,
  candidateId: string,
  platform: AutoApplyPlatform,
  { code, itemId }: PlatformStop,
): void {
  actions.setKillSwitch(scopeOf(candidateId, platform), true, `auto_apply:${code}${itemId ? `:${itemId}` : ''}`);
}

/** «Продолжить»: кандидат увидел причину и сделал шаг. */
export function resumePlatform(
  actions: Pick<SqliteCandidateActionRepository, 'getKillSwitch' | 'setKillSwitch'>,
  candidateId: string,
  platform: AutoApplyPlatform,
): void {
  if (platformStopOf(actions, candidateId, platform)) actions.setKillSwitch(scopeOf(candidateId, platform), false);
}

/**
 * До остановок по площадкам ошибка останавливала всю серию. Такая остановка становится остановкой
 * площадки своего отклика: кандидат видит причину, и «Продолжить» её снимает.
 */
export function adoptSeriesStop(
  actions: Pick<SqliteCandidateActionRepository, 'getKillSwitch' | 'setKillSwitch'>,
  repository: SqliteCandidateAutomationRepository,
  candidateId: string,
  now: Date,
): void {
  const { schedulerRepository } = repository;
  const { status, lastFailureCode, emergencyPaused } = schedulerRepository.getRuntime(candidateId);
  if (status !== 'error' || emergencyPaused) return;
  const [failed] = schedulerRepository.listJournal(candidateId, {
    result: 'error',
    limit: 1,
    now: now.toISOString(),
  });
  const item = failed?.queueItemId ? repository.getQueueItem(candidateId, failed.queueItemId) : null;
  const platform = item?.payload.platform ?? 'hh';
  if (!platformStopOf(actions, candidateId, platform)) {
    const code = lastFailureCode && CODE.test(lastFailureCode) ? lastFailureCode : 'no_confirmation';
    stopPlatform(actions, candidateId, platform, { code, itemId: item?.id ?? null });
  }
  schedulerRepository.setRuntime(
    candidateId,
    { status: 'waiting', consecutiveErrors: 0, lastFailureCode: null },
    now.toISOString(),
  );
}
