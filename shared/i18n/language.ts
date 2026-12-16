/** B845: языки интерфейса. Новый язык — строка здесь и словарь в `catalogs/`. */
export const INTERFACE_LANGUAGES = ['ru', 'en'] as const;
export type InterfaceLanguage = (typeof INTERFACE_LANGUAGES)[number];

/** Русский текст стоит в коде и служит ключом словаря, поэтому он же и запасной язык. */
export const SOURCE_LANGUAGE: InterfaceLanguage = 'ru';

/** Язык назван на нём самом: человек находит свой, не зная текущего. */
export const INTERFACE_LANGUAGE_NAMES: Readonly<Record<InterfaceLanguage, string>> = {
  ru: 'Русский',
  en: 'English',
};

/** Выбор гостя; ставят страницы сайта на своём языке (B874). */
export const LANGUAGE_COOKIE = 'oq_lang';

const RUSSIAN_SPEAKING_COUNTRIES: ReadonlySet<string> = new Set(['RU', 'BY']);

export function isInterfaceLanguage(value: unknown): value is InterfaceLanguage {
  return INTERFACE_LANGUAGES.some((language) => language === value);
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

/** Первый поддерживаемый язык из `Accept-Language` по убыванию веса; нет такого — `null`. */
export function acceptedInterfaceLanguage(
  header: string | null | undefined,
): InterfaceLanguage | null {
  for (const { tag } of languageRanges(header ?? '')) {
    const language = tag.split('-')[0];
    if (isInterfaceLanguage(language)) return language;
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

/** Выбор человека → язык браузера → страна → русский. Страна никогда не перебивает язык. */
export function chooseInterfaceLanguage(evidence: LanguageEvidence): InterfaceLanguage {
  if (isInterfaceLanguage(evidence.chosen)) return evidence.chosen;
  const accepted = acceptedInterfaceLanguage(evidence.acceptLanguage);
  if (accepted) return accepted;
  if (!evidence.country) return SOURCE_LANGUAGE;
  return RUSSIAN_SPEAKING_COUNTRIES.has(evidence.country.toUpperCase()) ? 'ru' : 'en';
}
