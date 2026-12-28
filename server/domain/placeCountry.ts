/**
 * B991: страна строки места. Код штата США или провинции Канады совпадает с ISO-кодом страны
 * («AZ» — Азербайджан, «DE» — Германия), поэтому по одному коду страна не выбирается.
 * Порядок: названная страна → «город, регион, CC» → индекс США → город по словарю → неизвестно.
 */
import { northAmericanCountryOf } from '../../shared/postalPlace';
import { cityCountryCodes, countryCodeFromNameOrCode, countryCodeOf } from './geoCoordinates';
import { regionOfPlaceText } from './placeRegionText';

const US_STATE_NAMES: ReadonlySet<string> = new Set(
  (
    'alabama|alaska|arizona|arkansas|california|colorado|connecticut|delaware|florida|hawaii|idaho|' +
    'illinois|indiana|iowa|kansas|kentucky|louisiana|maine|maryland|massachusetts|michigan|minnesota|' +
    'mississippi|missouri|montana|nebraska|nevada|new hampshire|new jersey|new mexico|new york|' +
    'north carolina|north dakota|ohio|oklahoma|oregon|pennsylvania|rhode island|south carolina|' +
    'south dakota|tennessee|texas|utah|vermont|virginia|washington|west virginia|wisconsin|wyoming'
  ).split('|'),
);
const CANADIAN_PROVINCE_NAMES: ReadonlySet<string> = new Set(
  'ontario|quebec|québec|british columbia|alberta|manitoba|saskatchewan|nova scotia'.split('|'),
);
/** Города-тёзки: без уточнения площадки пишут так крупнейший из них. */
const PLAIN_CITIES: ReadonlyMap<string, string> = new Map(
  Object.entries({
    GB: 'london|лондон|manchester',
    US:
      'palo alto|mountain view|cupertino|san francisco|san francisco bay area|los angeles|new york city|' +
      'san jose|san diego|sunnyvale|menlo park|boston|chicago|seattle|austin|denver|atlanta|dallas|houston',
    AU: 'sydney|melbourne',
    ES: 'madrid|barcelona',
    IN: 'mumbai|hyderabad',
    BY:
      'брест|жодино|полоцк|новополоцк|орша|лида|мозырь|слуцк|жлобин|кобрин|слоним|волковыск|глубокое|' +
      'жабинка|береза|берёза|заславль|кореличи|кричев|лиозно|логойск|несвиж|новогрудок|пружаны|речица|' +
      'смолевичи|столин|фаниполь',
    KZ: 'акколь|жаркент|каскелен|конаев|косшы|кульсары|сарыозек|степногорск|талгар',
    KG: 'кант|токмок',
    UZ: 'янгиюль',
  }).flatMap(([code, cities]) => cities.split('|').map((city) => [city, code] as const)),
);
const COUNTRY_ALIASES: Readonly<Record<string, string>> = {
  england: 'GB',
  scotland: 'GB',
  wales: 'GB',
  'united states of america': 'US',
  'u.s.': 'US',
  'u.s.a.': 'US',
  deutschland: 'DE',
  'vereinigtes königreich': 'GB',
  nederland: 'NL',
  belgique: 'BE',
  prc: 'CN',
  brasil: 'BR',
  españa: 'ES',
  // Штаты Австралии: словарь городов читает «QLD» как код аэропорта в Алжире.
  qld: 'AU',
  nsw: 'AU',
};
/**
 * Коды, где «страна» на деле не встречается, и при незнакомом городе это США. AZ и MD: настоящие
 * Азербайджан и Молдова пишутся словом (замер B991). AL, LA, NE: на выборке не меньше 20 мест с
 * известным городом и не меньше 99 % из них в США. DE, IN и CA сюда не добавлять.
 */
const STATE_ONLY_CODES: ReadonlySet<string> = new Set(['AL', 'AZ', 'LA', 'MD', 'NE']);
/**
 * «Город, XX», где город словарю незнаком: по всем таким местам выборки прода чужих не больше 2 %.
 * SC, PR, MT, IN, ID и AR сюда не добавлять (Бразилия, Индия, Индонезия, Аргентина).
 */
