import { isCountryName, isRegionLabel, latinCityName } from '../../shared/placeNames';
import type { ParsedResumeExperience } from '../../src/features/workspace/resumeParserTypes';
import { matchKey, type SourceText } from './resumeGroundingText';

/**
 * B811: две записи, которые модель добавляет сверх разбора по правилам и которых нет в резюме.
 * Названия стран и городов берутся из общего слоя (`shared/placeNames`), своих списков здесь нет.
 */

/**
 * Место без пунктов и без полного периода (начало и конец или «по настоящее время»): нечем
 * подтвердить, что это место работы, а не строка из другого раздела.
 */
export function isEmptyPlace(place: ParsedResumeExperience): boolean {
  const period = Boolean(place.startDate) && (Boolean(place.endDate) || place.current);
  return !period && place.responsibilities.length === 0 && place.achievements.length === 0;
}

const MAX_PARTS = 3;
const MAX_WORDS = 4;

/** Страна, надрегион или одно слово латиницей, похожее на имя города («Cambridge»). */
function isPlacePart(part: string): boolean {
  if (isCountryName(part) || isRegionLabel(part)) return true;
  return !/\s/u.test(part) && latinCityName(part) !== undefined;
}

function hasOwnLine(source: SourceText, key: string): boolean {
  return source.raw.split(/\r?\n/u).some((line) => matchKey(line) === key);
}

/**
 * Курс, который целиком — место («Cambridge», «London, UK») и стоит внутри строки другой записи:
 * модель отрезала хвост строки курса. Если резюме содержит такую строку отдельной, курс настоящий.
 */
export function isPlaceFragment(
  source: SourceText,
  name: string,
  otherTexts: ReadonlyArray<string | undefined>,
): boolean {
  const parts = name
    .split(/[,;/]/u)
    .map((part) => part.trim())
    .filter(Boolean);
  if (parts.length === 0 || parts.length > MAX_PARTS || name.trim().split(/\s+/u).length > MAX_WORDS) return false;
  if (!parts.every(isPlacePart)) return false;
  const key = matchKey(name);
  if (key.trim() === '' || hasOwnLine(source, key)) return false;
  return otherTexts.some((text) => {
    const other = matchKey(text ?? '');
    return other !== key && other.includes(key);
  });
}
