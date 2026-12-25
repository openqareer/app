import { knownAtsAddress } from '../../shared/atsForm';
import { formatLocalDate } from '../../shared/timezoneUtils';
import { SITE_REFUSED } from '../domain/autoApply';
import type { SqliteCandidateActionRepository } from './sqliteCandidateActionRepository';
import type {
  CandidateAutomationQueueItem,
  SqliteCandidateAutomationRepository,
} from './sqliteCandidateAutomationRepository';

/** Столько отказов подряд — дело уже не в вакансии: площадка закрыла вход или сменила страницу. */
export const BOARD_REFUSALS = 3;
const DAY_MS = 24 * 60 * 60_000;

/** Площадка формы: у одних компаний свой поддомен, у других — раздел общего адреса. */
export function boardOf(url: string): string | null {
  const host = knownAtsAddress(url)?.host;
  return host ? host.split('.').slice(-2).join('.') : null;
}

export interface BoardPorts {
  readonly actions: Pick<SqliteCandidateActionRepository, 'closedReceiptsSince'>;
  readonly repository: Pick<SqliteCandidateAutomationRepository, 'getQueueItem' | 'schedulerRepository'>;
}

/**
 * B979: площадка трижды подряд за сегодня не показала форму — до завтра её отклики ждут в очереди,
 * остальные площадки идут дальше. Пауза считается по квитанциям дня и снимается сама.
 */
export function isBoardResting(
  { actions, repository }: BoardPorts,
  { candidateId, payload }: CandidateAutomationQueueItem,
  now: Date,
): boolean {
  const board = boardOf(payload.targetUrl);
  if (!board) return false;
  const { timezone } = repository.schedulerRepository.getSchedule(candidateId);
  const today = formatLocalDate(now, timezone);
  const last = actions
    .closedReceiptsSince(candidateId, 'site', new Date(now.getTime() - DAY_MS))
    .filter(({ executedAt }) => formatLocalDate(new Date(executedAt), timezone) === today)
    .filter(({ id }) => boardOf(repository.getQueueItem(candidateId, id)?.payload.targetUrl ?? '') === board)
    .slice(0, BOARD_REFUSALS);
  return last.length === BOARD_REFUSALS && last.every(({ failureCode }) => SITE_REFUSED.has(failureCode ?? ''));
}
