/**
 * B926: лента главной: суммы в валюте языка страницы, а на переведённых главных та же карточка,
 * что на русской, собранная на языке страницы.
 */
import type { CurrencyRates } from '../../shared/currencyRates';
import type { TranslatedLanguageCode } from '../../shared/guides/localized';
import {
  convertSalary,
  convertSalaryLabel,
  FEED_CURRENCY,
  type FeedCurrency,
  isShownIn,
  namesCurrency,
} from '../../shared/landingFeedMoney';
import {
  applyLandingStats,
  LANDING_FEED_ROWS,
  LANDING_FEED_SHOWN,
  LANDING_TOKENS,
  type LandingIntlRow,
  type LandingStats,
} from '../../shared/landingStats';
import type { TranslatedLanguage } from '../../shared/i18n/language';
import { inLanguage } from '../i18n/requestLanguage';
import { authHrefFor } from '../../shared/authLanguagePath';
import { localizedPath, siteLanguage, type SiteLanguageCode } from '../../shared/siteLanguages';
import { getCurrencyRates } from '../currency/cbrRates';
import { LOCALIZED_FEED_TEXT } from './localizedFeedText';

export interface FeedMoney {
  readonly currency: FeedCurrency;
  readonly rates: CurrencyRates | undefined;
}

/** Валюта по языку страницы: запрос посетителя сюда не передаётся. */
export function feedMoney(language: SiteLanguageCode): FeedMoney {
  return { currency: FEED_CURRENCY[language], rates: getCurrencyRates() };
}

/**
 * Только суммы в валюте ленты или пересчитанные в неё. Когда таких меньше `enough` (курсов
 * нет), остаются все с названной валютой: пустой лента не бывает.
 */
function inCurrency<Row extends { readonly salary: string }>(
  rows: readonly Row[],
  money: FeedMoney,
  enough: number,
): readonly Row[] {
  const kept = rows.filter((row) => isShownIn(row.salary, money.currency, money.rates));
  return kept.length >= enough ? kept : rows.filter((row) => namesCurrency(row.salary));
}

/** Русская главная: суммы в рублях, строки с другими суммами пропущены. */
export function localizeFeed(stats: LandingStats, money: FeedMoney): LandingStats {
  const { feedIntl: _other, ...own } = stats;
  if (!own.feed) return own;
  return {
    ...own,
    feed: inCurrency(own.feed, money, LANDING_FEED_SHOWN)
      .slice(0, LANDING_FEED_ROWS)
      .map((row) => ({
        ...row,
        salary: convertSalaryLabel(row.salary, money.currency, money.rates),
      })),
  };
}

/** Тысячи сокращаются («K», «mil») только на этих языках; в евро сумма пишется полностью. */
const COMPACT_LANGUAGES: ReadonlySet<string> = new Set(['en', 'pt-BR']);
const DIGIT_PARTS: ReadonlySet<string> = new Set(['integer', 'group', 'decimal', 'fraction']);

/** Общие знак валюты и единица пишутся один раз: «$109–126K», «R$ 109–126 mil». */
function joinRange(
  low: readonly Intl.NumberFormatPart[],
  high: readonly Intl.NumberFormatPart[],
): string {
  const text = (parts: readonly Intl.NumberFormatPart[]) =>
    parts.map((part) => part.value).join('');
  const start = (parts: readonly Intl.NumberFormatPart[]) =>
    parts.findIndex((part) => DIGIT_PARTS.has(part.type));
  const end = (parts: readonly Intl.NumberFormatPart[]) =>
    parts.length - start([...parts].reverse());
  const samePrefix = text(low.slice(0, start(low))) === text(high.slice(0, start(high)));
  const sameSuffix = text(low.slice(end(low))) === text(high.slice(end(high)));
  const from = sameSuffix ? low.slice(0, end(low)) : low;
  const to = samePrefix ? high.slice(start(high)) : high;
  return `${text(from)}–${text(to)}`;
}

/** «$100–120K», «80.000–96.000 €», «R$ 500–600 mil». */
function amountText(values: readonly number[], currency: string, locale: string): string {
  const compact = COMPACT_LANGUAGES.has(locale) && Math.max(...values) >= 10_000;
  const format = new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    currencyDisplay: currency === 'RUB' ? 'narrowSymbol' : 'symbol',
    notation: compact ? 'compact' : 'standard',
    minimumFractionDigits: 0,
    maximumFractionDigits: compact || Math.min(...values) < 100 ? 1 : 0,
  });
  const [low = 0, high] = values;
  if (high === undefined || high === low) return format.format(low);
  return joinRange(format.formatToParts(low), format.formatToParts(high));
}