const UNKNOWN_CITY_US_CODES: ReadonlySet<string> = new Set(
  'CA|CO|GA|IL|KY|MA|ME|MN|MO|MS|NC|PA|SD|TN|VA'.split('|'),
);
/** Крупные города, названные не первыми: «Whitefield, Bengaluru», «UNLV Campus, Las Vegas». */
const LATER_CITIES: ReadonlyMap<string, string> = new Map([
  ...PLAIN_CITIES,
  ['las vegas', 'US'],
  ['bengaluru', 'IN'],
  ['bangalore', 'IN'],
  ['são paulo', 'BR'],
  ['zurich', 'CH'],
  ['zürich', 'CH'],
  ['dubai', 'AE'],
  ['auckland', 'NZ'],
  ['liverpool', 'GB'],
]);
/**
 * Малые города Делавэра, которых словарь не знает или знает только за рубежом («Glasgow», «Newport»).
 * Прочее незнакомое «город, DE» — Германия: в выборке прода из 153 таких мест делавэрских было 2.
 */
const DELAWARE_TOWNS: ReadonlySet<string> = new Set([
  'dover',
  'new castle',
  'claymont',
  'seaford',
  'middletown',
  'milford',
  'hockessin',
  'lewes',
  'millsboro',
  'frankford',
  'georgetown',
  'glasgow',
  'newport',
  'bear',
  'selbyville',
  'bridgeville',
  'harrington',
  'delmar',
  'rehoboth beach',
  'ocean view',
  'delaware',
]);
const HTML_APOSTROPHE = /&apos;|&#0?39;|&#x27;/giu;
/** Коды, где «город, регион, CC» действительно пишут о стране; прочие коды штатов — штаты. */
const COUNTRY_TAIL_CODES: ReadonlySet<string> = new Set(['CA', 'DE', 'IL', 'IN']);
const GERMAN_STATES: ReadonlySet<string> = new Set(
  (
    'baden-württemberg|bavaria|bayern|brandenburg|hessen|hesse|niedersachsen|lower saxony|' +
    'nordrhein-westfalen|north rhine-westphalia|rheinland-pfalz|saarland|sachsen|saxony|' +
    'sachsen-anhalt|schleswig-holstein|thüringen|mecklenburg-vorpommern'
  ).split('|'),
);
const WORK_MODE = /\b(?:open to )?(?:remote|hybrid|on-?site)\b|удал[её]нно|гибрид/giu;
const HTML_MARKUP = /<[^>]*>|&nbsp;/giu;
/** «N.L.» — мексиканский штат, «St.» — кантон Санкт-Галлен: это не Нидерланды и не Сан-Томе. */
const NOT_A_COUNTRY: ReadonlySet<string> = new Set(['n.l.', 'st.']);
/** «..., IDF, fr»: часть площадок пишет код страны строчными. */
const LOWER_CODE = /^[a-z]{2}$/u;
/** «PA - Philadelphia»: штат впереди через тире, а не Панама. */
const DASHED_STATE = /^[A-Z]{2}\s+[-–—]\s/u;
/** «CO Office», «PA or Remote» после снятия формата: хвост, не часть кода. */
const EDGE_DASH = /^[-–—]+\s*|\s*[-–—]+$/gu;
const PART_NOISE = /\s+(?:or|office)$/iu;
const WORKDAY_CODE = /^([A-Z]{2})([-_])(.+)$/u;
const NOT_LISTED_PLACE = /^\d+\s+locations?$/iu;
const TWO_LETTER_CODE = /^[A-Z]{2}$/u;
const DELAWARE_ZIP = /^19[7-9]/u;

function partsOf(location: string): string[] {
  return (
    location
      .replace(WORK_MODE, ' ')
      // «CA USA»: страна после кода штата без запятой.
      .split(/[,()]+|\s+[-–—]\s+|\s+(?=USA?$)/u)
      .map((part) => part.replace(/\s+/gu, ' ').trim().replace(PART_NOISE, ''))
      .map((part) => part.replace(EDGE_DASH, ''))
      // «(10082)», «GA, 30041»: голое число — индекс или номер площадки, не часть адреса.
      .filter((part) => part && !/^\d+$/u.test(part))
  );
}

function countryName(part: string): string | undefined {
  // «BF-1» — номер корпуса: словарь стран отбрасывает цифры и видит Буркина-Фасо.
  if (/\d/u.test(part) || NOT_A_COUNTRY.has(part.toLowerCase())) return undefined;
  return COUNTRY_ALIASES[part.toLowerCase()] ?? countryCodeFromNameOrCode(part);
}

