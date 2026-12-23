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
  hasLiveCount,
  LANDING_FEED_ROWS,
  LANDING_FEED_SHOWN,
  LOCALIZED_FEED_SLOT,
  type LandingIntlRow,
  type LandingStats,
} from '../../shared/landingStats';
import { authHrefFor } from '../../shared/authLanguagePath';
import { siteLanguage, type SiteLanguageCode } from '../../shared/siteLanguages';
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

function escapeHtml(value: string): string {
  return value
    .replace(/&/gu, '&amp;')
    .replace(/</gu, '&lt;')
    .replace(/>/gu, '&gt;')
    .replace(/"/gu, '&quot;');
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

function rowHtml(row: LandingIntlRow, code: TranslatedLanguageCode, money: FeedMoney): string {
  const text = LOCALIZED_FEED_TEXT[code];
  const salary = salaryText(row.salary, code, money);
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
  money: FeedMoney,
): string {
  const rows = inCurrency(stats.feedIntl ?? [], money, 1).slice(0, LANDING_FEED_SHOWN);
  if (rows.length === 0) return html.replace(LOCALIZED_FEED_SLOT, '');
  const text = LOCALIZED_FEED_TEXT[code];
  const card =
    `<div class="feed"><div class="card raised">${headHtml(stats, code)}` +
    `<ul class="rows k wide" aria-label="${escapeHtml(text.label)}">` +
    `${rows.map((row) => rowHtml(row, code, money)).join('')}</ul>` +
    `<div class="card-f"><a class="link" href="${authHrefFor('/signup', code)}">${escapeHtml(text.alerts)}</a>` +
    `<a class="link" href="/vacancies">${escapeHtml(text.all)}</a></div></div></div>`;
  return html.replace(LOCALIZED_FEED_SLOT, () => card);
}
