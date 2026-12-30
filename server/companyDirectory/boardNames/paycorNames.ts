import type { DatabaseSync } from 'node:sqlite';
import entries from './paycorNames.json';
import { codeNamedBoards, namesakeOf, pendingRenames } from './boardNameRecords';

/**
 * B984: имена работодателей Paycor из проверенного файла: название с сайта компании и то же
 * название в двух карточках доски. `OPENQAREER_PAYCOR_NAMES`: off (по умолчанию), count (только
 * журнал), on (пишет слоем правок: журнал, откат, защита от импорта).
 */
export interface PaycorName {
  readonly board: string;
  readonly name: string;
  readonly site: string;
  readonly cards: readonly string[];
}

export type PaycorNamesMode = 'off' | 'count' | 'on';

export const PAYCOR_NAMES_ACTOR = { id: 'b984', name: 'b984' } as const;

const PER_TURN = 5;
const MAX_PENDING_RENAMES = 20;
const EVERY_MS = 60_000;

export function paycorNamesMode(raw = process.env.OPENQAREER_PAYCOR_NAMES): PaycorNamesMode {
  return raw === 'on' || raw === 'count' ? raw : 'off';
}

interface Deps {
  readonly rename: (companyKey: string, name: string) => void;
  readonly log: (fields: Record<string, unknown>, message: string) => void;
}

/**
 * Одна порция; возвращает, сколько имён взято. Уже переименованная и названная человеком компания
 * кандидатом не является. `count` проходит весь файл разом и ничего не пишет.
 */
export function applyPaycorNames(
  db: DatabaseSync,
  mode: 'count' | 'on',
  deps: Deps,
  names: readonly PaycorName[] = entries,
): number {
  if (mode === 'on' && pendingRenames(db) >= MAX_PENDING_RENAMES) return 0;
  const byBoard = new Map(names.map((entry) => [entry.board, entry.name]));
  const found = codeNamedBoards(db).flatMap((candidate) => {
    const name = candidate.provider === 'paycor' ? byBoard.get(candidate.board) : undefined;
    return name ? [{ companyKey: candidate.companyKey, board: candidate.board, name }] : [];
  });
  const portion = mode === 'on' ? found.slice(0, PER_TURN) : found;
  for (const item of portion) {
    if (mode === 'on') deps.rename(item.companyKey, item.name);
    const namesake = namesakeOf(db, item.companyKey, item.name);
    deps.log({ ...item, mode, namesake }, 'paycor-name');
  }
  return portion.length;
}

export function startPaycorNames(
  db: DatabaseSync,
  rename: Deps['rename'],
  log: {
    info(fields: Record<string, unknown>, message: string): void;
    error(fields: Record<string, unknown>, message: string): void;
  },
): void {
  const mode = paycorNamesMode();
  if (mode === 'off') return;
  const turn = (): void => {
    try {
      applyPaycorNames(db, mode, { rename, log: (fields, message) => log.info(fields, message) });
    } catch (error: unknown) {
      const reason = error instanceof Error ? error.message : 'unknown';
      log.error({ reason }, 'paycor-names-failed');
    }
  };
  if (mode === 'count') setTimeout(turn, EVERY_MS).unref();
  else setInterval(turn, EVERY_MS).unref();
}
