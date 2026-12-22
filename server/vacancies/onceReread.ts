import type { VacancySourceConfig } from '../domain/unifiedVacancy';
import { companyLanePerHost, pickCompanyLane } from './syncWave';

/**
 * B886: разовое перечитывание вне очереди. Обычный обход доходит до источника за 3–9 суток, а
 * 22.12 на проде 1 700 сайтов компаний были обнулены неудачным чтением, и ещё 12 400 источников
 * прочитаны до того, как сборщик стал брать из них полный текст.
 *
 * Сделано ли, видно по времени последнего чтения: оно позже назначенного момента. Поэтому
 * перезапуск ничего не повторяет, а неудачное чтение дальше ведёт обычное расписание.
 */
const COMPANY_SITES = 'src-company-site-';
const TEAMTAILOR = 'ats-teamtailor-';
/** До #2196 доска Teamtailor отдавала только первую сотню вакансий; доски короче перечитывать незачем. */
const TEAMTAILOR_FIRST_PAGE = 100;
/** С какого времени сборщик на проде читает всё: сайты на Teamtailor — #2185, доски — #2196, ленты — #2183. */
const FULL_READ_SINCE_MS: Readonly<Record<string, number>> = {
  [COMPANY_SITES]: Date.parse('2026-12-22T04:12:00Z'),
  [TEAMTAILOR]: Date.parse('2026-12-22T05:36:00Z'),
  'ats-successfactors-': Date.parse('2026-12-22T03:00:00Z'),
  'ats-personio-': Date.parse('2026-12-22T03:00:00Z'),
  'ats-peopleforce-': Date.parse('2026-12-22T03:00:00Z'),
};
const FAMILIES = Object.keys(FULL_READ_SINCE_MS);

/** Мест в полосе такта: за такт прод начинает 100–150 опросов, остаток идёт обычному обходу. */
export const REREAD_SEATS = 96;

const UTC_MOMENT = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/;

/** `OPENQAREER_REREAD_SINCE`: момент выкатки, после которой чтению можно верить; иначе выключено. */
export function parseRereadSince(raw: string | undefined): number | undefined {
  if (!raw || !UTC_MOMENT.test(raw)) return undefined;
  const parsed = Date.parse(raw);
  return Number.isNaN(parsed) ? undefined : parsed;
}

export function needsReread(
  source: VacancySourceConfig,
  hadVacancies: boolean,
  sinceMs: number,
): boolean {
  const family = FAMILIES.find((prefix) => source.id.startsWith(prefix));
  if (!family || !source.lastSyncAt) return false;
  const readMs = Date.parse(source.lastSyncAt);
  if (source.itemsFoundTotal > 0) {
    if (family === TEAMTAILOR && source.itemsFoundTotal < TEAMTAILOR_FIRST_PAGE) return false;
    return readMs < Math.min(sinceMs, FULL_READ_SINCE_MS[family]!);
  }
  return family === COMPANY_SITES && hadVacancies && readMs < sinceMs;
}

/** Места по кругу: обнулённые сайты, сайты с вакансиями, площадки; первыми — где вакансий больше. */
export function pickRereads(
  waiting: readonly VacancySourceConfig[],
  hostOf: (source: VacancySourceConfig) => string,
): VacancySourceConfig[] {
  const full = waiting.filter((source) => source.itemsFoundTotal > 0);
  const groups = [
    waiting.filter((source) => source.itemsFoundTotal === 0),
    ...FAMILIES.map((prefix) =>
      full
        .filter(({ id }) => id.startsWith(prefix))
        .sort((left, right) => right.itemsFoundTotal - left.itemsFoundTotal),
    ),
  ];
  const turns = Math.max(...groups.map(({ length }) => length));
  const inTurn = Array.from({ length: turns }, (_, turn) =>
    groups.flatMap((group) => group[turn] ?? []),
  ).flat();
  return pickCompanyLane(inTurn, REREAD_SEATS, companyLanePerHost, hostOf);
}

/** Обычных опросов в начале полосы — каждый третий. */
const REREADS_PER_REGULAR = 2;

/**
 * Такт на проде успевает начать 71–175 опросов из 288. Перечитывание, стоящее в полосе первым,
 * оставляло бы обычному обходу пятую часть, а в медленном такте ничего.
 */
export function mixRereads<T>(rereads: readonly T[], regular: readonly T[]): T[] {
  const mixed = rereads.flatMap((source, index) => {
    const turn = (index + 1) / REREADS_PER_REGULAR;
    return Number.isInteger(turn) ? [source, ...regular.slice(turn - 1, turn)] : [source];
  });
  return [...mixed, ...regular.slice(Math.floor(rereads.length / REREADS_PER_REGULAR))];
}
