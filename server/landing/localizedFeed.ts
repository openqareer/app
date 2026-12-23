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
  hasLiveCount,
  LANDING_FEED_ROWS,
  LANDING_FEED_SHOWN,
  LOCALIZED_FEED_SLOT,
  type LandingIntlRow,
  type LandingStats,
} from '../../shared/landingStats';
import { authHrefFor } from '../../shared/authLanguagePath';
import {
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

function escapeHtml(value: string): string {
  return value
    .replace(/&/gu, '&amp;')
    .replace(/</gu, '&lt;')
    .replace(/>/gu, '&gt;')
    .replace(/"/gu, '&quot;');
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

function rowHtml(row: LandingIntlRow, code: TranslatedLanguageCode, visitor: FeedVisitor): string {
  const text = LOCALIZED_FEED_TEXT[code];
  const salary = salaryText(row.salary, code, visitor);
  const meta = [row.remote ? text.remote : text.office, areaName(row.area, code), row.company]
    .filter(Boolean)
    .join(' · ');
  const period = salary.period ? `<small>${escapeHtml(salary.period)}</small>` : '';
  return (
    `<li><a class="v" href="${escapeHtml(row.href)}"><span class="t">${escapeHtml(row.title)}</span>` +
    `<span class="m">${escapeHtml(meta)}</span></a>` +
    `<span class="s">${escapeHtml(salary.amount)}${period}</span></li>`
  );
}

function headHtml(stats: LandingStats, code: TranslatedLanguageCode): string {
  const text = LOCALIZED_FEED_TEXT[code];
  const reach = hasLiveCount(stats) ? stats.reach : undefined;
  const count = (value: number) => value.toLocaleString(siteLanguage(code).htmlLang);
  const fresh = reach
    ? `<strong>${count(reach.newToday)}</strong> ${escapeHtml(text.fresh)}`
    : escapeHtml(text.label);
  const sources = reach
    ? `<span class="n"><strong>${count(reach.sources)}</strong> ${escapeHtml(text.sources)}</span>`
    : '';
  return `<div class="card-h k"><b><i aria-hidden="true"></i><span>${fresh}</span></b>${sources}</div>`;
}

/** Ставит карточку ленты на место в переведённой главной; без чтения каталога места не остаётся. */
export function fillLocalizedFeed(
  html: string,
  code: TranslatedLanguageCode,
  stats: LandingStats,
  visitor: FeedVisitor,
): string {
  const rows = inCurrency(stats.feedIntl ?? [], visitor, 1).slice(0, LANDING_FEED_SHOWN);
  if (rows.length === 0) return html.replace(LOCALIZED_FEED_SLOT, '');
  const text = LOCALIZED_FEED_TEXT[code];
  const card =
    `<div class="feed"><div class="card raised">${headHtml(stats, code)}` +
    `<ul class="rows k wide" aria-label="${escapeHtml(text.label)}">` +
    `${rows.map((row) => rowHtml(row, code, visitor)).join('')}</ul>` +
    `<div class="card-f"><a class="link" href="${authHrefFor('/signup', code)}">${escapeHtml(text.alerts)}</a>` +
    `<a class="link" href="/vacancies">${escapeHtml(text.all)}</a></div></div></div>`;
  return html.replace(LOCALIZED_FEED_SLOT, () => card);
}
