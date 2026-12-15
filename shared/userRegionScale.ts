/**
 * B861: регион пользователя (ru или eu) по шкале признаков. О гражданстве не спрашиваем никогда
 * (решение владельца 15.12.2026): регион — вероятность, редкая ошибка допустима, данные умеют
 * переезжать между базами. Чистые функции: ни сети, ни времени, ни базы.
 *
 * Модель — сумма вкладов в логарифмической шкале шансов («РФ» против «не РФ»). Все веса здесь,
 * в одном месте. Изменение любого веса или порога обязано менять REGION_RULE_VERSION.
 */
export const REGION_RULE_VERSION = 'r1';

export type UserRegion = 'ru' | 'eu';

export interface RegionSignals {
  /** Основной язык из Accept-Language, например «ru» или «en». */
  readonly language?: string | null;
  /** Тег с регионом из Accept-Language, например «ru-RU» или «de-DE». */
  readonly locale?: string | null;
  /** Страна по IP из локальной базы; нет базы — признака нет. */
  readonly ipCountry?: string | null;
  /** Домен почты регистрации, в нижнем регистре. */
  readonly emailDomain?: string | null;
  /** Страна города из профиля резюме (ISO 3166-1 alpha-2). */
  readonly profileCountry?: string | null;
  /** Валюты выбранных пользователем вакансий: валюта → число вакансий. */
  readonly vacancyCurrencies?: Readonly<Record<string, number>>;
}

/**
 * Веса. Обоснование:
 * - PRIOR: без признаков регион ru (требование владельца и ст. 18 152-ФЗ: сомнение = РФ).
 * - Слабые признаки (язык, локаль, IP, домен) по модулю ≤ 1.5 каждый: поездка, VPN, английский
 *   интерфейс и gmail бывают у кого угодно. Их сумма не может увести в eu (проверено тестом).
 * - IP РФ — самый сильный из слабых в пользу ru: российский адрес редко у того, кто не в РФ.
 * - Сильные признаки (город профиля, валюта выбранных вакансий) выбраны самим пользователем
 *   осознанно и весят по 2–3: только они вместе со слабыми дают eu.
 */
export const REGION_WEIGHTS = {
  prior: 1.5,
  languageRu: 1.0,
  languageOther: -0.4,
  localeRu: 0.5,
  localeOther: -0.5,
  ipRu: 1.5,
  ipOther: -1.2,
  emailRuDomain: 1.0,
  emailEuDomain: -0.8,
  profileRu: 3.0,
  profileOther: -3.0,
  currencyRu: 2.0,
  currencyOther: -2.0,
} as const;

/** Порог для первого определения: eu, только если вероятность РФ ниже 15 %. */
export const EU_BELOW_PERCENT = 15;
/** Спорные: вероятность РФ строго между этими числами. */
export const CONTESTED_FROM_PERCENT = 10;
export const CONTESTED_TO_PERCENT = 50;

/** Смена ru→eu: вероятность РФ не выше 10 %, сильный признак, три разных дня за семь суток. */
const TO_EU = { atMostPercent: 10, confirmations: 3, spanDays: 7 } as const;
/** Смена eu→ru быстрее: сомнение = РФ. Вероятность не ниже 50 %, два дня за трое суток. */
const TO_RU = { atLeastPercent: 50, confirmations: 2, spanDays: 3 } as const;

const DAY_MS = 86_400_000;
const WEAK_PREFIXES = ['language:', 'locale:', 'ip:', 'email:'];
const CIS_AND_OTHER_RU_LOCALES = new Set(['ru']);
const RU_MAIL_DOMAINS = new Set([
  'mail.ru', 'bk.ru', 'list.ru', 'inbox.ru', 'internet.ru', 'yandex.ru', 'yandex.com', 'ya.ru',
  'rambler.ru', 'lenta.ru', 'autorambler.ru', 'myrambler.ru', 'ro.ru', 'yandex.by', 'yandex.kz', 'yandex.ua',
]);
const RU_TLDS = new Set(['ru', 'su', 'xn--p1ai']);
const EU_TLDS = new Set([
  'de', 'fr', 'it', 'es', 'nl', 'pl', 'cz', 'at', 'be', 'pt', 'se', 'dk', 'fi', 'ie', 'gr', 'hu', 'ro',
  'bg', 'hr', 'sk', 'si', 'lt', 'lv', 'ee', 'lu', 'mt', 'cy', 'ch', 'no', 'uk',
]);
const EU_MAIL_DOMAINS = new Set(['web.de', 'gmx.de', 'gmx.net', 'gmx.at', 't-online.de', 'orange.fr', 'libero.it']);

