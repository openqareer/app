/**
 * B904 (21.12): the vacancy cards /sitemap.xml names.
 *
 * 07.12 took every card out of the sitemap: they were to reach Google through the Indexing
 * API, which is off since 11.11. No card had a way in, and 0 of 10 sampled ones were known to
 * Google. In November two thirds of the card addresses Googlebot asked for were already
 * closed (410), so only cards that are safe to offer come back: admitted by
 * `isIndexableCard`, able to carry `JobPosting` (`canMarkPosting`: whole text, employer,
 * place, no source that forbids search engines), posted within 14 days and confirmed by the
 * source within 48 hours. Measured 21.12: 10 of 78 cards Googlebot had read a week before
 * were closed (12.8 %).
 */
import type { DatabaseSync } from 'node:sqlite';
import { PRIVATE_EMPLOYER } from '../../shared/privateEmployer';
import { hasPostingLocation } from '../vacancies/vacancyCatalogPage';
import { CLUSTER_SUMMARY_CHARS } from '../vacancies/vacancyPoolQuery';
import { poolPayload, registerPoolText } from '../vacancies/poolText';
import { publicCatalogEntrySql } from '../vacancies/catalogTextHidden';
import { INDEXED_CARD_SUMMARY_MIN } from './catalogIndexing';
import { CATALOG_RU_SUMMARY_VERSION } from './catalogRuSummary';
import { SEARCH_RESTRICTED_JSON_NEEDLES } from './searchRestrictedSources';
import type { SitemapUrl } from './sitemapXml';

export const SITEMAP_CARD_POSTED_WITHIN_DAYS = 14;
export const SITEMAP_CARD_CONFIRMED_WITHIN_HOURS = 48;
const HOUR_MS = 3_600_000;
const POOL_ID_FROM = 'cluster-'.length + 1;

interface FreshRow {
  readonly cluster_id: string;
  readonly path: string;
  readonly title: string;
  readonly location: string | null;
  readonly is_remote: number;
  readonly published_at: string;
}

const RU_READY_SQL = `EXISTS (SELECT 1 FROM catalog_ru_summaries s
  WHERE s.cluster_id = catalog_entries.cluster_id AND s.status = 'ready' AND s.version = ?)`;

/** Cards with a Russian summary first, then the freshest: the order decided on 02.12. */
function freshRows(database: DatabaseSync, now: Date): Iterable<FreshRow> {
  return database
    .prepare(
      `SELECT cluster_id, path, title, location, is_remote, published_at
         FROM catalog_entries
        WHERE ${publicCatalogEntrySql()}
          AND published_ms BETWEEN ? AND ?
          AND last_seen_ms >= ?
          AND trim(company) NOT IN ('', ?) AND role_slug IS NOT NULL
          AND (length(trim(summary)) >= ?
               OR EXISTS (SELECT 1 FROM catalog_card_rollout r
                           WHERE r.cluster_id = catalog_entries.cluster_id)
               OR ${RU_READY_SQL})
        ORDER BY ${RU_READY_SQL} DESC, published_ms DESC, entry_key ASC`,
    )
    .iterate(
      now.getTime() - SITEMAP_CARD_POSTED_WITHIN_DAYS * 24 * HOUR_MS,
      now.getTime(),
      now.getTime() - SITEMAP_CARD_CONFIRMED_WITHIN_HOURS * HOUR_MS,
      PRIVATE_EMPLOYER,
      INDEXED_CARD_SUMMARY_MIN,
      CATALOG_RU_SUMMARY_VERSION,
      CATALOG_RU_SUMMARY_VERSION,
    ) as unknown as Iterable<FreshRow>;
}

/**
 * The texts the page picks from, in its order, for one card. The catalog snippet is whole
 * only when it is shorter than the cut. Unknown sources count as restricted.
 */
function markableCard(database: DatabaseSync): (clusterId: string) => boolean {
  registerPoolText(database);
  const restricted = SEARCH_RESTRICTED_JSON_NEEDLES.map(() => 'instr(c.cluster_json, ?) > 0').join(
    ' OR ',
  );
  const statement = database.prepare(
    `SELECT e.summary,
            nullif(trim(json_extract(${poolPayload('p')}, '$.fullDescription')), '') AS full_text,
            nullif(trim(json_extract(${poolPayload('p')}, '$.description')), '') AS short_text
       FROM catalog_entries e
       JOIN vacancy_clusters c ON c.id = e.cluster_id
       LEFT JOIN vacancy_pool p ON p.id = substr(e.cluster_id, ${POOL_ID_FROM})
      WHERE e.cluster_id = ? AND NOT (${restricted})`,
  );
  return (clusterId) => {
    const row = statement.get(clusterId, ...SEARCH_RESTRICTED_JSON_NEEDLES) as
      { summary: string; full_text: string | null; short_text: string | null } | undefined;
    if (!row) return false;
    const snippet = row.summary.trim();
    const text = row.full_text ?? row.short_text ?? snippet;
    const onlyCutSnippet = text === snippet && row.summary.length >= CLUSTER_SUMMARY_CHARS;
    return text.length >= INDEXED_CARD_SUMMARY_MIN && !onlyCutSnippet;
  };
}

/** At most `limit` cards. Texts are read card by card, so only as many as the file needs. */
export function freshCardSitemapUrls(
  database: DatabaseSync,
  now: Date,
  limit: number,
): SitemapUrl[] {
  const urls: SitemapUrl[] = [];
  if (limit <= 0) return urls;
  const markable = markableCard(database);
  for (const row of freshRows(database, now)) {
    const entry = { title: row.title, ...(row.location ? { location: row.location } : {}) };
    if (!hasPostingLocation(entry, row.is_remote === 1) || !markable(row.cluster_id)) continue;
    urls.push({ path: row.path, lastmod: row.published_at.slice(0, 10) });
    if (urls.length >= limit) break;
  }
  return urls;
}
