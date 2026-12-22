import type { VacancySourceConfig } from '../domain/unifiedVacancy';
import { companyLanePerHost, pickCompanyLane } from './syncWave';

/**
 * B886: разовое перечитывание вне очереди. Обычный обход доходит до источника за 3–9 суток, а
 * 22.12 на проде 1 700 сайтов компаний были обнулены неудачным чтением, и 6 500 досок
 * SuccessFactors, Personio и PeopleForce хранили начало описания, хотя лента отдаёт его целиком.
 *
 * Сделано ли, видно по времени последнего чтения: оно позже назначенного момента. Поэтому
 * перезапуск ничего не повторяет, а неудачное чтение дальше ведёт обычное расписание.
 */
const COMPANY_SITES = 'src-company-site-';
const FEED_FAMILIES = ['ats-successfactors-', 'ats-personio-', 'ats-peopleforce-'] as const;
/** С этого времени сборщик на проде берёт полный текст этих лент (#2183). */
const FEED_TEXT_SINCE_MS = Date.parse('2026-12-22T03:00:00Z');

/** Мест в полосе такта: за такт прод начинает 100–150 опросов, остаток идёт обычному обходу. */
export const REREAD_SEATS = 96;

const UTC_MOMENT = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/;

/** `OPENQAREER_REREAD_SINCE`: момент выкатки, после которой чтению можно верить; иначе выключено. */
export function parseRereadSince(raw: string | undefined): number | undefined {
  if (!raw || !UTC_MOMENT.test(raw)) return undefined;
  const parsed = Date.parse(raw);
  return Number.isNaN(parsed) ? undefined : parsed;
}

const groupOf = (sourceId: string): string | undefined =>
  [COMPANY_SITES, ...FEED_FAMILIES].find((prefix) => sourceId.startsWith(prefix));

export function needsReread(
  source: VacancySourceConfig,
  hadVacancies: boolean,
  sinceMs: number,
): boolean {
  const group = groupOf(source.id);
  if (!group || !source.lastSyncAt) return false;
  const readMs = Date.parse(source.lastSyncAt);
  if (group === COMPANY_SITES) {
    return source.itemsFoundTotal === 0 && hadVacancies && readMs < sinceMs;
  }
  return source.itemsFoundTotal > 0 && readMs < Math.min(sinceMs, FEED_TEXT_SINCE_MS);
}

/** Места по кругу между сайтами и площадками; внутри — сначала источник, где вакансий больше. */
export function pickRereads(
  waiting: readonly VacancySourceConfig[],
  hostOf: (source: VacancySourceConfig) => string,
): VacancySourceConfig[] {
  const groups = [COMPANY_SITES, ...FEED_FAMILIES].map((prefix) =>
    waiting
      .filter(({ id }) => id.startsWith(prefix))
      .sort((left, right) => right.itemsFoundTotal - left.itemsFoundTotal),
  );
  const inTurn = Array.from(
    { length: Math.max(...groups.map(({ length }) => length)) },
    (_, turn) => groups.flatMap((group) => group[turn] ?? []),
  ).flat();
  return pickCompanyLane(inTurn, REREAD_SEATS, companyLanePerHost, hostOf);
}
