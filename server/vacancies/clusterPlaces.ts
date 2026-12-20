/**
 * B879: один работодатель открыл вакансию в нескольких городах — сведение держит одну карточку
 * (B873), а города и запись каждого читаются по участникам на чтении: в базу ничего не пишется.
 * Кластер с одним городом поля `places` не получает и ведёт себя как раньше.
 */
import '../../shared/geo/serverGeoDirectory';
import { parseVacancyLocation } from '../../shared/locationTree';
import { sameCompany, sameTitle } from '../domain/applyTarget/sameVacancy';
import type { UnifiedVacancy, VacancyCluster, ClusterPlace } from '../domain/unifiedVacancy';
import type { ClusterSibling } from './clusterSiblingsQuery';
import { sourceMemberKey } from './vacancyDeduplicator';

const ROW_PREFIX = 'cluster-';
/** Городов до двухсот по три записи — больше участникам взяться неоткуда. */
const MAX_MEMBERS = 600;
const NOTHING_CLOSED: ReadonlySet<string> = new Set();

export interface PlaceEngine {
  /** Участники склеек этих записей и сами записи `own` — одним чтением. */
  clusterSiblings?(seeds: readonly string[], own?: readonly string[]): readonly ClusterSibling[];
}

export type PlaceRecord = Pick<UnifiedVacancy, 'id' | 'title' | 'company'> & {
  readonly location?: string | null;
};

/** Разных строк мест в пуле немного, а разбор одной — десятки микросекунд. */
const MAX_CACHED_CITIES = 5_000;
const cities = new Map<string, string | undefined>();

function cityOf(location: string): string | undefined {
  if (cities.has(location)) return cities.get(location);
  const city = parseVacancyLocation({ location })?.city;
  if (cities.size >= MAX_CACHED_CITIES) cities.clear();
  cities.set(location, city);
  return city;
}

/** Города записей по порядку, по одной записи на город; меньше двух городов — `undefined`. */
export function placesOfRecords(records: readonly PlaceRecord[]): ClusterPlace[] | undefined {
  const places = new Map<string, ClusterPlace>();
  for (const record of records) {
    const location = record.location?.trim();
    const city = location ? cityOf(location) : undefined;
    if (!location || !city) continue;
    const vacancyId = ROW_PREFIX + record.id;
    const known = places.get(city);
    places.set(
      city,
      known
        ? { ...known, spare: [...(known.spare ?? []), vacancyId] }
        : { city, location, vacancyId },
    );
  }
  return places.size > 1 ? [...places.values()] : undefined;
}

/** Участник с другой должностью или работодателем — ошибка склейки, его город не наш. */
function sameOpening(cluster: VacancyCluster, record: PlaceRecord): boolean {
  return (
    sameTitle(cluster.canonicalTitle, record.title) &&
    sameCompany(cluster.canonicalCompany, record.company)
  );
}

function memberIds(cluster: VacancyCluster): string[] {
  const founder = cluster.id.startsWith(ROW_PREFIX) ? cluster.id.slice(ROW_PREFIX.length) : '';
  return [founder, ...cluster.sources.map((source) => sourceMemberKey(source) ?? '')].filter(
    Boolean,
  );
}

function withPlaces(cluster: VacancyCluster, places: ClusterPlace[] | undefined): VacancyCluster {
  const { places: _previous, ...rest } = cluster;
  return places ? { ...rest, places } : rest;
}

/** Вакансия внутри склейки: должность, работодатель и по записям на каждый её город. */
export interface OpeningGroup {
  readonly title: string;
  readonly company: string;
  readonly records: readonly (readonly [id: string, location: string])[];
  /** Все прочитанные записи этой вакансии, не только называющие города. */
  readonly ids: readonly string[];
}

/** Разных вакансий в одной склейке больше не бывает, кроме ложных. */
const MAX_OPENINGS = 100;

/**
 * Записи склейки по вакансиям и городам — только вакансии с двумя и более городами, не больше
 * `perCity` записей на город и `maxCities` городов. Название склейки не годится в образец:
 * строка подборки называется по своей записи.
 */
export function openingGroups(
  records: readonly PlaceRecord[],
  maxCities: number,
  perCity: number,
): OpeningGroup[] {
  const groups: { first: PlaceRecord; ids: string[]; cities: Map<string, [string, string][]> }[] = [];
  for (const record of records) {
    const location = record.location?.trim();
    const city = location ? cityOf(location) : undefined;
    if (!location || !city) continue;
    let group = groups.find(
      ({ first }) =>
        sameTitle(first.title, record.title) && sameCompany(first.company, record.company),
    );
    if (!group) {
      if (groups.length >= MAX_OPENINGS) continue;
      group = { first: record, ids: [], cities: new Map() };
      groups.push(group);
    }
    group.ids.push(record.id);
    const known = group.cities.get(city);
    if (known) {
      if (known.length < perCity) known.push([record.id, location]);
    } else if (group.cities.size < maxCities) group.cities.set(city, [[record.id, location]]);
  }
  return groups
    .filter((group) => group.cities.size > 1)
    .map(({ first, ids, cities }) => ({
      ids,
      title: first.title,
      company: first.company,
      records: [...cities.values()].flat(),
    }));
}

