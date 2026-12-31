import type { SqliteManualApplyRepository } from '../candidate/sqliteManualApplyRepository';
import type { AutoApplyVacancy, WaitingByHand } from '../candidate/autoApplyFill';
import { resolveSendableCluster } from '../vacancies/recordLost';
import { byHandReason, type ByHandReason } from './autoApplySiteForm';
import type { RouteDeps } from './deps';
import { MAX_OPEN_MANUAL, vacancyFacts } from './manualApplyRoutes';
import { sentApplicationFor } from './sentApplicationGuard';

type HandedVacancy = Pick<AutoApplyVacancy, 'clusterId' | 'targetUrl'>;
type Queue = Pick<SqliteManualApplyRepository, 'get' | 'listOpen' | 'enqueue' | 'markPrepared'>;

/**
 * B922: отклик, где последнее нажатие за кандидатом, встаёт в его очередь. Письмо,
 * резюме и ответы уже собраны для автоотклика, поэтому второй раз они не готовятся и лимит не тратят.
 * `false` — отдавать нечего: отклик уже отправлен, кандидат от него отказался или очередь полна.
 */
export function handToCandidate(
  deps: RouteDeps,
  queue: Queue,
  candidateId: string,
  { clusterId, targetUrl }: HandedVacancy,
  applicationId: string,
  now: Date,
  reason: ByHandReason = 'captcha',
): boolean {
  const cluster = resolveSendableCluster(deps.multiSourceEngine, clusterId);
  if (!cluster || sentApplicationFor(deps, candidateId, clusterId, cluster)) return false;
  if (deps.candidateStore.getApplication(candidateId, applicationId)?.stage !== 'saved') return false;
  const known = queue.get(candidateId, clusterId);
  if (known && known.status !== 'open') return false;
  if (!known && queue.listOpen(candidateId).length >= MAX_OPEN_MANUAL) return false;
  queue.enqueue(candidateId, clusterId, {
    ...vacancyFacts(cluster, reason, new URL(targetUrl).hostname),
    url: targetUrl,
    applicationId,
    at: now.toISOString(),
  });
  queue.markPrepared(candidateId, clusterId);
  return true;
}

/**
 * Отклики, которые ждут последнего нажатия кандидата, и сколько ещё вместит его очередь. На площадках, где
 * нажимает только человек, отклик ждёт и под другой причиной: форма могла попросить, например, вход.
 */
export function waitingForCheck(queue: Queue, candidateId: string): WaitingByHand {
  const open = queue.listOpen(candidateId);
  return {
    companies: open.filter(({ reason, url }) => reason === 'captcha' || byHandReason(url) !== null).map(({ company }) => company),
    free: Math.max(0, MAX_OPEN_MANUAL - open.length),
  };
}
