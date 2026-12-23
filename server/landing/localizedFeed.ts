/**
 * B926: лента главной для посетителя: суммы в валюте его страны, а на переведённых главных —
 * та же карточка, что на русской, собранная на языке страницы.
 */
import type { FastifyRequest } from 'fastify';
import type { AppMoneyCurrency } from '../../shared/b640AppPreferences';
import type { CurrencyRates } from '../../shared/currencyRates';
import type { TranslatedLanguageCode } from '../../shared/guides/localized';
import {
  convertSalary,
  convertSalaryLabel,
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
import {
  localizedPath,
  siteLanguage,
  SOURCE_SITE_LANGUAGE,
  type SiteLanguageCode,
} from '../../shared/siteLanguages';
import { currentIpCountryResolver } from '../auth/userRegion/ipCountrySchedule';
import { isRobot } from '../billing/pageCurrency';
import { currencyForCountry } from '../candidate/countryMoneyCurrency';
import { getCurrencyRates } from '../currency/cbrRates';
import { LOCALIZED_FEED_TEXT } from './localizedFeedText';

export interface FeedVisitor {
  readonly currency: AppMoneyCurrency;
  readonly rates: CurrencyRates | undefined;
}

/**
 * Валюта по стране IP, тем же правилом, что в кабинете (B880). Робот и неизвестная страна видят
 * рубли на русской странице и доллары на остальных.
 */
export function feedVisitor(request: FastifyRequest, language: SiteLanguageCode): FeedVisitor {
  const country = isRobot(request.headers['user-agent'])
    ? null
    : currentIpCountryResolver()?.(request.ip);
  const fallback = language === SOURCE_SITE_LANGUAGE ? 'RUB' : 'USD';
  return { currency: currencyForCountry(country) ?? fallback, rates: getCurrencyRates() };
}

/**
 * Только суммы в валюте посетителя или пересчитанные в неё. Когда таких меньше `enough` (курсов
 * нет), остаются все с названной валютой: пустой лента не бывает.
 */
function inCurrency<Row extends { readonly salary: string }>(
  rows: readonly Row[],
  visitor: FeedVisitor,
  enough: number,
): readonly Row[] {
  const kept = rows.filter((row) => isShownIn(row.salary, visitor.currency, visitor.rates));
  return kept.length >= enough ? kept : rows.filter((row) => namesCurrency(row.salary));
}

/** Русская главная: суммы в валюте посетителя, строки с другими суммами пропущены. */
export function localizeFeed(stats: LandingStats, visitor: FeedVisitor): LandingStats {
  const { feedIntl: _other, ...own } = stats;
  if (!own.feed) return own;
  return {
    ...own,
    feed: inCurrency(own.feed, visitor, LANDING_FEED_SHOWN)
      .slice(0, LANDING_FEED_ROWS)
      .map((row) => ({
        ...row,
        salary: convertSalaryLabel(row.salary, visitor.currency, visitor.rates),
      })),
  };
}

/** «$100K – $120K», «100.000–120.000 $»: вилку одной строкой пишет сам Intl. */
function money(values: readonly number[], currency: string, locale: string): string {
  const compact = Math.max(...values) >= 10_000;
  // `formatRange` есть в Node, но не в подключённой библиотеке типов.
  const format = new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    currencyDisplay: currency === 'RUB' ? 'narrowSymbol' : 'symbol',
    notation: compact ? 'compact' : 'standard',
    minimumFractionDigits: 0,
    maximumFractionDigits: compact || Math.min(...values) < 100 ? 1 : 0,
  }) as Intl.NumberFormat & { formatRange(start: number, end: number): string };
  const [low = 0, high] = values;
  return high === undefined || high === low ? format.format(low) : format.formatRange(low, high);
}

/** Сумма и период на языке страницы; непрочитанная подпись остаётся без периода. */
function salaryText(
  label: string,
  code: TranslatedLanguageCode,
  visitor: FeedVisitor,
): { readonly amount: string; readonly period: string } {
  const text = LOCALIZED_FEED_TEXT[code];
  const salary = convertSalary(label, visitor.currency, visitor.rates);
  if (!salary) return { amount: '', period: '' };
  const locale = siteLanguage(code).htmlLang;
  const amount = money(salary.values, salary.currency, locale);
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

function feedRow(row: LandingIntlRow, code: TranslatedLanguageCode, visitor: FeedVisitor) {
  const text = LOCALIZED_FEED_TEXT[code];
  const short = salaryText(row.salary, code, visitor);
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
  visitor: FeedVisitor,
): LandingStats {
  const { feedIntl, ...own } = stats;
  const rows = inCurrency(feedIntl ?? [], visitor, 1).slice(0, LANDING_FEED_ROWS);
  return {
    ...own,
    vacancies: [],
    feed: rows.map((row) => feedRow(row, code, visitor)),
    localized: true,
  };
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
  visitor: FeedVisitor,
): string {
  const own = localizedStats(stats, code, visitor);
  const language = siteLanguage(code).htmlLang as TranslatedLanguage;
  return inLanguage(language, () =>
    applyLandingStats(dropEmptyRows(html, own.feed?.length ?? 0), own),
  );
}
