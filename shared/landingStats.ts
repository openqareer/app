/**
 * B535: live numbers and featured vacancies on the landing.
 *
 * The landing is prerendered at build time with tokens; the server replaces
 * them with a cached snapshot of the pool on every request, so the served HTML
 * (what crawlers and the first paint see) always carries current numbers and a
 * date (DESIGN.md: no number without source and date). The same snapshot is
 * embedded as JSON for the client, so hydration renders identical text.
 *
 * Featured rows only ever include vacancies with a stated salary. The feed
 * names the employer (B648: the owner lifted the 20.10 «no company» rule on
 * 12.11); the older `vacancies` rows still carry none.
 */
import { interfaceLocale, t } from './i18n/t';
import { formatVacancyCount } from './vacancyCount';

export interface LandingVacancy {
  readonly title: string;
  readonly salary: string;
  readonly country: string;
}

/** A row of the live feed: a card of the open catalog (B569). */
export interface LandingFeedRow {
  readonly title: string;
  readonly salary: string;
  /** «Удалённо · США · GitLab», «Офис · Москва · Сбер» (B648). */
  readonly meta: string;
  /** Path of the public card, `/vacancies/job/<slug>`. */
  readonly href: string;
  /** B874: сумма и период, уже записанные сервером на языке страницы. */
  readonly short?: ShortSalary;
}

/**
 * B926: строка ленты переведённой главной. Подпись к названию собирается на языке страницы,
 * поэтому место и работодатель хранятся по отдельности.
 */
export interface LandingIntlRow {
  readonly title: string;
  /** Зарплата работодателя, как в каталоге; пересчитывается при отдаче страницы. */
  readonly salary: string;
  readonly company: string;
  readonly remote: boolean;
  /** Код страны, `europe` | `emea` | `latam` | `apac` | `anywhere`, город или пусто. */
  readonly area: string;
  readonly href: string;
}

/** B648: the reach the feed's head shows instead of the aggregators. */
export interface LandingReach {
  /** Distinct employers of the active catalog. */
  readonly companies: number;
  /** Feeds we collect vacancies by company from, with an open vacancy (B890). */
  readonly sources: number;
  /** Catalog cards published in the last 24 hours (B927). */
  readonly newToday: number;
}

export interface LandingStats {
  readonly activeCount: number;
  readonly sourceCount: number;
  readonly remoteCount: number;
  /** ISO date (YYYY-MM-DD) of the pool reading. */
  readonly updatedAt: string;
  readonly vacancies: readonly LandingVacancy[];
  /** Newest salaried cards of the open catalog; absent until the next reading. */
  readonly feed?: readonly LandingFeedRow[];
  /** B926: лента переведённых главных; до первого чтения её нет. */
  readonly feedIntl?: readonly LandingIntlRow[];
  /** Absent until the next reading; the snapshot's reach is shown meanwhile. */
  readonly reach?: LandingReach;
  /** B874: лента на языке страницы; русских примеров в запас у неё нет. */
  readonly localized?: boolean;
}

export const LANDING_VACANCY_ROWS = 7;
/** Rows the feed paints in HTML; the ticker takes the rest from the JSON. */
export const LANDING_FEED_SHOWN = 5;
export const LANDING_FEED_ROWS = 12;
/** B926: stored rows; a visitor's currency drops some, and the next ones take their place. */
export const LANDING_FEED_POOL = 36;
export { LANDING_STATS_SCRIPT_ID } from './landingStatsScriptId';

/**
 * The example rows of the owner-approved mockup (2026-10-20). It carries no counts: B890 (20.12) —
 * a built-in number is a stale claim, and it was shown for an hour after a release. Zero means «no
 * live reading yet»; the pages then say it without a number. Served only until the first reading of
 * the live catalog is cached.
 */
