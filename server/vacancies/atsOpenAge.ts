/**
 * B886: доска работодателя прочитана не до конца, а старая вакансия в её открытом списке стоит —
 * она открыта. Берём только с полным текстом, только по площадкам из `OPENQAREER_ATS_OPEN_AGE`
 * и не больше суточной порции новых.
 */
import type { DatabaseSync } from 'node:sqlite';
import type { UnifiedVacancy } from '../domain/unifiedVacancy';
import { createPassCursor } from '../maintenance/passCursor';
import { poolRoom } from './diskGuard';

export const OPEN_AGE_DAILY_PORTION = 10_000;
export const OPEN_AGE_MIN_FREE_MB = 12 * 1024;
const FULL_TEXT_MIN_CHARS = 200;

/**
 * Доски этих площадок раньше не дочитывались. Впервые прочитанные целиком, они отдали бы все
 * старые разом и сняли бы всё, чего в списке нет: старые идут той же порцией, а снятие по списку
 * ждёт проверки и ключа `OPENQAREER_ATS_ABSENCE_REMOVAL`.
 */
const FIRST_FULL_READ = new Set(['hrmos', 'jobappnetwork']);

const providerOf = (sourceId: string): string => /^ats-([^-]+)-/.exec(sourceId)?.[1] ?? '';

function named(list: string | undefined, sourceId: string): boolean {
  const provider = providerOf(sourceId);
  return (
    provider !== '' && (list ?? '').split(',').some((n) => n.trim().toLowerCase() === provider)
  );
}

/** Площадки названы поимённо: `helixjobs,inhire`. Пусто — правило выключено. */
export function openAgeApplies(sourceId: string, env: NodeJS.ProcessEnv = process.env): boolean {
  return named(env.OPENQAREER_ATS_OPEN_AGE, sourceId);
}

/** Старые с такой доски и при полном чтении принимаются только порцией. */
export function portionsFullReading(sourceId: string): boolean {
  return FIRST_FULL_READ.has(providerOf(sourceId));
}

/** Пропавшее из списка такой доски само не снимается: только страница. */
export function holdsAbsenceRemoval(
  sourceId: string,
  env: NodeJS.ProcessEnv = process.env,
): boolean {
  return portionsFullReading(sourceId) && !named(env.OPENQAREER_ATS_ABSENCE_REMOVAL, sourceId);
}

export function openAgePortion(env: NodeJS.ProcessEnv = process.env): number {
  const set = Number(env.OPENQAREER_ATS_OPEN_AGE_PORTION);
  return Number.isInteger(set) && set >= 0 ? set : OPEN_AGE_DAILY_PORTION;
}

/** Название вместо описания или обрывок текстом вакансии не считаются. */
export function hasFullText(vacancy: UnifiedVacancy): boolean {
  const text = vacancy.description
    .replace(/<[^>]*>?/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return text.length >= FULL_TEXT_MIN_CHARS && text !== vacancy.title.trim();
}

export interface OpenAgeAdmission {
  /** Уже лежащие или снятые у нас и новые в пределах порции. */
  readonly admitted: ReadonlySet<string>;
  readonly taken: number;
  /** Отложены порцией или местом на диске. */
  readonly deferred: number;
  readonly portionLeft: number;
}

interface Spent {
  readonly day: string;
  readonly count: number;
}

const isSpent = (value: unknown): value is Spent =>
  typeof value === 'object' && value !== null && 'day' in value && 'count' in value;

/**
 * Счётчик порции живёт в базе: перезапуск обслуживания не начинает сутки заново.
 * Уже снятые порцию не тратят: их дальше отсеет `refusedIntake`.
 */
export function admitOpenAge(
  database: DatabaseSync,
  ids: readonly string[],
  options: {
    readonly portion: number;
    readonly nowMs: number;
    readonly freeMb?: number;
    /** Кого можно взять новыми; без списка — любого. */
    readonly takeable?: ReadonlySet<string>;
  },
): OpenAgeAdmission {
  const rows = database
    .prepare(
      `SELECT j.value AS id FROM json_each(?) j
        WHERE NOT EXISTS (SELECT 1 FROM vacancy_pool p WHERE p.id = j.value)
          AND NOT EXISTS (SELECT 1 FROM vacancy_pool_gone g WHERE g.id = j.value)`,
    )
    .all(JSON.stringify(ids)) as { id: string }[];
  const fresh = new Set(rows.map(({ id }) => id));
  const cursor = createPassCursor(database, {
    name: 'ats-open-age-portion',
    version: '1',
    accepts: isSpent,
  });
  const day = new Date(options.nowMs).toISOString().slice(0, 10);
  const saved = cursor.load();
  const spent = saved?.day === day ? saved.count : 0;
  const freeMb = options.freeMb ?? poolRoom(database)?.diskFreeMb;
  const full = freeMb !== undefined && freeMb < OPEN_AGE_MIN_FREE_MB;
  const left = full ? 0 : Math.max(0, options.portion - spent);
  const wanted = [...fresh].filter((id) => options.takeable?.has(id) ?? true);
  const taken = wanted.slice(0, left);
  if (taken.length > 0) cursor.save({ day, count: spent + taken.length });
  const takenSet = new Set(taken);
  return {
    admitted: new Set(ids.filter((id) => !fresh.has(id) || takenSet.has(id))),
    taken: taken.length,
    deferred: wanted.length - taken.length,
    portionLeft: left - taken.length,
  };
}
