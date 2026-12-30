import { areasIn } from '../vacancies/placeNames';

/**
 * B922: в какой стране текст вакансии требует жить, находиться или иметь право на работу.
 * Страна вне такой фразы («US company», «clients in the US») требованием не считается.
 */
export interface CountryDemand {
  /** Коды стран и блоков («US», «EU»): подходит любая из названных вместе. */
  readonly areas: readonly string[];
  /** Нужно гражданство: права на работу мало. */
  readonly citizenship: boolean;
}

/** До двух слов вплотную к пометке: «U.S.-based», «United States citizen». */
const PLACE = String.raw`(?<place>[\p{L}.]{2,20}(?:\s[\p{L}.]{2,20})?)`;
/** «US-based company» говорит о компании, а не о кандидате. */
const NOT_PERSON =
  /^[-\s]+(?:[\p{L}-]+\s+)?(?:compan|clients?\b|customers?\b|teams?\b|start-?ups?\b|firms?\b|business|employers?\b|users?\b|partners?\b|investors?\b|organi[sz]|brands?\b|banks?\b|provider|stakeholder|office)/iu;
const PERSON = String.raw`(?:candidates?|applicants?|individuals|professionals|residents?|talent)`;

/** Страна стоит перед пометкой: сначала ищется слово, потом читается короткий кусок вокруг него. */
interface MarkRule {
  readonly mark: RegExp;
  readonly before: RegExp;
  readonly after?: RegExp;
  readonly unless?: RegExp;
}
const BASED = /[-\s]based\b/giu;
const BEFORE: readonly MarkRule[] = [
  { mark: BASED, before: new RegExp(String.raw`\bremote(?:ly)?\b[\s,(:–—-]{1,4}${PLACE}$`, 'iu'), unless: NOT_PERSON },
  { mark: BASED, before: new RegExp(String.raw`\b(?:role|position|job|opportunity)\s+is\s+${PLACE}$`, 'iu'), unless: NOT_PERSON },
  { mark: BASED, before: new RegExp(String.raw`\bmust\s+be\s+${PLACE}$`, 'iu'), unless: NOT_PERSON },
  { mark: BASED, before: new RegExp(String.raw`(?<![\p{L}.])${PLACE}$`, 'iu'), after: new RegExp(String.raw`^\s+(?:remote|role|position|only|${PERSON})\b`, 'iu') },
  {
    mark: /[-\s]only\b/giu,
    before: new RegExp(String.raw`(?<![\p{L}.])${PLACE}(?:\s+(?:${PERSON}|citizens?))?$`, 'iu'),
    after: /^\s*(?:[).,;!|\n]|$)|^\s+(?:remote|role|position)\b/iu,
  },
  {
    mark: new RegExp(String.raw`\s${PERSON}\b`, 'giu'),
    before: new RegExp(String.raw`\bonly\s+${PLACE}$`, 'iu'),
  },
  { mark: /\s(?:work|employment)\s+(?:authori[sz]ation|permit)\b/giu, before: new RegExp(String.raw`(?<![\p{L}.])${PLACE}$`, 'iu') },
];

/** Страна стоит после фразы. */
const AFTER: readonly RegExp[] = [
  /\b(?:authori[sz]ed|eligible|permitted|entitled|allowed|right)\s+to\s+(?:live\s+and\s+)?work\s+(?:(?:legally|lawfully|remotely|permanently|full-time)\s+)?(?:for\s+any\s+employer\s+)?(?:with)?in\s+/giu,
  /\b(?:(?:work|employment)\s+(?:authori[sz]ation|permit|visa)|right\s+to\s+work)\s+(?:in|for)\s+/giu,
  /\b(?:must|required\s+to|needs?\s+to|have\s+to)\s+(?:currently\s+)?(?:be\s+)?(?:(?:physically|currently|permanently|already)\s+)?(?:(?:located|based|reside|residing|(?:an?\s+)?(?:(?:legal|lawful|permanent)\s+)?residents?|live|living)\s+)?(?:with)?(?:in|of)\s+/giu,
  /\b(?:only\s+)?(?:considering|accepting|hiring)\s+(?:only\s+)?(?:candidates|applicants)\s+(?:who\s+)?(?:located|based|residing|living|reside|live)\s+(?:with)?in\s+/giu,
  /(?<!\p{L})(?:прав\p{L}*|разрешени\p{L}*)\s+на\s+работу\s+(?:в|на\s+территории)\s+/giu,
  /(?<!\p{L})(?:находиться|проживать|проживание|нахождение)\s+(?:в|на\s+территории)\s+/giu,
];

/** «reside in one of the following states: CA, NY»: штаты есть только в США, перечень не разбираем. */
const STATES = /\b(?:reside|residing|residents?|live|living|located|based)\s+(?:with)?(?:in|of)\s+(?:any\s+|one\s+)?(?:of\s+)?(?:the\s+following|these)\s+(?:U\.?S\.?\s+)?states\b/iu;

