/**
 * Города-тёзки в разделах каталога: «Moscow, ID, United States» — город штата Айдахо, а не Москва.
 *
 * Раздел места строился по тексту до первой запятой, и американский Moscow попадал в `moscow`.
 * Правила:
 * 1. Из нескольких мест через «;» разбирается только первое.
 * 2. Явное название страны или штата («Germany», «United States», «Idaho») решает: названа
 *    домашняя страна города — город остаётся дома, другая — это тёзка.
 * 3. Двухбуквенный код (CA, BY, DE, IN, ID …) бывает и страной, и штатом или землёй, поэтому сам
 *    страну не называет. Без явного названия город остаётся дома, если хоть одно чтение кода
 *    совпадает со страной известного города («San Francisco, CA»). Если не совпадает ни одно,
 *    это тёзка; код, который читается только как штат США, даёт раздел `<город>-<штат>`,
 *    неоднозначный («London, ON, CA») — тёзку без своего раздела.
 * 4. Если США названы явно, двухбуквенный код читается как штат, даже когда он бывает и страной
 *    («Warsaw, IN, United States» — Индиана).
 * 5. Коды земель Германии (BY, BW, NW …) читаются и как земля: «München, BY» остаётся дома.
 * 6. Места делят «;», « or », « / » и « | »: разбирается первое.
 * Город, о стране которого справочник не знает, не трогается.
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

type Reading = string;

/** Коды земель Германии: часть из них совпадает с кодами стран (BY — Беларусь, SN — Сенегал). */
const GERMAN_STATE_CODES: ReadonlySet<string> = new Set([
  'BW',
  'BY',
  'BE',
  'BB',
  'HB',
  'HH',
  'HE',
  'MV',
  'NI',
  'NW',
  'RP',
  'SL',
  'SN',
  'ST',
  'SH',
  'TH',
]);

const PLACE_SEPARATOR = /;|\s+or\s+|\s+\/\s+|\s+\|\s+/iu;

/** Записи США, которые читаются как название страны, а не как код. */
const US_SPELLINGS: ReadonlySet<string> = new Set(['us', 'usa']);

const isCode = (part: string): boolean => /^[A-Za-z]{2}$/u.test(part);

/** Чтения двухбуквенного кода: страна и, для верхнего регистра, штат США. */
function codeReadings(part: string): { readings: Reading[]; state?: string } {
  const readings: Reading[] = [];
  const country = COUNTRY_NAMES[part.toLowerCase()];
  if (country) readings.push(country);
  const upper = part.toUpperCase();
  const state = part === upper && US_STATES[upper] !== undefined ? upper : undefined;
  if (state && !readings.includes(US)) readings.push(US);
  if (part === upper && GERMAN_STATE_CODES.has(upper) && !readings.includes('Германия')) {
    readings.push('Германия');
  }
  return { readings, ...(state ? { state } : {}) };
}

interface Tail {
  /** Страна названа явно (полное название или штат США по названию). */
  readonly explicit: readonly Reading[];
  /** Чтения двухбуквенных кодов хвоста. */
  readonly codes: readonly Reading[];
  /** Штат США, который читается кодом однозначно (код не бывает страной) или назван словами. */
  readonly state?: string;
  /** У кода есть и чтение «штат США», и чтение «страна». */
  readonly ambiguousState: boolean;
  /** Штат США по двухбуквенному коду, в том числе неоднозначному. */
  readonly codeState?: string;
}

function tailOf(place: string): Tail {
  const parts = place
    .split(',')
    .slice(1)
    .map((part) => part.trim())
    .filter(Boolean);
  const explicit: Reading[] = [];
  const codes: Reading[] = [];
  let state: string | undefined;
  let ambiguousState = false;
  let codeState: string | undefined;
  for (const part of parts) {
    // «US», «USA», «U.S.» — США названы прямо, это не двухбуквенный код неоднозначного чтения.
    if (US_SPELLINGS.has(part.toLowerCase().replace(/\./gu, ''))) {
      explicit.push(US);
      continue;
    }
    if (isCode(part)) {
      const read = codeReadings(part);
      codes.push(...read.readings);
      if (read.state) codeState = codeState ?? read.state;
      if (read.state && read.readings.length === 1) state = state ?? read.state;
      if (read.state && read.readings.length > 1) ambiguousState = true;
      continue;
    }
    const named = US_STATE_NAMES[part.toLowerCase()];
    const country = COUNTRY_NAMES[part.toLowerCase()];
    if (country) explicit.push(country);
    else if (named) {
      explicit.push(US);
      state = state ?? named;
    }
  }
  return {
    explicit,
    codes,
    ...(state ? { state } : {}),
    ambiguousState,
    ...(codeState ? { codeState } : {}),
  };
}

/**
 * Раздел тёзки или `undefined`, когда город остаётся в своём разделе. `slug` и `city` — результат
 * разбора до первой запятой. Пустой `slug` у результата — тёзка без своего раздела.
 */
export function homonymPlace(
  location: string | undefined,
  city: string,
  slug: string,
): { slug: string; label: string } | undefined {
  // Несколько мест через «;»: хвост чужого города не должен убрать из раздела первое место.
  const place = location?.split(PLACE_SEPARATOR)[0]?.trim();
  if (!place || !place.includes(',')) return undefined;
  const home = homeCountryOf(slug);
  if (!home) return undefined;
  const tail = tailOf(place);
  if (tail.explicit.length > 0) {
    if (tail.explicit.includes(home)) return undefined;
  } else {
    if (tail.codes.length === 0 && !tail.state) return undefined;
    if (tail.codes.includes(home)) return undefined;
  }
  // США названы явно: код вроде IN или CA — штат, а не страна.
  const usNamed = tail.explicit.includes(US);
  const state = tail.state ?? (usNamed ? tail.codeState : undefined);
  if (state && (usNamed || (!tail.ambiguousState && tail.explicit.length === 0))) {
    return { slug: `${slug}-${state.toLowerCase()}`, label: `${city}, ${state}` };
  }
  return { slug: '', label: city };
}
