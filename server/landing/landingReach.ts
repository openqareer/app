/**
 * B648 (owner, 12.11): the hero feed names the employer and the reach of the
 * catalog instead of the aggregators. Runs in the maintenance reading only.
 *
 * B890 (owner, 20.12): one snapshot for every vacancy number of the site. Every
 * count below uses the same rule: an open vacancy is a row of `catalog_entries`
 * that `PUBLIC_CATALOG_ENTRY` accepts, i.e. one the catalog can show.
 *
 * Measured on prod 12.11: distinct companies of the active catalog 4.5 s,
 * active sources from `vacancy_source_state` 10 s on 20.12 (a distinct count
 * over the pool index took 40 s, so it is not used). Maintenance only.
 */
import type { DatabaseSync } from 'node:sqlite';
import { isNamedEmployer } from '../../shared/employerLabel';
import type { LandingReach } from '../../shared/landingStats';
import { publicEmployerName } from '../../shared/privateEmployer';
import { PUBLIC_CATALOG_ENTRY } from '../vacancies/publicCatalogEntry';
import { readInWindows, type WindowedReadOptions } from '../data/windowedRead';
import { hideNoTextMode, type HideNoTextMode } from '../vacancies/catalogTextHidden';

const DAY_MS = 86_400_000;
export interface FeedPlaceRow {
  readonly company: string | null;
  readonly location: string | null;
  readonly place_label: string | null;
  readonly is_remote: number;
}

const ANYWHERE = /\b(anywhere|worldwide|global)\b|везде|любой стран/iu;

/** Country names the boards write, in the landing's words. */
const REMOTE_COUNTRIES: Readonly<Record<string, string>> = {
  'united states': 'США',
  usa: 'США',
  us: 'США',
  'united kingdom': 'Великобритания',
  uk: 'Великобритания',
  canada: 'Канада',
  germany: 'Германия',
  netherlands: 'Нидерланды',
  spain: 'Испания',
  france: 'Франция',
  poland: 'Польша',
  portugal: 'Португалия',
  ireland: 'Ирландия',
  india: 'Индия',
  australia: 'Австралия',
  brazil: 'Бразилия',
  mexico: 'Мексика',
  europe: 'Европа',
  emea: 'EMEA',
  latam: 'Латинская Америка',
  apac: 'Азия и Океания',
  россия: 'Россия',
  russia: 'Россия',
};

function firstPart(location: string): string {
  return location.split(/[;,]/u)[0]?.trim() ?? '';
}

/** Where a remote card may be worked from; empty when the board does not say. */
function remoteArea(location: string | null): string {
  if (!location) return '';
  if (ANYWHERE.test(location)) return 'Везде';
  return REMOTE_COUNTRIES[firstPart(location).toLowerCase()] ?? '';
}

/** «Удалённо · США · GitLab», «Москва · Сбер»; unknown parts are left out. */
export function landingFeedMeta(row: FeedPlaceRow): string {
  const remote = row.is_remote === 1;
  const area = remote
    ? remoteArea(row.location)
    : (row.place_label ?? firstPart(row.location ?? ''));
  const company =
    row.company && isNamedEmployer(row.company) ? publicEmployerName(row.company) : '';
  // B954: у неудалённой карточки ленты формат неизвестен — не пишем никакого.
  return [remote ? 'Удалённо' : '', area, company]
    .map((part) => part.trim())
    .filter(Boolean)
    .join(' · ');
}

function tableExists(database: DatabaseSync, name: string): boolean {
  return Boolean(
    database.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = ?").get(name),
  );
}

/**
 * Sources: every feed we collect vacancies from by company that still holds an
 * open vacancy: employer career sites, ATS boards and aggregators alike
 * (`vacancy_source_state.items_active_total > 0`).
 */
function countSources(database: DatabaseSync): number {
  if (!tableExists(database, 'vacancy_source_state')) return 0;
  const row = database
    .prepare('SELECT count(*) AS n FROM vacancy_source_state WHERE items_active_total > 0')
    .get() as { n: number };
  return Number(row.n);
}

/** B1000: то же окнами: на проде один запрос не уложился в 10 с, индекса по числу открытых нет. */
function countSourcesInWindows(database: DatabaseSync, windows: WindowedReadOptions): number {
  if (!tableExists(database, 'vacancy_source_state')) return 0;
  let sources = 0;
  readInWindows<{ n: number }>(
    database,
    {
      table: 'vacancy_source_state',
      sql: `SELECT count(*) AS n FROM vacancy_source_state NOT INDEXED
             WHERE rowid > ? AND rowid <= ? AND items_active_total > 0`,
    },
    (rows) => rows.forEach((row) => (sources += Number(row.n))),
    windows,
  );
  return sources;
}

export interface VacancyCounts {
  readonly open: number;
  readonly remote: number;
  readonly reach: LandingReach;
}

