/**
 * B878: переспрашиваем вакансии, снятые по ложному ответу HEAD (`headFalseExpiry`).
 * Открыта (есть в ленте доски и страница отвечает) — возвращаем; закрыта — ставим
 * свежую дату снятия, и чистка может её брать. `count` только считает.
 * За шаг — одна доска, чужой сервер не нагружается.
 */
import type { DatabaseSync } from 'node:sqlite';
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
const START: HeadRecheckTally = { boards: 0, unreadBoards: 0, open: 0, closed: 0, unknown: 0 };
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
  const ids: Record<Verdict, string[]> = { open: [], closed: [], unknown: [] };
  for (const row of rows) ids[await judge(deps, row, listed)].push(row.id);
  return ids;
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

export function createHeadRecheck(
  database: DatabaseSync,
  mode: Exclude<HeadRecheckMode, 'off'>,
  deps: HeadRecheckDeps,
) {
  const next = database.prepare(
    `SELECT source_id AS sourceId FROM vacancy_pool
      WHERE id > ? AND id < ? AND expired_at IS NOT NULL AND expired_at < ? ORDER BY id LIMIT 1`,
  );
  const board = database.prepare(
    `SELECT p.id, i.url FROM vacancy_pool p LEFT JOIN vacancy_pool_index i ON i.id = p.id
      WHERE p.id > ? AND p.id < ? AND p.expired_at IS NOT NULL AND p.expired_at < ?
      ORDER BY p.id LIMIT ${BOARD_ROWS}`,
  );
  let prefix = 0;
  let cursor = '';
  let tally = START;

  return {
    /** Одна доска. Когда площадки кончились — итог прохода и начало заново. */
    async step(): Promise<HeadRecheckTally & { readonly passFinished: boolean }> {
      while (prefix < LYING_HEAD_PREFIXES.length) {
        const start = LYING_HEAD_PREFIXES[prefix]!;
        const found = next.get(
          cursor > start ? cursor : start,
          after(start),
          HEAD_TRUSTED_SINCE,
        ) as { sourceId: string } | undefined;
        if (found) {
          const from = `${found.sourceId}:`;
          const rows = board.all(
            cursor > from ? cursor : from,
            after(from),
            HEAD_TRUSTED_SINCE,
          ) as unknown as BuriedRow[];
          cursor = rows.length === BOARD_ROWS ? rows.at(-1)!.id : after(from);
          const verdicts = await judgeBoard(deps, found.sourceId, rows);
          if (verdicts && mode === 'on') write(database, deps, verdicts);
          tally = counted(tally, verdicts);
          return { ...tally, passFinished: false };
        }
        prefix += 1;
        cursor = '';
      }
      const done = tally;
      prefix = 0;
      tally = START;
      return { ...done, passFinished: true };
    },
  };
}
