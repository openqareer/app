/**
 * B878: переспрашиваем вакансии, снятые по ложному ответу HEAD (`headFalseExpiry`).
 * Открыта (есть в ленте доски и страница отвечает) — возвращаем; закрыта — ставим
 * свежую дату снятия, и чистка может её брать. `count` только считает.
 * За шаг — одна доска, чужой сервер не нагружается.
 */
import type { DatabaseSync } from 'node:sqlite';
import { createPassCursor } from '../maintenance/passCursor';
import { HEAD_TRUSTED_SINCE, LYING_HEAD_PREFIXES } from './headFalseExpiry';
import { judgeLinkOutcome, type LinkProbe } from './linkLivenessProbe';

export type HeadRecheckMode = 'off' | 'count' | 'on';

export function headRecheckMode(value: string | undefined): HeadRecheckMode {
  return value === 'on' || value === 'off' ? value : 'count';
}

export interface HeadRecheckTally {
  readonly boards: number;
  readonly unreadBoards: number;
  readonly open: number;
  readonly closed: number;
  readonly unknown: number;
}

export interface HeadRecheckDeps {
  /** Внешние id из полного чтения доски; `undefined` — доску прочесть не удалось. */
  readonly readBoard: (sourceId: string) => Promise<ReadonlySet<string> | undefined>;
  readonly probe: LinkProbe;
  readonly reopen: (ids: readonly string[]) => void;
  readonly now?: () => number;
}

interface BuriedRow {
  readonly id: string;
  readonly url: string | null;
}

const BOARD_ROWS = 200;
const BETWEEN_PASSES_MS = 24 * 60 * 60_000;
const NOTHING: HeadRecheckTally = { boards: 0, unreadBoards: 0, open: 0, closed: 0, unknown: 0 };

/** Переживает перезапуск: выкатки чаще, чем кончается проход. */
interface PassState {
  readonly prefix: number;
  readonly cursor: string;
  readonly tally: HeadRecheckTally;
  readonly finishedAt?: number;
}
const START: PassState = { prefix: 0, cursor: '', tally: NOTHING };

function isPassState(value: unknown): value is PassState {
  const state = value as PassState | null;
  return (
    typeof state?.prefix === 'number' &&
    typeof state.cursor === 'string' &&
    typeof state.tally?.boards === 'number'
  );
}
/** Строка сразу после всех с префиксом `…-` или `…:`. */
const after = (prefix: string): string =>
  prefix.slice(0, -1) + String.fromCharCode(prefix.charCodeAt(prefix.length - 1) + 1);

type Verdict = 'open' | 'closed' | 'unknown';

async function judge(
  deps: HeadRecheckDeps,
  row: BuriedRow,
  listed: ReadonlySet<string>,
): Promise<Verdict> {
  if (!listed.has(row.id)) return 'closed';
  if (!row.url) return 'unknown';
  const verdict = judgeLinkOutcome(await deps.probe(row.url), row.url).verdict;
  return verdict === 'gone' ? 'closed' : verdict;
}

/** `undefined` — доску прочесть не удалось: о её вакансиях ничего не известно. */
async function judgeBoard(deps: HeadRecheckDeps, sourceId: string, rows: readonly BuriedRow[]) {
  const listed = await deps.readBoard(sourceId).catch(() => undefined);
  if (!listed) return undefined;
  // Пустая лента при живой странице вакансии — сбой ленты, а не закрытая доска.
  if (listed.size === 0 && (await anyPageOpen(deps, rows))) return undefined;
  const ids: Record<Verdict, string[]> = { open: [], closed: [], unknown: [] };
  for (const row of rows) ids[await judge(deps, row, listed)].push(row.id);
  return ids;
}

async function anyPageOpen(deps: HeadRecheckDeps, rows: readonly BuriedRow[]): Promise<boolean> {
  for (const { url } of rows) {
    if (url && judgeLinkOutcome(await deps.probe(url), url).verdict === 'open') return true;
  }
  return false;
}