/**
 * B927: «за сутки» — открытые вакансии, опубликованные за последние 24 часа. Дата в будущем
 * не считается. То же число показывают лента главной и отчёт о рынке.
 */
function countNew(database: DatabaseSync, nowMs: number, hide: boolean): number {
  const visible = hide
    ? 'AND NOT EXISTS (SELECT 1 FROM catalog_text_hidden h WHERE h.cluster_id = catalog_entries.cluster_id)'
    : '';
  const row = database
    .prepare(
      `SELECT count(*) AS n FROM catalog_entries
        WHERE ${PUBLIC_CATALOG_ENTRY} ${visible} AND published_ms > ? AND published_ms <= ?`,
    )
    .get(nowMs - DAY_MS, nowMs) as { n: number };
  return Number(row.n);
}

interface CatalogCounts {
  readonly open: number;
  readonly remote: number;
  readonly companies: number;
}

/**
 * Один проход по каталогу для всех трёх чисел. При `on` скрытые отсекает
 * анти-соединение по первичному ключу таблицы скрытых; второго прохода нет:
 * на проде и один проход с DISTINCT тяжёл (>170 с 20.12), два недопустимы.
 */
function countCatalog(database: DatabaseSync, mode: HideNoTextMode): CatalogCounts {
  const hide = mode === 'on' && tableExists(database, 'catalog_text_hidden');
  const join = hide ? 'LEFT JOIN catalog_text_hidden h ON h.cluster_id = e.cluster_id' : '';
  const visible = hide ? 'AND h.cluster_id IS NULL' : '';
  return database
    .prepare(
      `SELECT count(*) AS open, coalesce(sum(e.is_remote = 1), 0) AS remote,
              count(DISTINCT e.company) AS companies
         FROM catalog_entries e ${join}
        WHERE ${PUBLIC_CATALOG_ENTRY} ${visible}`,
    )
    .get() as unknown as CatalogCounts;
}

/**
 * B1000: те же три числа окнами по rowid. Компании складываются в множество: на 342 тыс. имён
 * (прод 28.12) это около 30 МБ кучи.
 */
function countCatalogInWindows(
  database: DatabaseSync,
  mode: HideNoTextMode,
  windows: WindowedReadOptions,
): CatalogCounts {
  const hide = mode === 'on' && tableExists(database, 'catalog_text_hidden');
  const join = hide ? 'LEFT JOIN catalog_text_hidden h ON h.cluster_id = e.cluster_id' : '';
  const visible = hide ? 'AND h.cluster_id IS NULL' : '';
  const companies = new Set<string>();
  let open = 0;
  let remote = 0;
  readInWindows<{ company: string | null; open: number; remote: number }>(
    database,
    {
      table: 'catalog_entries',
      sql: `SELECT e.company, count(*) AS open, coalesce(sum(e.is_remote = 1), 0) AS remote
              FROM catalog_entries e NOT INDEXED ${join}
             WHERE e.rowid > ? AND e.rowid <= ? AND ${PUBLIC_CATALOG_ENTRY} ${visible}
             GROUP BY e.company`,
    },
    (rows) => {
      for (const row of rows) {
        open += Number(row.open);
        remote += Number(row.remote);
        if (row.company !== null) companies.add(row.company);
      }
    },
    windows,
  );
  return { open, remote, companies: companies.size };
}

/** B927: one number of `readVacancyCounts`, cheap enough to be read on its own. */
export function readNewToday(
  database: DatabaseSync,
  now: Date,
  mode: HideNoTextMode = hideNoTextMode(process.env.OPENQAREER_HIDE_NO_TEXT),
): number | undefined {
  if (!tableExists(database, 'catalog_entries')) return undefined;
  const hide = mode === 'on' && tableExists(database, 'catalog_text_hidden');
  return countNew(database, now.getTime(), hide);
}

/**
 * Open vacancies, remote ones, companies, sources and new cards; absent until the catalog is
 * projected. With `windows` the long counts read in short windows (B1000), without it in one statement.
 */
export function readVacancyCounts(
  database: DatabaseSync,
  now: Date,
  mode: HideNoTextMode = hideNoTextMode(process.env.OPENQAREER_HIDE_NO_TEXT),
  windows?: WindowedReadOptions,
): VacancyCounts | undefined {
  if (!tableExists(database, 'catalog_entries')) return undefined;
  const catalog = windows
    ? countCatalogInWindows(database, mode, windows)
    : countCatalog(database, mode);
  const hide = mode === 'on' && tableExists(database, 'catalog_text_hidden');
  return {
    open: Number(catalog.open),
    remote: Number(catalog.remote),
    reach: {
      companies: Number(catalog.companies),
      sources: windows ? countSourcesInWindows(database, windows) : countSources(database),
      newToday: countNew(database, now.getTime(), hide),
    },
  };
}
