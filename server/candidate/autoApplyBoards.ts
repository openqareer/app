import { knownAtsAddress } from '../../shared/atsForm';
import { formatLocalDate } from '../../shared/timezoneUtils';
import type { SqliteCandidateActionRepository } from './sqliteCandidateActionRepository';
import type { SqliteCandidateAutomationRepository } from './sqliteCandidateAutomationRepository';

/** Столько отказов подряд — дело уже не в вакансии: площадка закрыла вход или сменила страницу. */
export const BOARD_REFUSALS = 3;
/** Сайт не открылся: столько его отклики ждут следующей пробы. */
export const BOARD_UNOPENED_REST_MS = 24 * 60 * 60_000;
const UNOPENED = /^unopened:([^ ]{1,40}) (.+)$/u;
const REASON = /^refused:(\d{4}-\d{2}-\d{2}):(\d{1,4})$/u;

/** Площадка формы: у одних компаний свой поддомен, у других — раздел общего адреса. */
function boardOf(url: string): string | null {
  const host = knownAtsAddress(url)?.host;
  return host ? host.split('.').slice(-2).join('.') : null;
}

export interface BoardPorts {
  readonly actions: Pick<SqliteCandidateActionRepository, 'getKillSwitch' | 'setKillSwitch'>;
  readonly repository: Pick<SqliteCandidateAutomationRepository, 'getQueueItem' | 'schedulerRepository'>;
}

const scopeOf = (candidateId: string, board: string): string => `candidate:${candidateId}:site_board:${board}`;

/** Сколько раз подряд площадка отказала сегодня; вчерашние отказы не в счёт. */
function refusalsToday({ actions, repository }: BoardPorts, candidateId: string, board: string, now: Date) {
  const { timezone } = repository.schedulerRepository.getSchedule(candidateId);
  const today = formatLocalDate(now, timezone);
  const [, date, count] = REASON.exec(actions.getKillSwitch(scopeOf(candidateId, board))?.reason ?? '') ?? [];
  return { today, count: date === today ? Number(count) : 0 };
}

/** Когда и на каком отклике сайт площадки последний раз не открылся. */
function lastUnopened({ actions }: BoardPorts, candidateId: string, board: string) {
  const [, since, itemId] = UNOPENED.exec(actions.getKillSwitch(scopeOf(candidateId, board))?.reason ?? '') ?? [];
  return since && itemId ? { since: Date.parse(since), itemId } : null;
}

/**
 * B979: площадка трижды подряд за сегодня не показала форму — до завтра её отклики ждут в очереди,
 * остальные площадки идут дальше. Не открылся сам сайт — ждут сутки уже после первого раза.
 * Пауза снимается сама. `formUrl` — адрес, который откроет приложение.
 */
export function isBoardResting(ports: BoardPorts, candidateId: string, formUrl: string, now: Date): boolean {
  const board = boardOf(formUrl);
  if (board === null) return false;
  const unopened = lastUnopened(ports, candidateId, board);
  if (unopened && now.getTime() - unopened.since < BOARD_UNOPENED_REST_MS) return true;
  return refusalsToday(ports, candidateId, board, now).count >= BOARD_REFUSALS;
}

/**
 * Сайт площадки не открылся: сутки отдыха. `true` — на этом же отклике он не открылся и в прошлый раз:
 * третьей пробы не будет, иначе одна недоступная страница держала бы всю площадку.
 */
export function noteBoardUnopened(
  ports: BoardPorts,
  candidateId: string,
  formUrl: string,
  itemId: string,
  now: Date,
): boolean {
  const board = boardOf(formUrl);
  if (!board) return true;
  const isAgain = lastUnopened(ports, candidateId, board)?.itemId === itemId;
  ports.actions.setKillSwitch(scopeOf(candidateId, board), false, `unopened:${now.toISOString()} ${itemId}`);
  return isAgain;
}

/** Исход отклика на площадке: отказ прибавляется, любой другой начинает счёт заново. */
export function noteBoardOutcome(
  ports: BoardPorts,
  candidateId: string,
  formUrl: string,
  isRefused: boolean,
  now: Date,
): void {
  const board = boardOf(formUrl);
  if (!board) return;
  const { today, count } = refusalsToday(ports, candidateId, board, now);
  if (!isRefused && count === 0) return;
  // Запись только ведёт счёт: общий выключатель `active` она не включает.
  ports.actions.setKillSwitch(scopeOf(candidateId, board), false, `refused:${today}:${isRefused ? count + 1 : 0}`);
}
