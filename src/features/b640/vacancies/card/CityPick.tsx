import { useState } from 'react';
import type { MatchedVacancyItem } from '../../../coach/cabinetTypes';
import { Icon } from '../../kit';
import { buildNodePath } from '../../routes';
import { useShell } from '../../shell/ShellContext';
import { pluralRu } from '../format';
import { isCityChosen, rememberCity } from './cityChoice';
import './cityPick.css';

type Places = NonNullable<MatchedVacancyItem['cluster']['places']>;

/**
 * «Казань ▾» в строке под компанией: системный выбор лежит прозрачным поверх подписи, поэтому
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
  const { navigate } = useShell();
  const [, setPicked] = useState('');
  const current = places.find((place) => place.vacancyId === vacancyId);
  const value = current && isCityChosen(vacancyId) ? vacancyId : '';
  const label = value
    ? current!.city
    : `${places.length} ${pluralRu(places.length, 'город', 'города', 'городов')}`;
  const sorted = [...places].sort((a, b) => a.city.localeCompare(b.city, 'ru-RU'));
  function pick(next: string) {
    rememberCity(next);
    setPicked(next);
    navigate(buildNodePath('v04', { vacancyId: next }));
  }
  return (
    <span className="v4-city">
      <span className="v4-city-t" aria-hidden="true">
        {label}
      </span>
      <Icon name="down" />
      <select
        aria-label="Город вакансии"
        value={value}
        onChange={(event) => pick(event.target.value)}
      >
        <option value="" disabled hidden>
          {label}
        </option>
        {sorted.map((place) => (
          <option key={place.vacancyId} value={place.vacancyId}>
            {place.city}
          </option>
        ))}
      </select>
    </span>
  );
}
