/**
 * B946: части фразы, где кандидат говорит о себе: где живёт, откуда и в каком формате работает, есть ли у
 * него право на работу. Шаблон сверяется с целой частью фразы, а не с её куском: «рабочие визиты в 12 стран»,
 * «оформляла разрешения на работу для сотрудников» и «работаю в офисе продаж Сбера» — опыт. При сомнении
 * фраза остаётся: запрет уже стоит в запросе к модели.
 */
import { namesPlace } from './letterPlaces';
import { isFormatLabel, isRelocationClaim } from './letterRelocationClaims';

export const CAPITALISED = String.raw`\p{Lu}[\p{L}'’-]*(?:\s+\p{Lu}[\p{L}'’-]*)*`;

const RU_LEAD = String.raw`^(?:(?:и|я|сама?|на\s+данный\s+момент|в\s+настоящее\s+время|сейчас|теперь|пока|уже|также|давно|постоянно|обычно|последние\s+\d+\s+(?:лет|года))\s+)*`;
const RU_TIME = String.raw`(?:\s+(?:сейчас|постоянно|с\s+семь[её]й|с\s+\d{4}\s+года|(?:уже\s+|более\s+)*(?:\d+|два|две|три|четыре|пять|шесть|семь|восемь|девять|десять)\s+(?:лет|года?)))?`;
const RU_TOWN = String.raw`(?:г\.\s*|городе?\s+|города\s+)?`;
const RU_FORMAT = String.raw`(?:удал[её]нно|дистанционно|гибридно|на\s+удал[её]нке|из\s+дома|(?:в|из)\s+(?:вашем\s+)?офис[еа])`;
const RU_FORMATS = String.raw`${RU_FORMAT}(?:,?\s+(?:так\s+и|или|и)\s+${RU_FORMAT})*`;
const RU_ADJECTIVE = String.raw`(?:удал[её]нн|дистанционн|гибридн|офисн)(?:ый|ая|ую|ой|ому|ое)`;
const RU_FORMAT_NOUN = String.raw`(?:${RU_ADJECTIVE}(?:\s+(?:и|или)\s+${RU_ADJECTIVE})*\s+(?:работ[ауые]|формату?|режиму?|занятость)(?:\s+работы)?|удал[её]нк[ауе]|гибриду?)`;
const RU_RIGHT = String.raw`(?:право\s+на\s+работу|разрешение\s+на\s+работу|рабоч(?:ая|ую|ей)\s+виз[ауы]|вид\s+на\s+жительство|[Вв][Нн][Жж])`;
const RU_WHERE = String.raw`(?:\s+(?:(?:в|во|на)\s+)?${CAPITALISED})?`;

const EN_ADVERB = String.raw`(?:(?:currently|now|also|presently|permanently|fully|entirely|already|mostly|legally)\s+)*`;
const EN_SELF = String.raw`^(?:and\s+)?(?:I\s+am|I['’]m|am)\s+${EN_ADVERB}`;
const EN_TIME = String.raw`(?:\s+(?:with\s+my\s+(?:family|wife|husband|partner)|since\s+\d{4}|for\s+(?:over\s+|the\s+(?:last|past)\s+)?\d+\s+years))?`;
const EN_FORMAT = String.raw`(?:remote|remotely|hybrid|on-?site|in[ -]office|from\s+home)`;
const EN_FORMATS = String.raw`${EN_FORMAT}(?:,?\s+(?:or|and)\s+${EN_FORMAT})*(?:\s+(?:work|working|roles?|positions?|format|basis|set-?up|jobs?|opportunit(?:y|ies)|arrangements?))?(?:\s+from\s+${CAPITALISED})?`;
const EN_RIGHT = String.raw`(?:authori[sz]ed\s+to\s+work|eligible\s+to\s+work|right\s+to\s+work|work\s+(?:permit|authori[sz]ation|visa)|visa\s+sponsorship|residence\s+(?:permit|visa)|[Gg]olden\s+[Vv]isa)`;
const EN_WHERE = String.raw`(?:\s+(?:in|for)\s+(?:the\s+)?${CAPITALISED})?`;

