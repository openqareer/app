/**
 * B926: ленты главной из открытого каталога: русская и для остальных языков. Свежие удалённые
 * идут первыми, при нехватке добираются свежие офисные, затем более старые: пустой ленты не бывает.
 * Закрытые карточки и карточки без текста вакансии не показываются.
 */
import type { DatabaseSync } from 'node:sqlite';
import { isNamedEmployer } from '../../shared/employerLabel';
import {
  LANDING_FEED_POOL,
  type LandingFeedRow,
  type LandingIntlRow,
} from '../../shared/landingStats';
import { namesCurrency } from '../../shared/landingFeedMoney';
import { publicEmployerName } from '../../shared/privateEmployer';
import { readCatalogTextMarks } from '../vacancies/catalogTextHidden';
import { PUBLIC_CATALOG_ENTRY } from '../vacancies/publicCatalogEntry';
import { type FeedPlaceRow, landingFeedMeta } from './landingReach';

const CANDIDATE_ROWS = 600;
const FRESH_WITHIN_MS = 7 * 86_400_000;

/** Professional roles the landing's audience searches for (owner: «интересные позиции»). */
const ROLE_WORDS =
  /(руковод|директор|разработ|аналит|инженер|бухгалт|маркетол|дизайн|менеджер|продукт|engineer|developer|analyst|manager|director|head of|lead|architect|designer|product|scientist|accountant|marketing|devops|sre)/iu;
/** Roles outside the audience or listings that read as noise on a landing. */
const NOISE_WORDS =
  /(physician|nurse|dentist|teacher|tutor|instructor|driver|per diem|cashier|courier|closer|intern|future opening|assistant|ассистент|стажер|стажёр|курьер|(?:^|[^а-яё])водител|оператор|продав|кассир)/iu;
const CYRILLIC = /[а-яё]/iu;