export interface RegionScore {
  readonly region: UserRegion;
  /** Вероятность РФ, целое 0–100. */
  readonly probabilityRu: number;
  /** Какие признаки сработали: только ключи, без значений. */
  readonly fired: readonly string[];
  readonly contested: boolean;
  /**
   * Первое определение (решение оркестратора 15.12): данных об учётке ещё почти нет, ошибка дёшева,
   * поэтому eu допустим без сильного признака, если есть IP и ещё минимум два слабых признака,
   * все против РФ и ни одного за. Правило смены уже назначенного региона это не меняет.
   */
  readonly weakConsensusEu: boolean;
  readonly ruleVersion: string;
}

interface Contribution {
  readonly key: string;
  readonly weight: number;
}

function languageContribution(language?: string | null): Contribution | null {
  const code = language?.trim().toLowerCase().split('-')[0];
  if (!code) return null;
  return CIS_AND_OTHER_RU_LOCALES.has(code)
    ? { key: 'language:ru', weight: REGION_WEIGHTS.languageRu }
    : { key: 'language:non-ru', weight: REGION_WEIGHTS.languageOther };
}

function localeContribution(locale?: string | null): Contribution | null {
  const region = locale?.trim().split(/[-_]/u)[1]?.toUpperCase();
  if (!region) return null;
  return region === 'RU'
    ? { key: 'locale:ru', weight: REGION_WEIGHTS.localeRu }
    : { key: 'locale:non-ru', weight: REGION_WEIGHTS.localeOther };
}

function ipContribution(country?: string | null): Contribution | null {
  const code = country?.trim().toUpperCase();
  if (!code || !/^[A-Z]{2}$/u.test(code)) return null;
  return code === 'RU'
    ? { key: 'ip:ru', weight: REGION_WEIGHTS.ipRu }
    : { key: 'ip:non-ru', weight: REGION_WEIGHTS.ipOther };
}

function emailContribution(domain?: string | null): Contribution | null {
  const host = domain?.trim().toLowerCase();
  if (!host) return null;
  const tld = host.split('.').at(-1) ?? '';
  if (RU_MAIL_DOMAINS.has(host) || RU_TLDS.has(tld)) {
    return { key: 'email:ru-domain', weight: REGION_WEIGHTS.emailRuDomain };
  }
  if (EU_MAIL_DOMAINS.has(host) || EU_TLDS.has(tld)) {
    return { key: 'email:non-ru-domain', weight: REGION_WEIGHTS.emailEuDomain };
  }
  return null;
}

function profileContribution(country?: string | null): Contribution | null {
  const code = country?.trim().toUpperCase();
  if (!code || !/^[A-Z]{2}$/u.test(code)) return null;
  return code === 'RU'
    ? { key: 'profile:ru', weight: REGION_WEIGHTS.profileRu }
    : { key: 'profile:non-ru', weight: REGION_WEIGHTS.profileOther };
}

function currencyContribution(currencies?: Readonly<Record<string, number>>): Contribution | null {
  if (!currencies) return null;
  let ru = 0;
  let other = 0;
  for (const [currency, count] of Object.entries(currencies)) {
    if (!Number.isFinite(count) || count <= 0) continue;
    if (currency.toUpperCase() === 'RUB') ru += count;
    else other += count;
  }
  const total = ru + other;
  if (total < 2) return null;
  if (ru / total >= 0.7) return { key: 'currency:ru', weight: REGION_WEIGHTS.currencyRu };
  if (other / total >= 0.7) return { key: 'currency:non-ru', weight: REGION_WEIGHTS.currencyOther };
  return null;
}