function seedsOf(cluster: VacancyCluster): string[] {
  return [...new Set(memberIds(cluster))];
}

function bySeed(siblings: readonly ClusterSibling[]): Map<string, ClusterSibling[]> {
  const grouped = new Map<string, ClusterSibling[]>();
  for (const sibling of siblings) {
    for (const seed of sibling.seeds) {
      const rows = grouped.get(seed);
      if (rows) rows.push(sibling);
      else grouped.set(seed, [sibling]);
    }
  }
  return grouped;
}

/** Сначала участники кластера в своём порядке, затем названные раньше и остальные соседи по id. */
function membersOf(
  cluster: VacancyCluster,
  seeds: readonly string[],
  own: (id: string) => PlaceRecord | undefined,
  siblings: ReadonlyMap<string, readonly ClusterSibling[]>,
  named: readonly string[] = [],
): PlaceRecord[] {
  const found = new Map<string, PlaceRecord>();
  for (const seed of seeds) {
    for (const row of siblings.get(seed) ?? []) found.set(row.id, row);
  }
  const first = new Set([...seeds, ...named]);
  const rest = [...found.keys()].filter((id) => !first.has(id)).sort();
  return [...first, ...rest].slice(0, MAX_MEMBERS).flatMap((id) => {
    const record = own(id) ?? found.get(id);
    return record && sameOpening(cluster, record) ? [record] : [];
  });
}

/** Записи кластеров, по которым нужно искать соседей по сохранённым склейкам. */
export function clusterSeeds(clusters: readonly VacancyCluster[]): string[] {
  return [...new Set(clusters.flatMap(memberIds))];
}

/**
 * Кластеры, только что сведённые из записей подборки. Города называются по всем участникам
 * сохранённой склейки, а не только по прошедшим отбор профиля: по ним же ищет фильтр.
 */
export function withRuntimePlaces(
  clusters: readonly VacancyCluster[],
  records: readonly UnifiedVacancy[],
  siblings: readonly ClusterSibling[] = [],
): VacancyCluster[] {
  const grouped = bySeed(siblings);
  let byId: Map<string, UnifiedVacancy> | undefined;
  return clusters.map((cluster) => {
    const seeds = seedsOf(cluster);
    if (cluster.sources.length < 2 && !seeds.some((id) => grouped.has(id))) return cluster;
    byId ??= new Map(records.map((record) => [record.id, record]));
    const places = placesOfRecords(membersOf(cluster, seeds, (id) => byId?.get(id), grouped));
    return places ? { ...cluster, places } : cluster;
  });
}

/**
 * Города показанных строк и карточки — тот же набор участников, что у фильтра, прочитанный
 * заново одним запросом: удалённые из пула (B878), архивные и снятые с площадки записи
 * (`closed`, тот же набор, что отсеивает строки списка) не называются.
 */
export function withCardPlaceItems<T extends { readonly cluster: VacancyCluster }>(
  engine: PlaceEngine,
  items: readonly T[],
  closed: ReadonlySet<string> = NOTHING_CLOSED,
): T[] {
  if (!engine.clusterSiblings) return [...items];
  const wanted = items.map(({ cluster }) => {
    const seeds = seedsOf(cluster);
    const named = (cluster.places ?? []).map((place) => place.vacancyId.slice(ROW_PREFIX.length));
    const own = cluster.places || cluster.sources.length > 1 ? [...seeds, ...named] : [];
    return { seeds, named, own };
  });
  const rows = engine
    .clusterSiblings(
      [...new Set(wanted.flatMap((row) => row.seeds))],
      [...new Set(wanted.flatMap((row) => row.own))],
    )
    .filter((row) => !closed.has(row.id));
  const grouped = bySeed(rows);
  const byId = new Map(rows.map((row) => [row.id, row]));
  return items.map((item, index) => {
    const { seeds, named } = wanted[index]!;
    const members = membersOf(item.cluster, seeds, (id) => byId.get(id), grouped, named);
    const places = placesOfRecords(members)?.map(({ spare: _spare, ...place }) => place);
    return { ...item, cluster: withPlaces(item.cluster, places) };
  });
}

export function withCardPlaces(
  engine: PlaceEngine,
  cluster: VacancyCluster,
  closed?: ReadonlySet<string>,
): VacancyCluster {
  return withCardPlaceItems(engine, [{ cluster }], closed)[0]!.cluster;
}