/** Первая буква фразы приведена к строчной, кроме «I». */
const OWN_CLAIMS: readonly RegExp[] = [
  `${RU_LEAD}(?:живу|проживаю|базируюсь)${RU_TIME}\\s+(?:в|во|на|под|около)\\s+(?:${RU_TOWN}${CAPITALISED}|(?:одном|вашем|этом|том\\s+же)\\s+городе)${RU_TIME}$`,
  `${RU_LEAD}работаю\\s+(?:(?:сейчас|полностью|только|обычно)\\s+)?${RU_FORMATS}(?:\\s+из\\s+${CAPITALISED})?${RU_TIME}$`,
  `${RU_LEAD}(?:готова?|могу|хочу|хотела?\\s+бы|планирую|предпочитаю)\\s+(?:(?:полностью|только|также)\\s+)?работать\\s+(?:(?:полностью|только|как)\\s+)?${RU_FORMATS}${RU_WHERE}$`,
  `${RU_LEAD}(?:(?:готова?|открыта?)\\s+к|рассматриваю|предпочитаю|ищу|(?:меня\\s+)?интересует|(?:мне\\s+)?подходит)\\s+${RU_FORMAT_NOUN}$`,
  `${RU_LEAD}(?:у\\s+меня\\s+(?:уже\\s+)?(?:есть\\s+|имеется\\s+|оформлен[ао]?\\s+)?|есть\\s+|имею\\s+)(?:(?:действующ|постоянн|полн|бессрочн)\\p{L}+\\s+)?${RU_RIGHT}${RU_WHERE}$`,
  `${RU_LEAD}(?:мне\\s+)?(?:не\\s+)?(?:нужн[аоы]|требуется)\\s+(?:мне\\s+)?${RU_RIGHT}$`,
  `^(?:мой\\s+часовой\\s+пояс|my\\s+time\\s?zone)(?!\\p{L})`,
  `^(?:and\\s+)?(?:(?:I|I\\s+am|I['’]m|am)\\s+)?${EN_ADVERB}work(?:ing)?\\s+${EN_ADVERB}${EN_FORMATS}${EN_TIME}$`,
  `${EN_SELF}(?:open|available|ready|happy|willing)\\s+(?:to|for)\\s+(?:work(?:ing)?\\s+)?${EN_ADVERB}${EN_FORMATS}$`,
  `^(?:and\\s+)?I\\s+(?:prefer|seek|want|am\\s+looking\\s+for|am\\s+seeking)\\s+(?:to\\s+work\\s+)?(?:an?\\s+)?${EN_FORMATS}$`,
  `${EN_SELF}(?:comfortable|happy|used\\s+to)\\s+working\\s+${EN_ADVERB}${EN_FORMATS}$`,
  `^(?:and\\s+)?(?:I\\s+)?can\\s+work\\s+${EN_ADVERB}${EN_FORMATS}$`,
  `^(?:рабочая\\s+)?виза\\s+(?:мне\\s+)?не\\s+(?:нужна|требуется)$`,
  `${EN_SELF}(?:not\\s+)?${EN_RIGHT}${EN_WHERE}$`,
  `^(?:and\\s+)?(?:I\\s+|I['’]ve\\s+(?:got\\s+)?)?${EN_ADVERB}(?:(?:do\\s+not|don['’]t)\\s+)?(?:(?:have|hold|need|require)\\s+)?(?:(?:no|an?|the|valid|full|permanent|UAE|UK|US|EU|Schengen)\\s+)*${EN_RIGHT}${EN_WHERE}(?:\\s+(?:is\\s+)?(?:needed|required))?$`,
].map((source) => new RegExp(source, 'u'));

