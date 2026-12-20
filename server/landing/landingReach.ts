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

const DAY_MS = 86_400_000;
/**
 * «New» is a card we met for the first time in the last 24 hours AND whose source
 * published it no earlier than a week before that. A board added in bulk brings its
 * whole backlog with first-seen = today; those cards keep their old publication
 * date and are not new.
 */
const NEW_PUBLISHED_WITHIN_MS = 7 * DAY_MS;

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

/** «Удалённо · США · GitLab», «Офис · Москва · Сбер»; unknown parts are left out. */
export function landingFeedMeta(row: FeedPlaceRow): string {
  const remote = row.is_remote === 1;
  const area = remote
    ? remoteArea(row.location)
    : (row.place_label ?? firstPart(row.location ?? ''));
  const company =
    row.company && isNamedEmployer(row.company) ? publicEmployerName(row.company) : '';
  return [remote ? 'Удалённо' : 'Офис', area, company]
    .map((part) => part.trim())
    .filter(Boolean)
    .join(' · ');
}

function tableExists(database: DatabaseSync, name: string): boolean {
  return Boolean(
    database.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = ?").get(name),
  );
}

function hasFirstSeen(database: DatabaseSync): boolean {
  const columns = database.prepare('PRAGMA table_info(catalog_entries)').all() as {
    name: string;
  }[];
  return columns.some((column) => column.name === 'first_seen_ms');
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

export interface VacancyCounts {
  readonly open: number;
  readonly remote: number;
  readonly reach: LandingReach;
}

/**
 * «New in 24 h» by the card's first appearance (`first_seen_ms`). The column is empty
 * for cards that were there before B890, so until the first recorded appearance is a
 * full day old the old rule counts instead: published in the last day. Neither rule
 * counts a card dated in the future (a source may publish tomorrow's date).
 */
function freshSql(coverageStart: number | null, now: number): { sql: string; args: number[] } {
  if (coverageStart === null || now - coverageStart < DAY_MS) {
    return {
      sql: `${PUBLIC_CATALOG_ENTRY} AND published_ms > ? AND published_ms <= ?`,
      args: [now - DAY_MS, now],
    };
  }
  return {
    sql: `${PUBLIC_CATALOG_ENTRY} AND first_seen_ms > ? AND first_seen_ms <= ?
      AND published_ms >= first_seen_ms - ? AND published_ms <= ?`,
    args: [now - DAY_MS, now, NEW_PUBLISHED_WITHIN_MS, now],
  };
}

/** Open vacancies, remote ones, companies, sources and new cards; absent until the catalog is projected. */
export function readVacancyCounts(database: DatabaseSync, now: Date): VacancyCounts | undefined {
  if (!tableExists(database, 'catalog_entries')) return undefined;
  const nowMs = now.getTime();
  const withFirstSeen = hasFirstSeen(database);
  const catalog = database
    .prepare(
      `SELECT count(*) AS open,
              coalesce(sum(is_remote = 1), 0) AS remote,
              count(DISTINCT company) AS companies,
              ${withFirstSeen ? 'min(first_seen_ms)' : 'NULL'} AS coverage
       FROM catalog_entries WHERE ${PUBLIC_CATALOG_ENTRY}`,
    )
    .get() as { open: number; remote: number; companies: number; coverage: number | null };
  const fresh = freshSql(catalog.coverage, nowMs);
  const newToday = database
    .prepare(`SELECT count(*) AS n FROM catalog_entries WHERE ${fresh.sql}`)
    .get(...fresh.args) as { n: number };
  return {
    open: Number(catalog.open),
    remote: Number(catalog.remote),
    reach: {
      companies: Number(catalog.companies),
      sources: countSources(database),
      newToday: Number(newToday.n),
    },
  };
}
