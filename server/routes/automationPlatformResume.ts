import { z } from 'zod';
import type { AutoApplyPlatform } from '../../shared/autoApply';
import { resumePlatform } from '../candidate/autoApplyStops';
import type { SqliteCandidateAutomationRepository } from '../candidate/sqliteCandidateAutomationRepository';
import type { RouteDeps } from './deps';

/** B922: «Продолжить» снимает остановку одной площадки. */
export const resumeQuerySchema = z.object({ platform: z.enum(['hh', 'linkedin', 'site']).optional() });

type ResumeDeps = Pick<RouteDeps, 'candidateActionRepository'> & {
  readonly automationRepository: SqliteCandidateAutomationRepository;
};

/**
 * Снимается только остановка, которую кандидат видел: другая площадка могла встать по своей причине.
 * Пауза между откликами и общая пауза остаются как были.
 */
export function resumeOnePlatform(
  { automationRepository: repository, candidateActionRepository: actions }: ResumeDeps,
  candidateId: string,
  platform: AutoApplyPlatform,
) {
  if (actions) resumePlatform(actions, candidateId, platform);
  const { emergencyPaused } = repository.schedulerRepository.getRuntime(candidateId);
  const runtime = repository.schedulerRepository.setRuntime(
    candidateId,
    emergencyPaused ? {} : { status: 'waiting', consecutiveErrors: 0, lastFailureCode: null },
  );
  return { settings: repository.getSettings(candidateId), runtime };
}