/** Сумма и период на языке страницы; непрочитанная подпись остаётся без периода. */
function salaryText(
  label: string,
  code: TranslatedLanguageCode,
  money: FeedMoney,
): { readonly amount: string; readonly period: string } {
  const text = LOCALIZED_FEED_TEXT[code];
  const salary = convertSalary(label, money.currency, money.rates);
  if (!salary) return { amount: '', period: '' };
  const locale = siteLanguage(code).htmlLang;
  const amount = amountText(salary.values, salary.currency, locale);
  const bound = salary.bound === 'от ' ? text.from : salary.bound === 'до ' ? text.upTo : '';
  const period =
    salary.period === 'в час'
      ? text.hour
      : salary.period === 'в месяц'
        ? text.month
        : salary.period === 'в год'
          ? text.year
          : '';
  return { amount: [salary.converted ? '≈' : '', bound, amount].filter(Boolean).join(' '), period };
}

function areaName(area: string, code: TranslatedLanguageCode): string {
  const named = LOCALIZED_FEED_TEXT[code].areas[area];
  if (named) return named;
  if (!/^[A-Z]{2}$/u.test(area)) return area;
  return new Intl.DisplayNames(siteLanguage(code).htmlLang, { type: 'region' }).of(area) ?? '';
}

/** Карточка вакансии на языке страницы; пока каталога на нём нет, строка ведёт в регистрацию. */
function rowHref(href: string, code: TranslatedLanguageCode): string {
  return siteLanguage(code).translatedPaths.includes('/vacancies')
    ? localizedPath(href, code)
    : authHrefFor('/signup?from=home', code);
}

function feedRow(row: LandingIntlRow, code: TranslatedLanguageCode, money: FeedMoney) {
  const text = LOCALIZED_FEED_TEXT[code];
  const short = salaryText(row.salary, code, money);
  const meta = [row.remote ? text.remote : text.office, areaName(row.area, code), row.company]
    .filter(Boolean)
    .join(' · ');
  return {
    title: row.title,
    salary: [short.amount, short.period].filter(Boolean).join(' '),
    meta,
    href: rowHref(row.href, code),
    short,
  };
}

/** Числа и лента переведённой главной: те же поля, что у русской, строки на языке страницы. */
function localizedStats(
  stats: LandingStats,
  code: TranslatedLanguageCode,
  money: FeedMoney,
): LandingStats {
  const { feedIntl, ...own } = stats;
  const rows = inCurrency(feedIntl ?? [], money, 1).slice(0, LANDING_FEED_ROWS);
  return {
    ...own,
    vacancies: [],
    feed: rows.map((row) => feedRow(row, code, money)),
    localized: true,
  };
}

/** Карточка ленты целиком: блок `<div class="feed">` со всем вложенным. */
function dropFeed(html: string): string {
  const start = html.indexOf('<div class="feed">');
  if (start < 0) return html;
  let depth = 0;
  for (const tag of html.slice(start).matchAll(/<div\b|<\/div>/gu)) {
    depth += tag[0] === '</div>' ? -1 : 1;
    if (depth === 0) return html.slice(0, start) + html.slice(start + tag.index + tag[0].length);
  }
  return html;
}

/** В готовой разметке пять строк; тех, что не из чего заполнить, не остаётся. */
function dropEmptyRows(html: string, rows: number): string {
  let out = html;
  for (let index = rows; index < LANDING_FEED_SHOWN; index += 1) {
    const href = LANDING_TOKENS.feed(index, 'href');
    out = out.replace(new RegExp(`<li[^>]*><a class="v" href="${href}">.*?</li>`, 'u'), '');
  }
  return out;
}

/** B874: та же подстановка, что на русской, на языке страницы. */
export function applyLocalizedLandingStats(
  html: string,
  code: TranslatedLanguageCode,
  stats: LandingStats,
  money: FeedMoney,
): string {
  const own = localizedStats(stats, code, money);
  const language = siteLanguage(code).htmlLang as TranslatedLanguage;
  return inLanguage(language, () =>
    applyLandingStats(
      own.feed?.length ? dropEmptyRows(html, own.feed.length) : dropFeed(html),
      own,
    ),
  );
}