function write(
  database: DatabaseSync,
  deps: HeadRecheckDeps,
  verdicts: Record<Verdict, readonly string[]>,
): void {
  if (verdicts.open.length > 0) deps.reopen(verdicts.open);
  const stamp = database.prepare('UPDATE vacancy_pool SET expired_at = ? WHERE id = ?');
  const at = new Date((deps.now ?? Date.now)()).toISOString();
  for (const id of verdicts.closed) stamp.run(at, id);
}

function counted(
  tally: HeadRecheckTally,
  verdicts: Record<Verdict, readonly string[]> | undefined,
): HeadRecheckTally {
  if (!verdicts) return { ...tally, unreadBoards: tally.unreadBoards + 1 };
  return {
    ...tally,
    boards: tally.boards + 1,
    open: tally.open + verdicts.open.length,
    closed: tally.closed + verdicts.closed.length,
    unknown: tally.unknown + verdicts.unknown.length,
  };
}

function boardReader(database: DatabaseSync) {
  const next = database.prepare(
    `SELECT source_id AS sourceId FROM vacancy_pool
      WHERE id > ? AND id < ? AND expired_at IS NOT NULL AND expired_at < ? ORDER BY id LIMIT 1`,
  );
  const board = database.prepare(
    `SELECT p.id, i.url FROM vacancy_pool p LEFT JOIN vacancy_pool_index i ON i.id = p.id
      WHERE p.id > ? AND p.id < ? AND p.expired_at IS NOT NULL AND p.expired_at < ?
      ORDER BY p.id LIMIT ${BOARD_ROWS}`,
  );
  /** Следующая доска со снятыми за `state.cursor`; `undefined` — площадки кончились. */
  return (state: PassState) => {
    for (let { prefix, cursor } = state; prefix < LYING_HEAD_PREFIXES.length; prefix += 1) {
      const start = LYING_HEAD_PREFIXES[prefix]!;
      const found = next.get(cursor > start ? cursor : start, after(start), HEAD_TRUSTED_SINCE) as
        { sourceId: string } | undefined;
      if (found) {
        const from = `${found.sourceId}:`;
        const rows = board.all(
          cursor > from ? cursor : from,
          after(from),
          HEAD_TRUSTED_SINCE,
        ) as unknown as BuriedRow[];
        const end = rows.length === BOARD_ROWS ? rows.at(-1)!.id : after(from);
        return { sourceId: found.sourceId, rows, prefix, cursor: end };
      }
      cursor = '';
    }
    return undefined;
  };
}

export function createHeadRecheck(
  database: DatabaseSync,
  mode: Exclude<HeadRecheckMode, 'off'>,
  deps: HeadRecheckDeps,
) {
  const nextBoard = boardReader(database);
  // Режим в версии: после count → on проход идёт с начала.
  const saved = createPassCursor(database, {
    name: 'head-recheck',
    version: `1-${mode}`,
    accepts: isPassState,
  });
  const now = deps.now ?? Date.now;

  return {
    /** Одна доска. Когда площадки кончились — итог прохода, потом пауза `waitMs`. */
    async step(): Promise<HeadRecheckTally & { passFinished: boolean; waitMs?: number }> {
      let state = saved.load() ?? START;
      if (state.finishedAt !== undefined) {
        const waitMs = state.finishedAt + BETWEEN_PASSES_MS - now();
        if (waitMs > 0) return { ...state.tally, passFinished: false, waitMs };
        state = START;
      }
      const board = nextBoard(state);
      if (!board) {
        saved.save({ ...state, finishedAt: now() });
        return { ...state.tally, passFinished: true };
      }
      const verdicts = await judgeBoard(deps, board.sourceId, board.rows);
      if (verdicts && mode === 'on') write(database, deps, verdicts);
      const tally = counted(state.tally, verdicts);
      saved.save({ prefix: board.prefix, cursor: board.cursor, tally });
      return { ...tally, passFinished: false };
    },
  };
}