const officeless = (city: string): string => city.replace(/\s+(?:office|hq|campus)$/iu, '');
const plainCity = (city: string): string | undefined =>
  PLAIN_CITIES.get(officeless(city).toLowerCase());

function codesOfCity(city: string): ReadonlySet<string> {
  const plain = plainCity(city);
  return plain ? new Set([plain]) : cityCountryCodes(officeless(city));
}

/** «Фокино (Брянская область)», «Севастополь»: словарь мест платформы относит их к российскому рынку. */
function russianPlace(text: string): boolean {
  return !/[іїєґ]/iu.test(text) && regionOfPlaceText(text) === 'ru';
}

function cityCountry(city: string, text: string): string | undefined {
  const plain = plainCity(city);
  if (plain) return plain;
  const code = /\d/u.test(city) ? undefined : countryCodeOf(city);
  const russian = russianPlace(text);
  // Город, который словарь стран относит к Украине, здесь не переписывается: Крым — как раньше.
  if (russian && (!code || (code !== 'UA' && text.includes('(')))) return 'RU';
  return code;
}

/** Страна, названная словом: «Germany», «USA», «US». Двухбуквенный код словом не считается. */
function namedCountries(parts: readonly string[]): ReadonlySet<string> {
  const codes = new Set<string>();
  const [first = '', ...tail] = parts;
  // «CA, us»: строчными США пишут только последней частью, «remote in us» — не это.
  for (const [index, part] of parts.entries()) {
    const name = index > 0 ? part.toUpperCase() : part;
    if (name === 'US' || name === 'USA') codes.add('US');
  }
  // «Lebanon, IN», «Mexico, MO»: перед кодом штата стоит город, а не страна.
  const stateLast = northAmericanCountryOf(parts.at(-1) ?? '') === 'United States';
  // «2807 Plaza Drive, Peru, IL - Peru, IL 61354»: этот город может повторяться.
  const cityBeforeState = stateLast ? parts.at(-2)?.toLowerCase() : undefined;
  for (const part of tail) {
    const name = part.toLowerCase();
    if (name === cityBeforeState) continue;
    if (name === 'georgia') {
      const byCity = countryCodeOf(first);
      if (byCity === 'GE' || byCity === 'US') codes.add(byCity);
    } else if (US_STATE_NAMES.has(name)) codes.add('US');
    else if (CANADIAN_PROVINCE_NAMES.has(name)) codes.add('CA');
    else if (part.length > 2) {
      const code = countryName(part);
      if (code) codes.add(code);
    }
  }
  return codes;
}

/** «BC, CA» — провинция Канады, а не город в Калифорнии. */
function isUnknownUsTown(city: string, code: string): boolean {
  return UNKNOWN_CITY_US_CODES.has(code) && !TWO_LETTER_CODE.test(city);
}

function isDelawarePlace(city: string): boolean {
  return /\bcounty$/iu.test(city) || DELAWARE_TOWNS.has(officeless(city).toLowerCase());
}

/** «Город, XX [индекс]»: XX бывает штатом, провинцией и кодом страны одновременно. */
function twoPartCountry(city: string, tail: string): string | undefined {
  const match = /^([A-Z]{2})(?:\s+(.+))?$/u.exec(tail);
  if (!match) return undefined;
  const [, code = '', postal] = match;
  const iso = countryCodeFromNameOrCode(code);
  const known = codesOfCity(city);
  const state = northAmericanCountryOf(tail);
  if (!state) return iso && (code === 'UK' || known.size === 0 || known.has(iso)) ? iso : undefined;
  const home = state === 'Canada' ? 'CA' : 'US';
  if (!iso || iso === home) return home;
  if (postal) {
    if (known.has(iso)) return iso;
    // Немецкие индексы тоже пятизначные; у Делавэра они начинаются с 197–199.
    return code === 'DE' && !DELAWARE_ZIP.test(postal) ? iso : home;
  }
  if (known.has(iso)) return known.has(home) ? undefined : iso;
  if (known.has(home) || STATE_ONLY_CODES.has(code)) return home;
  if (known.size === 0 && isUnknownUsTown(city, code)) return home;
  if (code === 'DE') return isDelawarePlace(city) ? home : iso;
  // «Doetinchem, NL»: незнакомый город с NL — Нидерланды, а не Ньюфаундленд.
  return code === 'NL' && known.size === 0 ? iso : undefined;
}

