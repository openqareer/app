import { isRussianInterface } from '../../../shared/i18n/dates';
import { interfaceLocale } from '../../../shared/i18n/t';
import { COUNTRY_NAMES } from '../../../shared/locationGazetteer';
import { latinCityName } from '../../../shared/placeNames';

const CYRILLIC = /[а-яё]/iu;
const LOWERCASE_WORDS: ReadonlySet<string> = new Set(['on', 'de', 'la', 'am']);

const key = (name: string): string => name.trim().toLocaleLowerCase('ru');

let codeByName: ReadonlyMap<string, string> | null = null;

function countryCode(name: string): string | undefined {
  codeByName ??= new Map([
    // Страна из «Релокации», которой нет среди названий для разбора вакансий.
    ['черногория', 'me'],
    ...Object.entries(COUNTRY_NAMES)
      .filter(([code]) => /^[a-z]{2}$/u.test(code))
      .map(([code, label]): [string, string] => [key(label), code]),
  ]);
  return codeByName.get(key(name));
}

/** `nizhny-novgorod` → «Nizhny Novgorod». */
function titled(slug: string): string {
  return slug
    .split('-')
    .map((word) =>
      LOWERCASE_WORDS.has(word) ? word : `${word.charAt(0).toUpperCase()}${word.slice(1)}`,
    )
    .join(' ');
}

function part(name: string): string {
  if (!CYRILLIC.test(name)) return name;
  const code = countryCode(name);
  if (code) {
    const names = new Intl.DisplayNames([interfaceLocale()], { type: 'region' });
    return names.of(code.toUpperCase()) ?? name;
  }
  const city = latinCityName(name);
  return city ? titled(city) : name;
}

/** «Москва, Россия» на языке интерфейса: в данных места записаны по-русски. */
export function placeLabel(place: string): string {
  if (isRussianInterface()) return place;
  return place
    .split(/(\s*[,;·]\s*)/u)
    .map(part)
    .join('');
}