/** Место стоит на виду, но подойти может и компания: нужен известный город или страна. */
const OWN_PLACES: readonly RegExp[] = [
  `${RU_LEAD}нахожусь\\s+(?:сейчас\\s+)?(?:в|во|на)\\s+(${RU_TOWN}${CAPITALISED})${RU_TIME}$`,
  `^(?:сейчас\\s+(?:я\\s+)?|я\\s+(?:сейчас\\s+)?)(?:в|во)\\s+(${RU_TOWN}${CAPITALISED})$`,
  `^(?:я\\s+(?:сама?\\s+)?|сама?\\s+)(?:родом\\s+)?из\\s+(${RU_TOWN}${CAPITALISED})$`,
  `${RU_LEAD}(?:работаю|пишу(?:\\s+вам)?)\\s+(?:сейчас\\s+)?(?:из|в|во)\\s+(${RU_TOWN}${CAPITALISED})${RU_TIME}$`,
  `${EN_SELF}(?:living|residing|based|located|working|a\\s+resident|from)\\s+(?:(?:in|out\\s+of|near|of)\\s+)?(?:the\\s+)?(${CAPITALISED})${EN_TIME}$`,
  `^(?:and\\s+)?(?:I\\s+)?${EN_ADVERB}(?:live|reside|work)\\s+(?:in|out\\s+of|near|from)\\s+(?:the\\s+)?(${CAPITALISED})${EN_TIME}$`,
  `^(?:and\\s+)?(?:I\\s+am|I['’]m|am)\\s+(${CAPITALISED})-based$`,
  `^my\\s+(?:home|base)\\s+is\\s+(?:in\\s+)?(?:the\\s+)?(${CAPITALISED})$`,
].map((source) => new RegExp(source, 'u'));

const BARE_LIVE = new RegExp(`${RU_LEAD}(?:живу|проживаю)$|^I\\s+${EN_ADVERB}live$`, 'u');
const BARE_BASE = new RegExp(
  `^(?:(?:currently|now)\\s+)?(?:based|located|living|residing)\\s+in\\s+(?:the\\s+)?${CAPITALISED}$`,
  'u',
);
const PLACE_LABEL = new RegExp(
  `^(?:мой\\s+город|город(?:\\s+проживания)?|место\\s+жительства|локация|(?:my\\s+|current\\s+)?location)\\s*[:—–-]\\s*(${CAPITALISED})(?:,\\s*${CAPITALISED})*$`,
  'u',
);
const OWN_RIGHT = new RegExp(`^(?:${RU_RIGHT}${RU_WHERE}|${EN_RIGHT}${EN_WHERE})$`, 'u');
const FORMAT_WORDS =
  /офис|гибрид|удал[её]н|дистанц|remot|office|h[yí]brid|on-?site|переезд|релокац|relocat|umzug|télétravail|relocalis|reubic|realoca|mudança/iu;
/** Хвост «… и гибридный формат» состоит из слов о формате; «запустил удалённую поддержку» — опыт. */
const FORMAT_TAIL_WORD =
  /^(?:к|в|на|из|с|и|или|полностью|частично|возможн\p{L}*|наш\p{L}*|ваш\p{L}*|работ[аеуы]|работать|формат\p{L}*|режим\p{L}*|дома|to|for|in|on|or|the|an?|also|fully|partly|even|your|our|global\p{L}*|executive|international|work|working|format|roles?|positions?|basis|für|zu|einen?|den|au|à|une?|le|la|al?|el|o|ou|trabajo|trabalho|travail)$/iu;

/** Часовой пояс рядом с убранным местом выдаёт само место. */
const TIME_ZONE =
  /^(?:(?:мой\s+)?часовой\s+пояс|(?:my\s+)?time\s?zone)(?!\p{L})|^(?:UTC|GMT|МСК)\s?[+−–-]?\s?\d{0,2}$/iu;
/** Длиннее названия мест не бывают: проверка каждого слова не растёт с длиной письма. */
const MAX_PLACE_WORDS = 5;
const MAX_TAIL_WORDS = 4;
const COMPOUND_PLACE = /^(?:New|Нью|San|Los|Greater|Central|Downtown)(?!\p{L})/u;