/** Drops board decorations such as «(#Удалёнка)» or trailing hashtags. */
export function cleanLandingTitle(raw: string): string {
  return raw
    .replace(/\(\s*#[^)]*\)/gu, ' ')
    .replace(/(^|\s)#[\p{L}\p{N}_-]+/gu, ' ')
    .replace(/\s+/gu, ' ')
    .trim();
}

export function isLandingTitle(title: string): boolean {
  return title.length <= 48 && ROLE_WORDS.test(title) && !NOISE_WORDS.test(title);
}

interface CatalogFeedRow extends FeedPlaceRow {
  readonly cluster_id: string | null;
  readonly title: string;
  readonly path: string;
  readonly salary_label: string;
}

type Audience = 'ru' | 'intl';

function columnsOfCatalog(database: DatabaseSync): ReadonlySet<string> {
  const columns = database.prepare('PRAGMA table_info(catalog_entries)').all() as {
    name: string;
  }[];
  return new Set(columns.map((column) => column.name));
}

/** Страницам других языков не нужны карточки hh.ru и суммы в рублях. */
function audienceFilter(audience: Audience, columns: ReadonlySet<string>): string {
  if (audience === 'ru') return '';
  const source = columns.has('source_url') ? "AND source_url NOT LIKE '%hh.ru/%'" : '';
  return `${source} AND salary_label NOT LIKE '%₽%'`;
}

interface Candidates {
  readonly fresh: readonly CatalogFeedRow[];
  readonly older: readonly CatalogFeedRow[];
}

/** Новейшие открытые карточки с зарплатой и текстом, удалённые или нет. */
function candidates(
  database: DatabaseSync,
  audience: Audience,
  remote: boolean,
  nowMs: number,
): Candidates {
  const columns = columnsOfCatalog(database);
  const cluster = columns.has('cluster_id') ? 'cluster_id' : 'NULL AS cluster_id';
  const rows = database
    .prepare(
      `SELECT ${cluster}, title, path, salary_label, place_label, location, is_remote, company,
              published_ms
       FROM catalog_entries
       WHERE ${PUBLIC_CATALOG_ENTRY} AND salary_label IS NOT NULL AND salary_label != ''
         AND is_remote = ? AND published_ms <= ? ${audienceFilter(audience, columns)}
       ORDER BY published_ms DESC LIMIT ?`,
    )
    .all(remote ? 1 : 0, nowMs, CANDIDATE_ROWS) as unknown as (CatalogFeedRow & {
    published_ms: number;
  })[];
  const textless = readCatalogTextMarks(
    database,
    rows.flatMap((row) => (row.cluster_id ? [row.cluster_id] : [])),
  );
  const shown = rows.filter((row) => !textless.has(row.cluster_id ?? ''));
  const since = nowMs - FRESH_WITHIN_MS;
  return {
    fresh: shown.filter((row) => row.published_ms > since),
    older: shown.filter((row) => row.published_ms <= since),
  };
}

function isShowable(row: CatalogFeedRow, title: string, audience: Audience): boolean {
  if (!isLandingTitle(title) || !row.path.startsWith('/vacancies/job/')) return false;
  // Сумма без валюты на странице другого языка осталась бы пустым местом.
  if (!namesCurrency(row.salary_label)) return false;
  // B648: the row names the employer.
  if (!row.company || !isNamedEmployer(row.company)) return false;
  return audience === 'ru' || !(CYRILLIC.test(title) || CYRILLIC.test(row.company));
}

/** Свежие удалённые, свежие офисные, старые удалённые, старые офисные. */
function pickRows(database: DatabaseSync, audience: Audience, nowMs: number): CatalogFeedRow[] {
  const titles = new Set<string>();
  const picked: CatalogFeedRow[] = [];
  const take = (rows: readonly CatalogFeedRow[]) => {
    for (const row of rows) {
      if (picked.length >= LANDING_FEED_POOL) return;
      const title = cleanLandingTitle(row.title);
      if (titles.has(title.toLowerCase()) || !isShowable(row, title, audience)) continue;
      titles.add(title.toLowerCase());
      picked.push({ ...row, title });
    }
  };
  const remote = candidates(database, audience, true, nowMs);
  take(remote.fresh);
  if (picked.length >= LANDING_FEED_POOL) return picked;
  const office = candidates(database, audience, false, nowMs);
  take(office.fresh);
  take(remote.older);
  take(office.older);
  return picked;
}

const AREA_CODES: Readonly<Record<string, string>> = {
  'united states': 'US',
  usa: 'US',
  us: 'US',
  'united kingdom': 'GB',
  uk: 'GB',
  canada: 'CA',
  germany: 'DE',
  netherlands: 'NL',
  spain: 'ES',
  france: 'FR',
  poland: 'PL',
  portugal: 'PT',
  ireland: 'IE',
  india: 'IN',
  australia: 'AU',
  brazil: 'BR',
  mexico: 'MX',
  europe: 'europe',
  emea: 'emea',
  latam: 'latam',
  apac: 'apac',
};
const ANYWHERE = /\b(anywhere|worldwide|global)\b/iu;

/** Удалённой нужна страна или часть света, офисной — город; незнакомое и русское опускается. */
function intlArea(row: CatalogFeedRow): string {
  const location = row.location ?? '';
  if (row.is_remote === 1 && ANYWHERE.test(location)) return 'anywhere';
  const first = location.split(/[;,]/u)[0]?.trim() ?? '';
  const known = AREA_CODES[first.toLowerCase()];
  if (row.is_remote === 1) return known ?? '';
  return known ?? (CYRILLIC.test(first) ? '' : first);
}

export interface LandingFeeds {
  readonly feed: readonly LandingFeedRow[];
  readonly feedIntl: readonly LandingIntlRow[];
}

/** Ленты из материализованного каталога; пустые, пока каталога нет. */
export function readLandingFeeds(database: DatabaseSync, now: Date): LandingFeeds {
  const exists = database
    .prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'catalog_entries'")
    .get();
  if (!exists) return { feed: [], feedIntl: [] };
  const nowMs = now.getTime();
  return {
    feed: pickRows(database, 'ru', nowMs).map((row) => ({
      title: row.title,
      salary: row.salary_label,
      meta: landingFeedMeta(row),
      href: row.path,
    })),
    feedIntl: pickRows(database, 'intl', nowMs).map((row) => ({
      title: row.title,
      salary: row.salary_label,
      company: publicEmployerName(row.company ?? ''),
      remote: row.is_remote === 1,
      area: intlArea(row),
      href: row.path,
    })),
  };
}
