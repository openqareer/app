import type { FunctionCode } from '../../../shared/roleTaxonomy';
import type { MissingCursor } from './missingRows';

/** Типы, постоянные и проверки состояния наполнения смыслового индекса (вынесено из semanticBackfill.ts, B901). */
export interface SemanticBackfillReport {
  readonly scanned: number;
  /** Индексные строки, пройденные курсором, включая размеченные и expired. */
  readonly poolRowsScanned: number;
  readonly backfilled: number;
  readonly newKeys: number;
  readonly pruned: number;
  readonly passFinished: boolean;
  readonly relabeled: number;
  /** Модельные разборы, исправленные точным вариантом онтологии (раз за процесс). */
  readonly ontologyCorrected: number;
  /** B901: окно глубокого догона, если оно шло в этом шаге: сколько строк найдено и докуда дошёл курсор. */
  readonly deepWindow: { readonly found: number; readonly publishedMs: number | null } | null;
  /** B901: строки индекса, переписанные в этом шаге правками разбора, и самая большая порция записи. */
  readonly rewrite: { readonly rows: number; readonly biggestPiece: number } | null;
}

export const PAUSED_REPORT: SemanticBackfillReport = {
  scanned: 0,
  poolRowsScanned: 0,
  backfilled: 0,
  newKeys: 0,
  pruned: 0,
  passFinished: true,
  relabeled: 0,
  ontologyCorrected: 0,
  deepWindow: null,
  rewrite: null,
};

/** B761: докуда дошли обходы разметки; переживает перезапуск процесса. */
export interface WalkState {
  readonly cursor: string;
  readonly gradeCursor: string;
  readonly relabelCursor: number;
  readonly relabelDone: boolean;
  readonly pruneCursor: number;
  readonly prunedSincePass: number;
}

export function isWalkState(value: unknown): value is WalkState {
  const state = value as Partial<WalkState> | null;
  return (
    typeof state?.cursor === 'string' &&
    typeof state.gradeCursor === 'string' &&
    typeof state.relabelDone === 'boolean' &&
    [state.relabelCursor, state.pruneCursor, state.prunedSincePass].every(Number.isFinite)
  );
}

export function isDoneMark(value: unknown): value is { done: true } {
  return (value as { done?: unknown } | null)?.done === true;
}

export interface PoolRow {
  id: string;
  published_ms: number | null;
  is_remote: number | null;
  title: string | null;
}

export interface ParsedTitle {
  readonly functions: readonly FunctionCode[];
  readonly levelRank: number | null;
  readonly roleId?: string;
}

// B761 09.12: шаг разметки идёт в 5 раз чаще (такт 1 с), окна чистки и грейдов — в 5 раз меньше:
// в окне 5 000 чистка держала цикл до 0,9 с, грейды до 1,6 с за шаг.
export const PRUNE_CHUNK = 1_000;
/** B641 10.11: whole-table prune at pass end held the loop ~10 s; one rowid window per step. */
// B649-4 13.11: на проде окно 20 000 держало шаг ~0,9 с, весь шаг 1,1 с; окна по 5 000.
export const PRUNE_WINDOW = 1_000;
export const MISSING_WINDOW = 5_000;
export const CORRECTION_WINDOW = 5_000;
export const CORRECTION_CHUNK = 500;
export const CORRECTION_BUDGET_MS = 100;
export const SLOW_STEP_MS = 1_000;
/**
 * B901 (прод 21.12): догон без разметки обходил весь живой пул (2,8 млн за 7 суток) на каждом старте, а
 * без разметки среди свежих 3 суток нашлось 920 из 1,2 млн. Теперь на старте строки за последние
 * 3 суток идут в прежнем темпе, глубже — по одному окну в минуту, а курсор глубокой части переживает
 * перезапуск. Круг глубокой части заканчивается примерно за сутки и начинается заново через сутки.
 */
export const FRESH_MISSING_MS = 3 * 24 * 3_600_000;
export const DEEP_MISSING_EVERY_MS = 60_000;
export const DEEP_MISSING_RESTART_MS = 24 * 3_600_000;

/** Где остановился глубокий догон; `cursor: null` — круг закончен `finishedAtMs`. */
export interface DeepMissingState {
  readonly cursor: MissingCursor | null;
  readonly finishedAtMs: number | null;
}

export function isDeepMissingState(value: unknown): value is DeepMissingState {
  const state = value as Partial<DeepMissingState> | null;
  if (!state || !('cursor' in state) || !('finishedAtMs' in state)) return false;
  const cursor = state.cursor as Partial<MissingCursor> | null;
  const cursorOk =
    cursor === null ||
    (typeof cursor?.dated === 'boolean' &&
      Number.isFinite(cursor.publishedMs) &&
      typeof cursor.id === 'string');
  return cursorOk && (state.finishedAtMs === null || Number.isFinite(state.finishedAtMs));
}

/**
 * B901 (прод 21.12): обход 13,4 млн строк `vacancy_semantic` по окнам в 1 000 с JOIN на индекс пула шёл
 * каждый шаг: 94 мс × 283 раза за 10 минут = 26 с синхронной работы цикла ради удаления единиц сирот.
 * Чистка идёт каждый пятый шаг: круг дольше, строки ушедших вакансий живут дольше, на выдачу это не влияет.
 */
export const PRUNE_EVERY_NTH_STEP = 5;
export const RELABEL_WINDOW = 5_000;

export interface Correction {
  key: string;
  functions: string;
  levelRank: number | null;
}

export interface OneRoleRow {
  title_key: string;
  sample_title: string;
  functions: string;
  level_rank: number | null;
  parsed_by: string;
}
/** Названий на шаг для грейдов: только правила, модель не вызывается. */
export const GRADE_CHUNK = 100;
/** Выше этой ступени название уже различает `level_rank`. */
export const GRADE_MAX_LEVEL_RANK = 1;
/** Названий на переразбор за шаг: удаление строк индекса идёт по `title_key`. */
export const RELABEL_CHUNK = 200;

/** B641 10.11: стадии медленного шага уходят в журнал, чтобы найти виновника на проде. */
export function createStageTimer(): {
  readonly stages: Record<string, number>;
  readonly timed: <T>(name: string, run: () => T) => T;
} {
  const stages: Record<string, number> = {};
  const timed = <T>(name: string, run: () => T): T => {
    const startedAt = Date.now();
    try {
      return run();
    } finally {
      stages[name] = Date.now() - startedAt;
    }
  };
  return { stages, timed };
}