/** «Город, регион, CC»: CC — код страны, если только словарь не знает город лишь в США. */
function regionCountry(city: string, region: string, code: string): string | undefined {
  const known = codesOfCity(city);
  const iso = countryCodeFromNameOrCode(code);
  if (!iso) return twoPartCountry(city, code);
  // «Streeterville, Chicago, IL»: город перед кодом, который есть только в США.
  const beforeCode = codesOfCity(region);
  if (beforeCode.has('US') && !beforeCode.has(iso) && !known.has(iso)) return 'US';
  // «Sheraton Brentwood, TN» после тире — три части, но не Тунис.
  const isState = northAmericanCountryOf(code) === 'United States';
  if (isState && !COUNTRY_TAIL_CODES.has(code) && !known.has(iso))
    return twoPartCountry(city, code);
  return known.size > 0 && !known.has(iso) && known.has('US') ? 'US' : iso;
}

/** «DE_Ulm» — страна, «MO-St. Louis» — штат: общий код через дефис решает город. */
function workdayCountry(text: string): string | undefined {
  const [, code = '', separator, rest = ''] = WORKDAY_CODE.exec(text) ?? [];
  // «BF-1» — номер корпуса, а не формат Workday.
  const iso = code && !/^\d/u.test(rest) ? countryCodeFromNameOrCode(code) : undefined;
  if (!iso || separator === '_' || !northAmericanCountryOf(code)) return iso;
  const [city = ''] = partsOf(rest);
  const known = codesOfCity(city);
  if (known.has(iso)) return iso;
  return known.has('US') ? 'US' : undefined;
}

function codedCountry(parts: readonly string[]): string | undefined {
  const last = parts.at(-1) ?? '';
  const city = parts.at(-3) ?? parts[0] ?? '';
  if (parts.length >= 3 && TWO_LETTER_CODE.test(last))
    return regionCountry(city, parts.at(-2) ?? '', last);
  return twoPartCountry(parts.at(-2) ?? '', last);
}

function laterCity(parts: readonly string[]): string | undefined {
  const found = parts.map((part) => LATER_CITIES.get(part.toLowerCase()));
  return found.find((code) => code !== undefined);
}

/** «TX, Austin», «CA - Orange County», «Georgia - Kennesaw»: штат впереди. */
function leadingStateCountry(first: string, rest: readonly string[]): string | undefined {
  const [city = ''] = rest;
  if (northAmericanCountryOf(first) === 'United States') {
    const county = rest.some((part) => /\bcounty\b/iu.test(part));
    return !countryCodeFromNameOrCode(first) || county ? 'US' : undefined;
  }
  if (!US_STATE_NAMES.has(first.toLowerCase()) && first.toLowerCase() !== 'georgia')
    return undefined;
  return codesOfCity(city).has('GE') ? undefined : 'US';
}

/** Штат-тёзка страны впереди через тире: решает город, незнакомый — страны нет. */
function dashedStateCountry(text: string, code: string, city: string): string | undefined {
  // CA тоже здесь: «CA - Sacramento Center» — Калифорния, не Канада.
  if (!DASHED_STATE.test(text) || (code !== 'CA' && COUNTRY_TAIL_CODES.has(code))) return undefined;
  if (northAmericanCountryOf(code) !== 'United States') return undefined;
  // «MONTREAL HUB», «Sacramento Center»: незнакомую площадку узнаём по первому слову.
  const whole = codesOfCity(city);
  const known = whole.size > 0 ? whole : codesOfCity(city.split(' ')[0] ?? '');
  if (known.has(code)) return code;
  return known.has('US') ? 'US' : '';
}

/** Последняя часть из трёх и более — код страны, даже строчными. */
function upperTail(parts: readonly string[]): readonly string[] {
  const last = parts.at(-1) ?? '';
  return parts.length >= 3 && LOWER_CODE.test(last)
    ? [...parts.slice(0, -1), last.toUpperCase()]
    : parts;
}