/** Часть фразы без хвостовых знаков; первая буква строчная, чтобы шаблон не зависел от начала фразы. */
export function bareClause(clause: string): string {
  return clause
    .trim()
    // «📍 Dubai-based»: значок перед словами смысла не меняет.
    .replace(/^[^\p{L}\p{N}«"“(]+/u, '')
    .replace(/[.!?…]{1,3}$/u, '')
    .replace(/\([^()]{0,60}\)$/u, '')
    .trim()
    .replace(/^\p{Lu}(?=\p{Ll})|^[ЯИУ](?=\s)/u, (letter) => letter.toLowerCase());
}

/** «Россети Москва» и «Dubai Holding» — компании, «Нижний Новгород» — город. */
function isPlace(text: string): boolean {
  if (/^(?:г\.|город)/u.test(text)) return true;
  const words = text.split(/\s+/u);
  if (words.length > MAX_PLACE_WORDS || !namesPlace(text)) return false;
  return (
    words.length === 1 ||
    COMPOUND_PLACE.test(text) ||
    words.every(namesPlace) ||
    !words.some(namesPlace)
  );
}

/** Кандидат говорит о своём месте, формате работы или праве на работу. */
export function isOwnClaim(clause: string): boolean {
  const text = bareClause(clause);
  if (OWN_CLAIMS.some((claim) => claim.test(text)) || isRelocationClaim(text)) return true;
  return OWN_PLACES.some((claim) => {
    const place = claim.exec(text)?.[1];
    return place !== undefined && isPlace(place);
  });
}

/** «Живу и работаю в Дубае»: одно «живу» решает продолжение, «живу и дышу продажами» остаётся. */
export const isBareLive = (clause: string) => BARE_LIVE.test(bareClause(clause));

/** «Based in Dubai» без подлежащего: чьё это место, решает соседняя часть фразы. */
export const isBareBase = (clause: string) => BARE_BASE.test(bareClause(clause));

const BASED_TAG = /^(?:(?:currently|now)\s+)?(\p{L}[\p{L}'’-]*(?:\s+\p{Lu}[\p{L}'’-]*)*)-based$/u;

/** «Dubai-based» без остальной фразы. */
export function isBasedTag(text: string): boolean {
  const place = BASED_TAG.exec(bareClause(text))?.[1];
  return place !== undefined && isPlace(place.replace(/^\p{Ll}/u, (letter) => letter.toUpperCase()));
}

/** Часть заголовка, где стоит одно место: «COO | Dubai». */
export const isHomePlace = (text: string): boolean =>
  new RegExp(`^${CAPITALISED}$`, 'u').test(text.trim()) && isPlace(text.trim());

const TAG_BREAK = /\s*[·•,/&]\s*|\s+(?:and|or|и|или)\s+/u;
const FORMAT_TAG =
  /^(?:(?:fully|global|полностью)\s+)?(?:remote(?:ly)?|hybrid|on-?site|relocation|удал[её]нно|удал[её]нка|гибрид(?:но)?|релокация|переезд)$/iu;

/** Часть строки профиля «COO | Dubai · Remote»: только места и форматы. Одно место бывает и именем: «Владимир». */
export function isPlaceTag(segment: string): boolean {
  if (isBasedTag(segment)) return true;
  const tags = segment
    .replace(/^[^\p{L}\p{N}]+|[\s.!?…]+$/gu, '')
    .split(TAG_BREAK)
    .filter(Boolean);
  const formats = tags.filter((tag) => FORMAT_TAG.test(tag));
  if (formats.length === 0 && tags.length < 2) return false;
  // «HR | Relocation» — специализация.
  if (tags.length > 0 && tags.every((tag) => /^(?:relocation|релокация|переезд)$/iu.test(tag))) return false;
  return tags.every((tag) => FORMAT_TAG.test(tag) || (/^\p{Lu}/u.test(tag) && isPlace(tag)));
}

/** «Location: Dubai, UAE.» — строка целиком. */
export function isPlaceLabel(sentence: string): boolean {
  if (isFormatLabel(bareClause(sentence))) return true;
  const place = PLACE_LABEL.exec(bareClause(sentence))?.[1];
  return place !== undefined && isPlace(place);
}

/** Хвост убранной части без своего сказуемого: «…, ОАЭ», «… и гибридный формат». */
export function continuesClaim(clause: string): boolean {
  const text = clause.trim().replace(/[.!?…]{1,3}$/u, '');
  if (TIME_ZONE.test(text)) return true;
  if (/\d/u.test(text)) return false;
  if (new RegExp(`^${CAPITALISED}$`, 'u').test(text)) return isPlace(text);
  if (OWN_RIGHT.test(bareClause(text))) return true;
  const words = text.split(/[\s,/&]+/u).filter(Boolean);
  return (
    FORMAT_WORDS.test(text) &&
    words.length <= MAX_TAIL_WORDS &&
    words.every((word) => FORMAT_WORDS.test(word) || FORMAT_TAIL_WORD.test(word))
  );
}
