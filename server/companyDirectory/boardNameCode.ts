import { NAMELESS_TALENTREEF_CLIENTS } from './boardNameSkipList';

/**
 * B969: the directory holds a board number or code where the employer's name
 * should be («21843», «21ed60f6-…», «8a7883d07625…»).
 */
const DIGITS = /^\d+$/;
const UUID = /^[0-9a-f]{8}(-?[0-9a-f]{4}){3}-?[0-9a-f]{12}$/i;
const HEX_CODE = /^(?=.*\d)[0-9a-f]{16,}$/i;

/** A value that has the form of a number or a code. */
export function isBoardCode(value: string): boolean {
  const text = value.trim();
  return DIGITS.test(text) || UUID.test(text) || HEX_CODE.test(text);
}

/**
 * The name is the code of this very board. Never judged by the look of the name alone:
 * «3M», «1C», «7-Eleven» or a company called «1440» on a board of another number stay names.
 */
export function isOwnBoardCode(name: string, board: string): boolean {
  return isBoardCode(board) && name.trim().toLowerCase() === board.trim().toLowerCase();
}

/** The same question for a company known by the ids of its sources (`ats-<provider>-<board>`). */
export function isCodeOfOneSource(name: string, sourceIds: Iterable<string>): boolean {
  if (!isBoardCode(name)) return false;
  const tail = `-${name.trim().toLowerCase()}`;
  return [...sourceIds].some((id) => id.startsWith('ats-') && id.toLowerCase().endsWith(tail));
}

export type BoardNameMode = 'off' | 'count' | 'on';

/** `OPENQAREER_BOARD_NAMES`: off (default), count — only the journal, on — renames. */
export function boardNameMode(raw = process.env.OPENQAREER_BOARD_NAMES): BoardNameMode {
  return raw === 'on' || raw === 'count' ? raw : 'off';
}

const FIRST_PORTION = 50;

/** `OPENQAREER_BOARD_NAMES_LIMIT`: how many companies may be renamed in all; `all` — every one. */
export function boardNameLimit(raw = process.env.OPENQAREER_BOARD_NAMES_LIMIT): number {
  if (raw === 'all') return Number.POSITIVE_INFINITY;
  return raw && /^\d+$/.test(raw) ? Number(raw) : FIRST_PORTION;
}

/**
 * The employer name a board states in its own answer, for a source still named by its code.
 * Only when the whole rollout is open, and only when every posting states the same one.
 */
export function statedBoardName(
  sourceName: string | undefined,
  board: string,
  stated: readonly string[],
): string {
  if (boardNameMode() !== 'on' || boardNameLimit() !== Number.POSITIVE_INFINITY) return '';
  if (!sourceName || !isOwnBoardCode(sourceName, board)) return '';
  // The only caller is TalentReef, whose board is the client id.
  if (NAMELESS_TALENTREEF_CLIENTS.has(board)) return '';
  const names = new Set(stated.map((name) => name.trim()).filter(Boolean));
  const [only] = names;
  return names.size === 1 && only && !isBoardCode(only) ? only : '';
}
