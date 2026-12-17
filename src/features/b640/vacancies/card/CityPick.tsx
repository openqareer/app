import type { MatchedVacancyItem } from '../../../coach/cabinetTypes';
import { Icon } from '../../kit';
import { buildNodePath } from '../../routes';
import { rememberCity, replaceAddress } from '../cityChoice';
import { pluralRu } from '../format';
import './cityPick.css';

type Places = NonNullable<MatchedVacancyItem['cluster']['places']>;

/** «Москва и ещё 2»: город открытой записи — в него уйдёт отклик. */
function cityLabel(vacancyId: string, places: Places): string {
  const current = places.find((place) => place.vacancyId === vacancyId);
  if (current) return `${current.city} и ещё ${places.length - 1}`;
  return `${places.length} ${pluralRu(places.length, 'город', 'города', 'городов')}`;
}

/**
 * Выбор города в строке под компанией: системный список лежит прозрачным поверх подписи, поэтому
 * строка остаётся своей ширины, а касание не меньше 44 px. Выбор открывает запись этого города —
 * с её текстом, процентом, письмом и ссылкой.
 */
export function CityPick({
  vacancyId,
  places,
}: {
  readonly vacancyId: string;
  readonly places: Places;
}) {
  const label = cityLabel(vacancyId, places);
  const sorted = [...places].sort((a, b) => a.city.localeCompare(b.city, 'ru-RU'));
  function pick(next: string) {
    rememberCity(next);
    replaceAddress(buildNodePath('v04', { vacancyId: next }));
  }
  return (
    <span className="v4-city">
      <span className="v4-city-t" aria-hidden="true">
        {label}
      </span>
      <Icon name="down" />
      <select
        aria-label="Город вакансии"
        value={vacancyId}
        onChange={(event) => pick(event.target.value)}
      >
        {sorted.map((place) => (
          <option key={place.vacancyId} value={place.vacancyId}>
            {place.city}
          </option>
        ))}
      </select>
    </span>
  );
}
