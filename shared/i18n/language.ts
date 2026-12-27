/** B845: языки сайта и кабинета, теги BCP 47. Готовность у каждого своя: сайт ведёт свой список. */
export const INTERFACE_LANGUAGES = ['ru', 'en', 'de', 'es', 'pt-BR', 'fr'] as const;
export type InterfaceLanguage = (typeof INTERFACE_LANGUAGES)[number];

/**
 * Языки, на которых готов кабинет. Новый — строка здесь и в `lingui.config.mjs`, словарь
 * в `catalogs/`; остальные места (`features/i18n/dictionaries.ts`, `server/i18n/requestLanguage.ts`,
 * первый кадр кабинета) назовёт проверка типов.
 */
export const CABINET_LANGUAGES = ['ru', 'en', 'de', 'es', 'pt-BR', 'fr'] as const satisfies readonly InterfaceLanguage[];
export type CabinetLanguage = (typeof CABINET_LANGUAGES)[number];
export type TranslatedLanguage = Exclude<CabinetLanguage, typeof SOURCE_LANGUAGE>;

/**
 * Кабинет, выпущенный для всех. Сайт открывается по языкам раньше кабинета (B874): новый
 * аккаунт с ещё не выпущенным языком получает английский.
 */
export const RELEASED_CABINET_LANGUAGES: readonly CabinetLanguage[] = ['ru', 'en'];

/** Закрытый языку аккаунта заменяется английским; сохранённый выбор не меняется. */
export function releasedCabinetLanguage(
  language: CabinetLanguage,
  open: readonly CabinetLanguage[] = RELEASED_CABINET_LANGUAGES,
): CabinetLanguage {
  return open.includes(language) ? language : 'en';
}

/** Русский текст стоит в коде и служит ключом словаря, поэтому он же и запасной язык. */
export const SOURCE_LANGUAGE = 'ru';

/** Язык назван на нём самом: человек находит свой, не зная текущего. */
export const INTERFACE_LANGUAGE_NAMES: Readonly<Record<InterfaceLanguage, string>> = {
  ru: 'Русский',
  en: 'English',
  de: 'Deutsch',
  es: 'Español',
  'pt-BR': 'Português (Brasil)',
  fr: 'Français',
};

/** Выбор гостя; ставят страницы сайта на своём языке (B874). */
export const LANGUAGE_COOKIE = 'oq_lang';

const RUSSIAN_SPEAKING_COUNTRIES: ReadonlySet<string> = new Set(['RU', 'BY']);

export function isInterfaceLanguage(value: unknown): value is InterfaceLanguage {
  return INTERFACE_LANGUAGES.some((language) => language === value);
}

export function isCabinetLanguage(value: unknown): value is CabinetLanguage {
  return CABINET_LANGUAGES.some((language) => language === value);
}

const baseOf = (tag: string): string => tag.toLowerCase().split('-')[0]!;

/** Сначала тот же тег целиком, затем тот же язык другой страны: `pt` и `pt-PT` → `pt-BR`. */
function matchingLanguage<T extends InterfaceLanguage>(
  tag: string,
  available: readonly T[],
): T | undefined {
  return (
    available.find((language) => language.toLowerCase() === tag.toLowerCase()) ??
    available.find((language) => baseOf(language) === baseOf(tag))
  );
}

interface LanguageRange {
  readonly tag: string;
  readonly quality: number;
}

function languageRanges(header: string): LanguageRange[] {
  return header
    .split(',')
    .map((part) => {
      const [tag = '', ...params] = part.trim().toLowerCase().split(';');
      const quality = params.map((param) => /^\s*q=([\d.]+)\s*$/u.exec(param)?.[1]).find(Boolean);
      return { tag: tag.trim(), quality: quality === undefined ? 1 : Number(quality) };
    })
    .filter((range) => range.tag !== '' && range.quality > 0)
    .sort((a, b) => b.quality - a.quality);
}

/** Первый из готовых языков в `Accept-Language` по убыванию веса; нет такого — `null`. */
export function acceptedInterfaceLanguage<T extends InterfaceLanguage>(
  header: string | null | undefined,
  available: readonly T[],
): T | null {
  for (const { tag } of languageRanges(header ?? '')) {
    const language = matchingLanguage(tag, available);
    if (language) return language;
  }
  return null;
}

export interface LanguageEvidence {
  /** Явный выбор человека. */
  readonly chosen?: unknown;
  readonly acceptLanguage?: string | null;
  /** Код страны; решает только тогда, когда язык неизвестен или не поддерживается. */
  readonly country?: string | null;
}

/**
 * Выбор человека → язык браузера → страна → русский. Страна никогда не перебивает язык.
 * `available` — языки, готовые там, где спрашивают: у сайта и кабинета они разные.
 */
export function chooseInterfaceLanguage<T extends InterfaceLanguage>(
  evidence: LanguageEvidence,
  available: readonly (T | 'ru' | 'en')[],
): T | 'ru' | 'en' {
  const chosen = available.find((language) => language === evidence.chosen);
  if (chosen) return chosen;
  const accepted = acceptedInterfaceLanguage(evidence.acceptLanguage, available);
  if (accepted) return accepted;
  if (!evidence.country) return SOURCE_LANGUAGE;
  return RUSSIAN_SPEAKING_COUNTRIES.has(evidence.country.toUpperCase()) ? 'ru' : 'en';
}
