import { asArray, record, text } from '../jsonVacancyRecord';

/** Свои коды EURES, не совпадающие с ISO. */
const ISO: Readonly<Record<string, string>> = { EL: 'GR', UK: 'GB' };
const MAX_PLACES = 5;
const names = new Intl.DisplayNames(['en'], { type: 'region', fallback: 'none' });

export function countryName(code: string): string {
  const upper = code.trim().toUpperCase();
  return /^[A-Z]{2}$/.test(upper) ? (names.of(ISO[upper] ?? upper) ?? '') : '';
}

const unique = (values: readonly string[]) => [...new Set(values.filter(Boolean))];

/** Из списка берётся только страна: значения `locationMap` — коды NUTS, человеку они не нужны. */
export function countriesOf(locationMap: unknown): string {
  return unique(Object.keys(record(locationMap)).map(countryName)).join(', ');
}

/** Из карточки — город и страна. */
export function placesOf(locations: unknown): string {
  const places = (asArray(locations) ?? []).map((item) => {
    const place = record(item);
    const city = text(place.cityName);
    return [city, countryName(text(place.countryCode))].filter(Boolean).join(', ');
  });
  return unique(places).slice(0, MAX_PLACES).join('; ');
}

/** Карточка, взятая до исправления: вместо места коды стран. */
export const hasCountryCodes = (location: string): boolean =>
  /^[A-Z]{2}(, [A-Z]{2})*$/.test(location);
