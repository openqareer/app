/**
 * B879: один работодатель открыл вакансию в нескольких городах — сведение держит одну карточку
 * (B873), а города и запись каждого читаются по участникам на чтении: в базу ничего не пишется.
 * Кластер с одним городом поля `places` не получает и ведёт себя как раньше.
 */
import '../../shared/geo/serverGeoDirectory';
import { parseVacancyLocation } from '../../shared/locationTree';
import { sameCompany, sameTitle } from '../domain/applyTarget/sameVacancy';
import type { UnifiedVacancy, VacancyCluster, ClusterPlace } from '../domain/unifiedVacancy';
import { sourceMemberKey } from './vacancyDeduplicator';

const ROW_PREFIX = 'cluster-';
/** Больше участников — заведомо ложная склейка: читаем первые, запрос остаётся точечным. */
const MAX_MEMBERS = 100;
const NOTHING_CLOSED: ReadonlySet<string> = new Set();

export interface PlaceEngine {
  getActiveCluster(id: string): VacancyCluster | undefined;
  getVacancy?(id: string): UnifiedVacancy | undefined;
}

/** Города записей по порядку, по одной записи на город; меньше двух городов — `undefined`. */
export function placesOfRecords(records: readonly UnifiedVacancy[]): ClusterPlace[] | undefined {
  const places = new Map<string, ClusterPlace>();
  for (const record of records) {
    const location = record.location?.trim();
    const city = location ? parseVacancyLocation({ location })?.city : undefined;
    if (!location || !city || places.has(city)) continue;
    places.set(city, { city, location, vacancyId: ROW_PREFIX + record.id });
  }
  return places.size > 1 ? [...places.values()] : undefined;
}

/** Участник с другой должностью или работодателем — ошибка склейки, его город не наш. */
function sameOpening(cluster: VacancyCluster, record: UnifiedVacancy): boolean {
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

/** Кластеры, только что сведённые из записей подборки: участники уже в памяти. */
export function withRuntimePlaces(
  clusters: readonly VacancyCluster[],
  records: readonly UnifiedVacancy[],
): VacancyCluster[] {
  let byId: Map<string, UnifiedVacancy> | undefined;
  return clusters.map((cluster) => {
    if (cluster.sources.length < 2) return cluster;
    byId ??= new Map(records.map((record) => [record.id, record]));
    const members = [...new Set(memberIds(cluster))].flatMap((id) => {
      const record = byId?.get(id);
      return record && sameOpening(cluster, record) ? [record] : [];
    });
    const places = placesOfRecords(members);
    return places ? { ...cluster, places } : cluster;
  });
}

/**
 * Города показанной строки или карточки — по всем участникам сохранённого кластера, а не только
 * по тем, что прошли отбор профиля. Удалённые из пула (B878) и снятые с площадки записи
 * (`closed`, тот же набор, что отсеивает строки списка) не называются.
 */
export function withCardPlaces(
  engine: PlaceEngine,
  cluster: VacancyCluster,
  closed: ReadonlySet<string> = NOTHING_CLOSED,
): VacancyCluster {
  const stored = engine.getActiveCluster?.(cluster.id);
  if (!cluster.places && cluster.sources.length < 2 && (stored?.sources.length ?? 0) < 2) {
    return cluster;
  }
  const ids = new Set([
    ...memberIds(cluster),
    ...(stored ? memberIds(stored) : []),
    ...(cluster.places ?? []).map((place) => place.vacancyId.slice(ROW_PREFIX.length)),
  ]);
  const members = [...ids].slice(0, MAX_MEMBERS).flatMap((id) => {
    const record = engine.getVacancy?.(id);
    const open = record?.status === 'active' && !closed.has(id);
    return open && sameOpening(cluster, record) ? [record] : [];
  });
  return withPlaces(cluster, placesOfRecords(members));
}

export function withCardPlaceItems<T extends { readonly cluster: VacancyCluster }>(
  engine: PlaceEngine,
  items: readonly T[],
  closed?: ReadonlySet<string>,
): T[] {
  return items.map((item) => ({ ...item, cluster: withCardPlaces(engine, item.cluster, closed) }));
}