/** Признаки → вероятность РФ и регион. Нехватка признаков даёт ru. */
export function scoreUserRegion(signals: RegionSignals): RegionScore {
  const contributions = [
    languageContribution(signals.language),
    localeContribution(signals.locale),
    ipContribution(signals.ipCountry),
    emailContribution(signals.emailDomain),
    profileContribution(signals.profileCountry),
    currencyContribution(signals.vacancyCurrencies),
  ].filter((item): item is Contribution => item !== null);
  const logit = REGION_WEIGHTS.prior + contributions.reduce((sum, item) => sum + item.weight, 0);
  const probabilityRu = Math.round(100 / (1 + Math.exp(-logit)));
  const weak = contributions.filter((item) => WEAK_PREFIXES.some((prefix) => item.key.startsWith(prefix)));
  const weakConsensusEu =
    weak.some((item) => item.key === 'ip:non-ru') &&
    weak.length >= 3 &&
    weak.every((item) => item.weight < 0);
  return {
    region: probabilityRu < EU_BELOW_PERCENT ? 'eu' : 'ru',
    weakConsensusEu,
    probabilityRu,
    fired: contributions.map((item) => item.key),
    contested: probabilityRu > CONTESTED_FROM_PERCENT && probabilityRu < CONTESTED_TO_PERCENT,
    ruleVersion: REGION_RULE_VERSION,
  };
}

/** Состояние региона пользователя вместе с ожиданием подтверждения смены. */
export interface RegionState {
  readonly region: UserRegion;
  readonly since: string;
  readonly pendingRegion: UserRegion | null;
  readonly pendingSince: string | null;
  readonly pendingCount: number;
  /** День (UTC, гггг-мм-дд) последнего учтённого подтверждения. */
  readonly pendingLastDay: string | null;
}

const STRONG_NON_RU = ['profile:non-ru', 'currency:non-ru'];

function target(state: RegionState, score: RegionScore): UserRegion | null {
  if (state.region === 'ru') {
    const strong = score.fired.some((key) => STRONG_NON_RU.includes(key));
    return strong && score.probabilityRu <= TO_EU.atMostPercent ? 'eu' : null;
  }
  return score.probabilityRu >= TO_RU.atLeastPercent ? 'ru' : null;
}

/**
 * Регион меняется только при устойчивом перевесе: несколько подтверждений в разные дни за
 * ограниченный срок; один противоположный расчёт сбрасывает ожидание. Первое определение — сразу.
 */
export function decideRegionChange(state: RegionState | null, score: RegionScore, now: string): RegionState {
  if (!state) {
    const first: UserRegion = score.region === 'eu' || score.weakConsensusEu ? 'eu' : 'ru';
    return { region: first, since: now, pendingRegion: null, pendingSince: null, pendingCount: 0, pendingLastDay: null };
  }
  const wanted = target(state, score);
  if (!wanted) return { ...state, pendingRegion: null, pendingSince: null, pendingCount: 0, pendingLastDay: null };
  const day = now.slice(0, 10);
  const continuing = state.pendingRegion === wanted;
  const sameDay = continuing && state.pendingLastDay === day;
  const pendingSince = continuing && state.pendingSince ? state.pendingSince : now;
  const pendingCount = continuing ? state.pendingCount + (sameDay ? 0 : 1) : 1;
  const rule = wanted === 'eu' ? TO_EU : TO_RU;
  const spanned = Date.parse(now) - Date.parse(pendingSince) >= rule.spanDays * DAY_MS;
  if (pendingCount >= rule.confirmations && spanned) {
    return { region: wanted, since: now, pendingRegion: null, pendingSince: null, pendingCount: 0, pendingLastDay: null };
  }
  return { ...state, pendingRegion: wanted, pendingSince, pendingCount, pendingLastDay: day };
}