export const LANDING_STATS_SNAPSHOT: LandingStats = {
  activeCount: 0,
  sourceCount: 0,
  remoteCount: 0,
  updatedAt: '2026-10-26',
  vacancies: [
    { title: 'Manager II, Developer Advocacy', salary: '$212–265 тыс. в год', country: 'США' },
    {
      title: 'Backend-разработчик PHP/Symfony',
      salary: '220–250 тыс. ₽ в месяц',
      country: 'Россия',
    },
    { title: 'Директор по логистике', salary: '350–600 тыс. ₽ в месяц', country: 'Россия' },
    { title: 'Analytics Engineer', salary: '$164–230 тыс. в год', country: 'США' },
    { title: 'Head of Retention', salary: '€5–6 тыс. в месяц', country: 'Кипр' },
    { title: 'Sr. Director, Regional Sales', salary: '$197–353 тыс. в год', country: 'США' },
    { title: 'Главный бухгалтер', salary: '120–150 тыс. ₽ в месяц', country: 'Россия' },
  ],
};

/** Russian plural for «источник». */
export function sourcesWord(value: number): string {
  const mod10 = value % 10;
  const mod100 = value % 100;
  if (mod10 === 1 && mod100 !== 11) return 'источник';
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return 'источника';
  return 'источников';
}

/** 2026-10-20 → 20.10.2026. */
export function formatPoolDate(isoDate: string): string {
  const [year, month, day] = isoDate.split('-');
  return year && month && day ? `${day}.${month}.${year}` : isoDate;
}

/** Tokens the prerenderer writes and the server replaces. */
export const LANDING_TOKENS = {
  active: '%%OQ_ACTIVE%%',
  sources: '%%OQ_SOURCES%%',
  sourcesWord: '%%OQ_SOURCES_WORD%%',
  remote: '%%OQ_REMOTE%%',
  /** The three reach chips over the feed (B648). */
  reach: (index: number) => `%%OQ_REACH_${index}%%`,
  /** B887: «вакансии» после общего числа и две подписи шапки ленты. */
  activeWord: '%%OQ_ACTIVE_WORD%%',
  fresh: '%%OQ_FRESH%%',
  freshWord: '%%OQ_FRESH_WORD%%',
  reachSources: '%%OQ_REACH_SOURCES%%',
  reachSourcesWord: '%%OQ_REACH_SOURCES_WORD%%',
  /** «активных вакансий · 223 641 компания» after the count, or the line without a number (FAQ). */
  countRest: '%%OQ_COUNT_REST%%',
  date: '%%OQ_DATE%%',
  json: '%%OQ_STATS_JSON%%',
  vacancy: (index: number, field: keyof LandingVacancy) =>
    `%%OQ_V${index}_${field.toUpperCase()}%%`,
  feed: (index: number, field: keyof LandingFeedRow) => `%%OQ_F${index}_${field.toUpperCase()}%%`,
  /** B887: короткая сумма и период строки ленты. */
  feedAmount: (index: number) => `%%OQ_F${index}_AMOUNT%%`,
  feedPeriod: (index: number) => `%%OQ_F${index}_PERIOD%%`,
} as const;

export const LANDING_REACH_CHIPS = 3;

function plural(value: number, one: string, few: string, many: string): string {
  const mod10 = value % 10;
  const mod100 = value % 100;
  if (mod10 === 1 && mod100 !== 11) return one;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return few;
  return many;
}

/** True when the stats carry a live reading of the catalog (zero: nothing was read yet). */
export function hasLiveCount(stats: LandingStats): boolean {
  return stats.activeCount > 0;
}

/** The bold head of the count line: the number, or the same line without one. */
export function landingCountHead(stats: LandingStats): string {
  return hasLiveCount(stats) ? formatVacancyCount(stats.activeCount) : t('Вакансии');
}

/** B887: the words after the bold head of the hero line: «вакансий в каталоге», or the line without a number. */
export function landingCountWord(stats: LandingStats): string {
  return hasLiveCount(stats) ? vacanciesWord(stats.activeCount) : t('с сайтов работодателей');
}

/** The rest of the count line after the bold head. */
export function landingCountRest(stats: LandingStats): string {
  if (!hasLiveCount(stats)) return ' с сайтов работодателей';
  const companies = landingReachChips(stats)[0];
  return companies ? ` активных вакансий · ${companies}` : ' активных вакансий';
}

