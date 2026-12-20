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
}

/** B648: the reach the feed's head shows instead of the aggregators. */
export interface LandingReach {
  /** Distinct employers of the active catalog. */
  readonly companies: number;
  /** Feeds we collect vacancies by company from, with an open vacancy (B890). */
  readonly sources: number;
  /** Catalog cards first seen in the last 24 hours (B890: not the board backlog). */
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
  /** Absent until the next reading; the snapshot's reach is shown meanwhile. */
  readonly reach?: LandingReach;
}

export const LANDING_VACANCY_ROWS = 7;
/** Rows the feed paints in HTML; the ticker takes the rest from the JSON. */
export const LANDING_FEED_SHOWN = 5;
export const LANDING_FEED_ROWS = 12;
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
  /** «активных вакансий · 223 641 компания» after the count, or the line without a number. */
  countRest: '%%OQ_COUNT_REST%%',
  date: '%%OQ_DATE%%',
  json: '%%OQ_STATS_JSON%%',
  vacancy: (index: number, field: keyof LandingVacancy) =>
    `%%OQ_V${index}_${field.toUpperCase()}%%`,
  feed: (index: number, field: keyof LandingFeedRow) => `%%OQ_F${index}_${field.toUpperCase()}%%`,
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
  return hasLiveCount(stats) ? formatVacancyCount(stats.activeCount) : 'Вакансии';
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

/** Catalog rows for the feed; before the first reading, the salaried rows with a link to the catalog. */
export function landingFeed(stats: LandingStats): readonly LandingFeedRow[] {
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
  return JSON.stringify(stats).replace(/</gu, '\\u003c');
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
  const feed = landingFeed(stats);
  for (let index = 0; index < LANDING_FEED_SHOWN; index += 1) {
    const row = feed[index];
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
    // B574: until the bundle mounts, oq-chrome-2.js runs the header menus, so
    // the first tap on «Инструменты» or the phone menu is never lost.
    '<script defer src="/assets/oq-entry-loader-3.js" data-entry="$1"></script>' +
      '<script defer src="/assets/oq-chrome-2.js"></script>',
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
