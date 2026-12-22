/**
 * B910: доски UKG Pro. Кроме ultipro.*, площадка отдаёт их с поддомена клиента на rec.pro.ukg.net.
 * Доску на новом домене подключают, только когда проверено, что она принадлежит компании:
 * `ukgProBoards.json` держит `confirmed` [доска, ключ компании] и `refused` [доска, ключ, причина].
 * Доски на ultipro.* читаются как раньше.
 */
import verdicts from './ukgProBoards.json';

export const UKG_PRO_ROLLOUT_START_MS = Date.UTC(2026, 11, 23);
export const UKG_PRO_BOARDS_PER_DAY = 1_000;

const REC_SUFFIX = '.rec.pro.ukg.net';
const ULTIPRO_SUFFIXES = ['.ultipro.com', '.ultipro.ca', '.ultipro.net'] as const;
/** Только буквы имён: `#`, `?` или `@` увели бы запрос на чужой хост. */
const HOST_NAME = /^[a-z0-9-]+(?:\.[a-z0-9-]+)+$/;

export function isUkgProRecHost(host: string): boolean {
  return host.toLowerCase().endsWith(REC_SUFFIX);
}

export function isUkgProHost(host: string): boolean {
  const lower = host.toLowerCase();
  if (!HOST_NAME.test(lower)) return false;
  return isUkgProRecHost(lower) || ULTIPRO_SUFFIXES.some((suffix) => lower.endsWith(suffix));
}

const CONFIRMED: ReadonlyMap<string, { companyKey: string; position: number }> = new Map(
  verdicts.confirmed.map(([board, companyKey], position) => [
    board!,
    { companyKey: companyKey!, position },
  ]),
);

/** Проверенная доска этой компании, чья очередь уже подошла: в сутки не больше тысячи новых. */
export function isUkgProRecBoardAdmitted(
  board: string,
  companyKey: string,
  nowMs: number,
): boolean {
  const verdict = CONFIRMED.get(board.toLowerCase());
  if (!verdict || verdict.companyKey !== companyKey) return false;
  const days = Math.floor((nowMs - UKG_PRO_ROLLOUT_START_MS) / 86_400_000);
  return days >= 0 && verdict.position < (days + 1) * UKG_PRO_BOARDS_PER_DAY;
}

/** Доска на rec.pro.ukg.net читается только после проверки, чья она; ultipro.* — без списка. */
export function mayReadUkgBoard(board: string, companyKey: string, nowMs: number): boolean {
  if (!isUkgProRecHost(board.split('/')[0]!)) return true;
  return isUkgProRecBoardAdmitted(board, companyKey, nowMs);
}