/** «67 726 компаний», «13 514 источников», «+5 976 за сутки»: B890, the same exact format as the vacancy count. */
export function landingReachChips(stats: LandingStats): readonly string[] {
  const reach = stats.reach;
  if (!reach) return [];
  return [
    `${formatVacancyCount(reach.companies)} ${plural(reach.companies, 'компания', 'компании', 'компаний')}`,
    `${formatVacancyCount(reach.sources)} ${sourcesWord(reach.sources)}`,
    `+${formatVacancyCount(reach.newToday)} за сутки`,
  ];
}

/** «вакансия / вакансии / вакансий» после общего числа первого экрана. */
export function vacanciesWord(count: number): string {
  return t(
    '{count, plural, one {вакансия} few {вакансии} many {вакансий} other {вакансии}} в каталоге',
    {
      count,
    },
  );
}

/** «новая вакансия / новые вакансии / новых вакансий» за сутки; число стоит перед словом. */
export function freshVacanciesWord(count: number): string {
  return t(
    '{count, plural, one {новая вакансия за сутки} few {новые вакансии за сутки} many {новых вакансий за сутки} other {новой вакансии за сутки}}',
    { count },
  );
}

export function sourcesCountWord(count: number): string {
  return t('{count, plural, one {источник} few {источника} many {источников} other {источника}}', {
    count,
  });
}

/** Шапка ленты (B887): сколько новых вакансий за сутки и сколько источников. */
export interface LandingFeedHead {
  readonly fresh: string;
  readonly freshWord: string;
  readonly sources: string;
  readonly sourcesWord: string;
}

export function landingFeedHead(stats: LandingStats): LandingFeedHead {
  const reach = hasLiveCount(stats) ? stats.reach : undefined;
  if (!reach) {
    return { fresh: '', freshWord: t('Новые вакансии'), sources: '', sourcesWord: '' };
  }
  const { newToday: fresh, sources } = reach;
  return {
    fresh: formatVacancyCount(fresh),
    freshWord: freshVacanciesWord(fresh),
    sources: formatVacancyCount(sources),
    sourcesWord: sourcesCountWord(sources),
  };
}

/** Сумма строки ленты коротко, период отдельно: «104–218 тыс. $» и «в год» (B887). */
export interface ShortSalary {
  readonly amount: string;
  readonly period: string;
}

const AMOUNT = String.raw`(\d[\d\s\u00a0\u202f]*(?:,\d+)?)`;
const SALARY_BODY = new RegExp(
  String.raw`^(от |до )?${AMOUNT}(?:\s*[—–-]\s*${AMOUNT})?\s*(\S*)$`,
  'u',
);
const PERIOD_TAIL = /\s+(в час|в месяц|в год)$/u;

function readNumber(text: string): number {
  return Number.parseFloat(text.replace(/[\s\u00a0\u202f]/gu, '').replace(',', '.'));
}

function periodText(period: string | undefined): string {
  if (period === 'в час') return t('в час');
  if (period === 'в месяц') return t('в месяц');
  if (period === 'в год') return t('в год');
  return '';
}

function shorten(values: readonly number[]): { readonly text: string; readonly unit: string } {
  const top = Math.max(...values);
  const [divider, unit] =
    top >= 1_000_000 ? [1_000_000, t('млн')] : top >= 1_000 ? [1_000, t('тыс.')] : [1, ''];
  const scale = divider === 1_000_000 ? 10 : 1;
  const figure = (value: number) =>
    (Math.round((value / divider) * scale) / scale).toLocaleString(interfaceLocale());
  return { text: values.map(figure).join('–'), unit };
}

const SHORT_FROM = 10_000;

/** Короткий вид допустим, если он не меняет смысл: сумма от 10 000 и концы вилки остаются разными. */
function shortensSafely(values: readonly number[], text: string): boolean {
  if (Math.min(...values) < SHORT_FROM) return false;
  const distinctInput = new Set(values).size;
  return new Set(text.split('–')).size === distinctInput;
}

export interface SalaryParts {
  /** «от », «до » или пусто. */
  readonly bound: string;
  readonly values: readonly number[];
  readonly sign: string;
  readonly period: string;
  /** Подпись без периода. */
  readonly body: string;
}

