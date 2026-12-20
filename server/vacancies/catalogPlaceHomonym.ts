/**
 * Города-тёзки в разделах каталога: «Moscow, ID, United States» — город штата Айдахо, а не Москва.
 *
 * Раздел места строился по тексту до первой запятой, и американский Moscow попадал в `moscow`.
 * Правило по полной строке: если хвост места («ID», «Idaho», «United States», «Texas») называет
 * страну, отличную от страны известного города с тем же именем, у тёзки свой раздел
 * (`moscow-id`). Если страна совпадает или хвост страны не называет («Москва, Россия»,
 * «Moscow, Moscow Oblast»), раздел прежний. Город, о стране которого справочник не знает,
 * не трогается: без знания «чужой» нельзя назвать.
 */
import {
  CITY_COUNTRY,
  COUNTRY_NAMES,
  RUSSIAN_CITY_DISTRICT,
  HOME_COUNTRY,
  US_STATES,
  US_STATE_NAMES,
} from '../../shared/locationGazetteer';
import { latinCityName } from '../../shared/placeNames';

const US = 'США';
const STATE_CODE = /^[A-Z]{2}$/u;

let homeCountryBySlug: ReadonlyMap<string, string> | undefined;

/** Страна города по его адресному имени (`moscow` → Россия, `paris` → Франция). */
function homeCountryOf(slug: string): string | undefined {
  if (!homeCountryBySlug) {
    const map = new Map<string, string>();
    const add = (ruName: string, country: string) => {
      const known = latinCityName(ruName);
      if (known && !map.has(known)) map.set(known, country);
    };
    for (const city of Object.keys(RUSSIAN_CITY_DISTRICT)) add(city, HOME_COUNTRY);
    for (const [city, country] of Object.entries(CITY_COUNTRY)) add(city, country);
    homeCountryBySlug = map;
  }
  return homeCountryBySlug.get(slug);
}

interface Tail {
  readonly country: string;
  /** Штат США, когда страна — США и штат назван. */
  readonly state?: string;
}

function countryOfPart(part: string): string | undefined {
  return COUNTRY_NAMES[part.toLowerCase()];
}

/** Страна и штат, которые называет хвост места; `undefined` — хвост страны не называет. */
export function tailOfLocation(location: string): Tail | undefined {
  const tail = location
    .split(',')
    .slice(1)
    .map((part) => part.trim())
    .filter(Boolean);
  if (tail.length === 0) return undefined;
  const countries = tail.flatMap((part) => countryOfPart(part) ?? []);
  const explicitUs = countries.includes(US);
  let state: string | undefined;
  for (const part of tail) {
    const code =
      STATE_CODE.test(part) &&
      US_STATES[part] !== undefined &&
      (explicitUs || (tail.length === 1 && !countryOfPart(part)))
        ? part
        : undefined;
    const named = US_STATE_NAMES[part.toLowerCase()];
    const byName = named && (explicitUs || !countryOfPart(part)) ? named : undefined;
    state = code ?? byName;
    if (state) break;
  }
  if (state) return { country: US, state };
  const country = countries.find((name) => name !== undefined);
  return country ? { country } : undefined;
}

/**
 * Раздел тёзки или `undefined`, когда город остаётся в своём разделе. `slug` и `city` — результат
 * разбора до первой запятой.
 */
export function homonymPlace(
  location: string | undefined,
  city: string,
  slug: string,
): { slug: string; label: string } | undefined {
  if (!location || !location.includes(',')) return undefined;
  const home = homeCountryOf(slug);
  if (!home) return undefined;
  const tail = tailOfLocation(location);
  if (!tail || tail.country === home) return undefined;
  if (tail.state) {
    return { slug: `${slug}-${tail.state.toLowerCase()}`, label: `${city}, ${tail.state}` };
  }
  // Чужая страна без штата: раздела-тёзки нет, но и в раздел известного города вакансия не идёт.
  return { slug: '', label: city };
}
