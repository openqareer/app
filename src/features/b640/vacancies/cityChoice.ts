import { useEffect, useState } from 'react';
import { parseVacancyLocation } from '../../../../shared/locationTree';
import type { ApplicationView } from '../../applications/applicationsApi';
import { getDecisionProfile } from '../../coach/coachApi';
import type { MatchedVacancyItem } from '../../coach/cabinetTypes';

/**
 * B879: одна вакансия в нескольких городах — у каждого города своя запись (`places`). Здесь
 * решается, в какую из них идёт отклик и чья отметка стоит на общей строке.
 */
type Cluster = MatchedVacancyItem['cluster'];
type Links = ReadonlyMap<string, ApplicationView>;

/** Города, выбранные человеком в этом сеансе; последний выбор — в конце. */
const picked = new Set<string>();

export function rememberCity(vacancyId: string): void {
  picked.delete(vacancyId);
  picked.add(vacancyId);
}

type Places = NonNullable<Cluster['places']>;

/** Места фильтра списка по городу; пусто — фильтра нет. */
let filtered: readonly string[] = [];

/** Новый фильтр отменяет прежний выбор города: человек назвал другой. */
export function setFilterCities(locations: readonly string[]): void {
  if (locations.join('\n') === filtered.join('\n')) return;
  filtered = [...locations];
  if (filtered.length > 0) picked.clear();
}

/** Города по id записи: если запись другого города не прочиталась, выбор на экране остаётся. */
const seenPlaces = new Map<string, Places>();

export function rememberPlaces(places: Places | undefined): void {
  for (const place of places ?? []) seenPlaces.set(place.vacancyId, places!);
}

export function placesOf(vacancyId: string): Places | undefined {
  return seenPlaces.get(vacancyId);
}

export function groupIds(cluster: Cluster): readonly string[] {
  const others = (cluster.places ?? []).map((place) => place.vacancyId);
  return [cluster.id, ...others.filter((id) => id !== cluster.id)];
}

function entryWhere(
  byCluster: Links,
  cluster: Cluster,
  matches: (application: ApplicationView) => boolean,
): ApplicationView | undefined {
  for (const id of groupIds(cluster)) {
    const application = byCluster.get(id);
    if (application && matches(application)) return application;
  }
  return undefined;
}

const sent = (application: ApplicationView): boolean =>
  application.stage !== 'saved' && application.stage !== 'archived';

const starred = (application: ApplicationView): boolean =>
  application.stage === 'saved' && application.starred === true;

/** Отметка строки: отклик в любом городе, затем «сохранено», затем своя запись. */
export function groupApplication(byCluster: Links, cluster: Cluster): ApplicationView | undefined {
  return (
    entryWhere(byCluster, cluster, sent) ??
    entryWhere(byCluster, cluster, starred) ??
    byCluster.get(cluster.id)
  );
}

/** Карточка, которую меняет «Сохранить»: своя, иначе сохранённая в другом городе. */
export function savedEntry(byCluster: Links, cluster: Cluster): ApplicationView | undefined {
  // Своя запись идёт первой в `groupIds`: сначала её звезда, потом звезда другого города.
  return entryWhere(byCluster, cluster, starred) ?? byCluster.get(cluster.id);
}

// eslint-disable-next-line i18n/no-untranslated-text -- буквы для сравнения названий
const fold = (city: string): string => city.trim().toLocaleLowerCase('ru-RU').replaceAll('ё', 'е');

/** Запись города из фильтра; если фильтр оставляет и свою — она. `undefined` — фильтр ни при чём. */
function filteredVacancyId(cluster: Cluster, places: Places): string | undefined {
  if (filtered.length === 0) return undefined;
  const cityOf = (location: string) => parseVacancyLocation({ location })?.city;
  const cities = new Set(filtered.map(cityOf).filter(Boolean));
  const kept = places.filter(
    (place) => filtered.includes(place.location) || cities.has(place.city),
  );
  const own = kept.find((place) => place.vacancyId === cluster.id);
  return (own ?? kept[0])?.vacancyId;
}

/** Фильтр увёл к записи другого города: адрес основной записи тогда чужой. */
export function filterMovesRecord(cluster: Cluster): boolean {
  if (!cluster.places) return false;
  const target = filteredVacancyId(cluster, cluster.places);
  return target !== undefined && target !== cluster.id;
}

/**
 * Запись по умолчанию: открытая запись с откликом; иначе выбор человека,
 * затем город фильтра списка, город отклика, город из географии кандидата, иначе сама запись.
 */
export function preferredVacancyId(
  cluster: Cluster,
  byCluster: Links,
  searchLocations: readonly string[],
): string {
  const places = cluster.places;
  if (!places) return cluster.id;
  const ids = groupIds(cluster);
  const own = byCluster.get(cluster.id);
  // Открыли сам отклик (из «Откликов»): прежний выбор города его не уводит.
  if (own && sent(own)) return cluster.id;
  const chosen = [...picked].reverse().find((id) => ids.includes(id));
  if (chosen) return chosen;
  const inFilter = filteredVacancyId(cluster, places);
  if (inFilter) return inFilter;
  const applied = ids.find((id) => {
    const application = byCluster.get(id);
    return application !== undefined && sent(application);
  });
  if (applied) return applied;
  for (const location of searchLocations) {
    const found = places.find((place) => fold(place.city) === fold(location));
    if (found) return found.vacancyId;
  }
  return cluster.id;
}

/** География кандидата; `undefined` — ещё читается. Без городов профиль не читается вовсе. */
export function useSearchLocations(enabled: boolean): readonly string[] | undefined {
  const [locations, setLocations] = useState<readonly string[]>();
  useEffect(() => {
    if (!enabled) return undefined;
    let alive = true;
    getDecisionProfile().then(
      (profile) => alive && setLocations(profile?.searchLocations ?? []),
      () => alive && setLocations([]),
    );
    return () => {
      alive = false;
    };
  }, [enabled]);
  return locations;
}

/** Другой город — та же страница: адрес меняется на месте, «Назад» ведёт в список. */
export function replaceAddress(path: string): void {
  window.history.replaceState(window.history.state, '', path);
  window.dispatchEvent(new PopStateEvent('popstate', { state: window.history.state }));
}