/** Разбор подписи каталога: «от 4 500 $ в месяц», «68 481,25 — 115 489 CAD в год». */
export function readSalaryLabel(label: string): SalaryParts | null {
  const trimmed = label.trim();
  const tail = PERIOD_TAIL.exec(trimmed);
  const body = tail ? trimmed.slice(0, tail.index) : trimmed;
  const found = SALARY_BODY.exec(body);
  if (!found) return null;
  const [, bound, first, second, sign] = found;
  const values = [readNumber(first ?? ''), ...(second ? [readNumber(second)] : [])];
  if (values.some((value) => !Number.isFinite(value))) return null;
  return { bound: bound ?? '', values, sign: sign ?? '', period: tail?.[1] ?? '', body };
}

/** Знак пересчитанной суммы: такая сумма не выдаётся за указанную работодателем. */
export const CONVERTED_MARK = '≈ ';

/**
 * «103 800 — 218 100 $ в год» → «104–218 тыс. $» и «в год». Подпись, которую не удалось прочесть,
 * остаётся как есть, без периода: лучше длинная строка, чем неверная сумма.
 */
export function shortSalary(label: string): ShortSalary {
  if (label.startsWith(CONVERTED_MARK)) {
    const short = shortSalary(label.slice(CONVERTED_MARK.length));
    return { ...short, amount: `${CONVERTED_MARK}${short.amount}` };
  }
  const parts = readSalaryLabel(label);
  if (!parts) return { amount: label, period: '' };
  const { text, unit } = shorten(parts.values);
  const period = periodText(parts.period);
  if (!shortensSafely(parts.values, text)) return { amount: fullSalary(parts.body), period };
  const amount = [`${parts.bound}${text}`, unit, parts.sign].filter(Boolean).join(' ');
  return { amount, period };
}

/** Полная сумма для окна входа: «103 800–218 100 $ в год», цифры не рвутся переносом. */
export function fullSalary(label: string): string {
  return label.replace(/\s+[—–-]\s+/gu, '–').replace(/(?<=\d)[\s\u202f](?=\d)/gu, '\u00a0');
}

/** Catalog rows for the feed; before the first reading, the salaried rows with a link to the catalog. */
export function landingFeed(stats: LandingStats): readonly LandingFeedRow[] {
  if (stats.localized) return stats.feed ?? [];
  if (stats.feed && stats.feed.length >= LANDING_FEED_SHOWN) return stats.feed;
  return stats.vacancies.map((row) => ({
    title: row.title,
    salary: row.salary,
    meta: row.country,
    href: '/vacancies',
  }));
}