function countryOfPlace(text: string): string | undefined {
  const workday = workdayCountry(text);
  if (workday) return workday;
  const parts = upperTail(partsOf(text));
  const [first] = parts;
  const last = parts.at(-1);
  if (!first || !last) return undefined;
  if (parts.length === 1) {
    const state = US_STATE_NAMES.has(first.toLowerCase()) ? 'US' : undefined;
    // «Remote, ME»: одинокий код штата — не Черногория.
    const stateCode =
      northAmericanCountryOf(first) === 'United States' && !COUNTRY_TAIL_CODES.has(first);
    if (stateCode && countryCodeFromNameOrCode(first)) return undefined;
    return countryName(first) ?? state ?? cityCountry(first, text);
  }
  // «India, IN»: код повторяет названную страну, а не Индиану.
  const firstNamed = first.length > 2 ? countryName(first) : undefined;
  if (firstNamed && firstNamed === countryCodeFromNameOrCode(last)) return firstNamed;
  if (last === 'DE' && parts.some((part) => GERMAN_STATES.has(part.toLowerCase()))) return 'DE';
  const named = namedCountries(parts);
  if (named.size > 0) return named.size === 1 ? [...named][0] : undefined;
  if (northAmericanCountryOf(last) || TWO_LETTER_CODE.test(last.split(' ')[0] ?? '')) {
    const code = last.split(' ')[0] ?? '';
    // «Bengaluru, KA», «Sao Goncalo, RJ»: буквы не штат и не страна — решает город.
    const unknownCode = !northAmericanCountryOf(last) && !countryCodeFromNameOrCode(code);
    return codedCountry(parts) ?? (unknownCode ? cityCountry(first, text) : undefined);
  }
  const leading = leadingStateCountry(first, parts.slice(1));
  if (leading) return leading;
  // Пустая строка — «штат впереди, город неизвестен»: имя страны по коду тут не берётся.
  const dashed = dashedStateCountry(text, first, parts[1] ?? '');
  if (dashed !== undefined) return dashed || undefined;
  return countryName(first) ?? cityCountry(first, text) ?? laterCity(parts.slice(1));
}

/** Формат работы без места: такая часть списка ничего не говорит о стране. */
function isBlankPlace(place: string): boolean {
  return !/[\p{L}\p{N}]/u.test(place.replace(WORK_MODE, ' '));
}

/**
 * «Houston/Corporate», «São Paulo/SP»: кусок без запятой и без страны — подразделение, его
 * пропускаем. Неясное «город, XX» по-прежнему оставляет место без страны.
 */
function countryOfSlashed(place: string): string | undefined {
  const pieces = place.split(/[/|]/u).filter((piece) => !isBlankPlace(piece));
  const found = pieces.map((piece) => ({ piece, code: countryOfPlace(piece.trim()) }));
  const counted = found.filter(({ piece, code }) => code !== undefined || piece.includes(','));
  const codes = new Set(counted.map(({ code }) => code));
  return codes.size === 1 ? [...codes][0] : undefined;
}

/**
 * Строки мест повторяются, а подбор спрашивает их тысячами. Разных строк: ~25 тыс. в списке из
 * 61 тыс. карточек, в каталоге не меньше 90 тыс.; 150 тыс. записей — около 12 МБ.
 * Переполненный кэш очищается целиком: удаление по одной самой старой записи из `Map` стоит
 * десятки микросекунд на строку и растёт с пределом.
 */
const CACHE_LIMIT = 150_000;
const cache = new Map<string, string | undefined>();

function countryOfList(text: string): string | undefined {
  const codes = new Set(
    text
      .split(/[;·]+/u)
      .map((place) => place.trim())
      .filter((place) => !isBlankPlace(place))
      .map(countryOfSlashed),
  );
  // `undefined` в наборе — одно из мест неясно: страну остальных за всех не называем.
  return codes.size === 1 ? [...codes][0] : undefined;
}

/** ISO-код одной страны; две разные страны, хоть одно неясное место или пусто — `undefined`. */
export function placeCountry(location: string | null | undefined): string | undefined {
  // «Eagle&apos;s View»: «;» сущности иначе делит место надвое.
  const text = location?.replace(HTML_APOSTROPHE, '’').replace(HTML_MARKUP, ' ').trim();
  if (!text || NOT_LISTED_PLACE.test(text)) return undefined;
  if (cache.has(text)) return cache.get(text);
  const code = countryOfList(text);
  if (cache.size >= CACHE_LIMIT) cache.clear();
  cache.set(text, code);
  return code;
}
