import { interfaceLocale, t } from '../../../../../shared/i18n/t';
import type { MatchedVacancyItem } from '../../../coach/cabinetTypes';
import { Icon } from '../../kit';
import { buildNodePath } from '../../routes';
import { rememberCity, replaceAddress } from '../cityChoice';
import { placeLabel } from '../../../i18n/placeLabel';
import './cityPick.css';

type Places = NonNullable<MatchedVacancyItem['cluster']['places']>;

/** «Москва и ещё 2»: город открытой записи — в него уйдёт отклик. */
function cityLabel(vacancyId: string, places: Places): string {
  const current = places.find((place) => place.vacancyId === vacancyId);
  if (current)
    return t('{city} и ещё {others}', {
      city: placeLabel(current.city),
      others: places.length - 1,
    });
  return t('{count, plural, one {# город} few {# города} many {# городов} other {# города}}', {
    count: places.length,
  });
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
  const sorted = [...places].sort((a, b) =>
    placeLabel(a.city).localeCompare(placeLabel(b.city), interfaceLocale()),
  );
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
        aria-label={t('Город вакансии')}
        value={vacancyId}
        onChange={(event) => pick(event.target.value)}
      >
        {sorted.map((place) => (
          <option key={place.vacancyId} value={place.vacancyId}>
            {placeLabel(place.city)}
          </option>
        ))}
      </select>
    </span>
  );
}