/** Stats object whose fields are the tokens themselves, for prerendering. */
export function landingTokenStats(): LandingStats {
  return {
    activeCount: -1,
    sourceCount: -1,
    remoteCount: -1,
    updatedAt: LANDING_TOKENS.date,
    vacancies: Array.from({ length: LANDING_VACANCY_ROWS }, (_, index) => ({
      title: LANDING_TOKENS.vacancy(index, 'title'),
      salary: LANDING_TOKENS.vacancy(index, 'salary'),
      country: LANDING_TOKENS.vacancy(index, 'country'),
    })),
    feed: Array.from({ length: LANDING_FEED_SHOWN }, (_, index) => ({
      title: LANDING_TOKENS.feed(index, 'title'),
      salary: LANDING_TOKENS.feed(index, 'salary'),
      meta: LANDING_TOKENS.feed(index, 'meta'),
      href: LANDING_TOKENS.feed(index, 'href'),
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

/** JSON safe inside a `<script type="application/json">` element. */
export function landingStatsJson(stats: LandingStats): string {
  // B926: лента других языков русской странице не нужна.
  const { feedIntl: _other, ...own } = stats;
  return JSON.stringify(own).replace(/</gu, '\\u003c');
}

/** Replaces every landing token in the prerendered document. */
export function applyLandingStats(html: string, stats: LandingStats): string {
  if (!html.includes(LANDING_TOKENS.active)) return html;
  // A bold wrapper around a number that is not known is not left empty.
  const known = hasLiveCount(stats);
  const bare = known
    ? html
    : html
        .split(`<b>${LANDING_TOKENS.sources}</b>`)
        .join('')
        .split(`<b>${LANDING_TOKENS.remote}</b>`)
        .join('');
  let out = bare
    .split(LANDING_TOKENS.active)
    .join(escapeHtml(landingCountHead(stats)))
    .split(LANDING_TOKENS.activeWord)
    .join(escapeHtml(landingCountWord(stats)))
    .split(LANDING_TOKENS.countRest)
    .join(escapeHtml(landingCountRest(stats)))
    .split(LANDING_TOKENS.sourcesWord)
    .join(sourcesWord(stats.sourceCount))
    .split(LANDING_TOKENS.sources)
    .join(hasLiveCount(stats) ? String(stats.sourceCount) : '')
    .split(LANDING_TOKENS.remote)
    .join(escapeHtml(hasLiveCount(stats) ? formatVacancyCount(stats.remoteCount) : ''))
    .split(LANDING_TOKENS.date)
    .join(formatPoolDate(stats.updatedAt))
    .split(LANDING_TOKENS.json)
    .join(landingStatsJson(stats));
  for (let index = 0; index < LANDING_VACANCY_ROWS; index += 1) {
    const row = stats.vacancies[index] ?? LANDING_STATS_SNAPSHOT.vacancies[index];
    for (const field of ['title', 'salary', 'country'] as const) {
      out = out.split(LANDING_TOKENS.vacancy(index, field)).join(escapeHtml(row?.[field] ?? ''));
    }
  }
  const chips = landingReachChips(stats);
  for (let index = 0; index < LANDING_REACH_CHIPS; index += 1) {
    const token = LANDING_TOKENS.reach(index);
    // A chip without a number is not painted at all, so no empty pill stays in the row.
    if (!chips[index]) out = out.split(`<span class="chip"><i></i>${token}</span>`).join('');
    out = out.split(token).join(escapeHtml(chips[index] ?? ''));
  }
  const head = landingFeedHead(stats);
  out = out
    .split(LANDING_TOKENS.freshWord)
    .join(escapeHtml(head.freshWord))
    .split(LANDING_TOKENS.fresh)
    .join(escapeHtml(head.fresh))
    .split(LANDING_TOKENS.reachSourcesWord)
    .join(escapeHtml(head.sourcesWord))
    .split(LANDING_TOKENS.reachSources)
    .join(escapeHtml(head.sources));
  const feed = landingFeed(stats);
  for (let index = 0; index < LANDING_FEED_SHOWN; index += 1) {
    const row = feed[index];
    const short = row?.short ?? shortSalary(row?.salary ?? '');
    out = out
      .split(LANDING_TOKENS.feedAmount(index))
      .join(escapeHtml(short.amount))
      .split(LANDING_TOKENS.feedPeriod(index))
      .join(escapeHtml(short.period));
    for (const field of ['title', 'salary', 'meta', 'href'] as const) {
      out = out.split(LANDING_TOKENS.feed(index, field)).join(escapeHtml(row?.[field] ?? ''));
    }
  }
  return out;
}

const ENTRY_SCRIPT =
  /<script type="module" crossorigin src="(\/assets\/index-[^"]+\.js)"><\/script>/u;

/**
 * B535: public pages (landing, /faq, /support) are complete prerendered HTML;
 * the application bundle is fetched after the first interaction or a few
 * seconds, so it never competes with the first paint. Every other path keeps
 * the module script exactly as built.
 */
export function deferEntryScript(html: string): string {
  return html.replace(
    ENTRY_SCRIPT,
    // B574: until the bundle mounts, oq-chrome-4.js runs the header menus, so
    // the first tap on «Инструменты» or the phone menu is never lost.
    '<script defer src="/assets/oq-entry-loader-3.js" data-entry="$1"></script>' +
      '<script defer src="/assets/oq-chrome-4.js"></script>',
  );
}

const PAGE_HINTS = /<!--oq-page-hints-->[\s\S]*?<!--\/oq-page-hints-->/u;

/**
 * B574: index.html answers the landing and every /app path. Its template of
 * landing chunk preloads sits between markers and is dropped for the
 * workspace, which would only waste the bytes.
 */
export function stripPageHints(html: string): string {
  return html.replace(PAGE_HINTS, '');
}