const CITIZEN = /\scitizen(?:s|ship)?\b/giu;
const CITIZEN_RULES: readonly MarkRule[] = [
  { mark: CITIZEN, before: new RegExp(String.raw`\b(?:must\s+be|only|requires?|proof\s+of|limited\s+to)\s+(?:an?\s+|the\s+)?(?:active\s+)?${PLACE}$`, 'iu') },
  { mark: CITIZEN, before: new RegExp(String.raw`(?<![\p{L}.])${PLACE}$`, 'iu'), after: /^\s+(?:is\s+|are\s+)?(?:required|only)\b/iu },
];
const CITIZEN_AFTER = /(?<!\p{L})(?:гражданств\p{L}*|только\s+(?:для\s+)?граждан\p{L}*)[\s:–—-]+/giu;
/** «U.S. citizen or permanent resident»: права на работу достаточно. */
const OR_RESIDENT = /^\s*(?:,|\/|or|and)\s*(?:an?\s+)?(?:lawful\s+|legal\s+)?(?:permanent|green|resident|authori[sz]ed|otherwise|visa)/iu;
const NOT_REQUIRED = /^[^.;\n]{0,30}(?<!\p{L})(?:не\s+(?:требу|обязат|важн|нужн)|люб)/iu;

const WINDOW = 60;
/** Дальше говорят уже о другом: «in Canada to support US clients», «US time zone». */
const CUT = /[;:!?\n)]|\.(?:\s|$)|\s(?:to|with|for|who|where|while|serving|чтобы|для)\s/iu;
const CLOCK = /^[^.;\n]{0,30}\b(?:time\s?-?zones?|hours)\b/iu;

/** Сокращения и падежи, которых нет в общем словаре мест. */
const RUSSIAN_SHORT: readonly (readonly [RegExp, string])[] = [
  [/(?<!\p{L})РБ(?!\p{L})/gu, 'Беларусь'],
  [/(?<!\p{L})ЕС(?!\p{L})/gu, 'EU'],
  [/(?<!\p{L})ЕАЭС(?!\p{L})/gu, 'Россия, Беларусь, Казахстан, Армения, Киргизия'],
];

/** «в Германии» → «Германия», «в Польше» → «Польша», «в Казахстане» → «Казахстан». */
const nominatives = (word: string): readonly string[] => [
  word.replace(/и$/u, 'я'),
  word.replace(/[еы]$/u, 'а'),
  word.replace(/[еау]$/u, ''),
];

function areasOf(text: string): readonly string[] {
  const plain = RUSSIAN_SHORT.reduce((value, [pattern, name]) => value.replace(pattern, name), text);
  const cased = plain.match(/\p{Script=Cyrillic}{4,}/gu) ?? [];
  return [...new Set(areasIn(` ${[plain, ...cased.flatMap(nominatives)].join(' ; ')} `))];
}

const demand = (text: string, citizenship = false): readonly CountryDemand[] => {
  const areas = areasOf(text);
  return areas.length > 0 ? [{ areas, citizenship }] : [];
};

const tailOf = (text: string, match: RegExpMatchArray): string => {
  const end = (match.index ?? 0) + match[0].length;
  return text.slice(end, end + WINDOW);
};

function markDemands(text: string, { mark, before, after, unless }: MarkRule, isCitizenship = false): readonly CountryDemand[] {
  return [...text.matchAll(mark)].flatMap((match) => {
    const tail = tailOf(text, match);
    if (unless?.test(tail) || after?.test(tail) === false) return [];
    const at = match.index ?? 0;
    const place = before.exec(text.slice(Math.max(0, at - WINDOW), at))?.groups?.place;
    return place ? demand(place, isCitizenship && !OR_RESIDENT.test(tail)) : [];
  });
}

export function countryDemands(text: string): readonly CountryDemand[] {
  const before = BEFORE.flatMap((rule) => markDemands(text, rule));
  const after = AFTER.flatMap((rule) =>
    [...text.matchAll(rule)].flatMap((match) => {
      const tail = tailOf(text, match);
      return CLOCK.test(tail) ? [] : demand(tail.split(CUT)[0] ?? '');
    }),
  );
  const citizens = CITIZEN_RULES.flatMap((rule) => markDemands(text, rule, true));
  const russian = [...text.matchAll(CITIZEN_AFTER)].flatMap((match) => {
    const tail = tailOf(text, match);
    return NOT_REQUIRED.test(tail) ? [] : demand(tail.split(CUT)[0] ?? '', true);
  });
  const states = STATES.test(text) ? demand('US') : [];
  return [...before, ...after, ...states, ...citizens, ...russian];
}

const UNNAMED = /\b(?:legally\s+)?authori[sz]ed\s+to\s+work\b|\blegally\s+(?:eligible|entitled|permitted|able)\s+to\s+work\b|\bwork\s+authori[sz]ation\s+(?:is\s+)?required\b/giu;
const OWN_COUNTRY = /^[^.;\n]{0,40}\b(?:your\s+(?:own\s+)?(?:country|location|home)|country\s+of\s+residence|where\s+(?:you|they)\s+(?:live|reside|are))/iu;

/** Требуют право на работу, а страну не называют; право там, где кандидат живёт, не в счёт. */
export function asksUnnamedRight(text: string): boolean {
  return [...text.matchAll(UNNAMED)].some((match) => !OWN_COUNTRY.test(tailOf(text, match)));
}
