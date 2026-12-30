import type { DatabaseSync, SQLInputValue } from 'node:sqlite';
import type { StatedWorkFormat } from '../../shared/workFormat';
import type { VacancyCluster } from '../domain/unifiedVacancy';
import { getCurrencyRates } from '../currency/cbrRates';
import {
  ensureCatalogEntryFacets,
  facetsOf,
  forgetCatalogEntryFacets,
  upsertCatalogEntryFacets,
} from '../data/catalogEntryFacets';
import { CATALOG_FIRST_SEEN_TABLE } from '../data/catalogFirstSeen';
import { absorbStepOf } from './absorbRedirects/absorbRedirects';
import { catalogEntryRowOfCluster } from './vacancyCatalogProjection';
import { isCodeOfOneSource } from '../companyDirectory/boardNameCode';

/**
 * Запись строки каталога по кластеру: одна для пула и для шага разбиения
 * (B752), чтобы кусок получал ту же страницу, что дало бы обслуживание.
 */
export interface CatalogProjectionStatements {
  /** `stated` — формат из поля площадки (B954): в строке карточки его нет, только в фасетах. */
  readonly upsert: {
    run(...values: SQLInputValue[]): unknown;
    runStated(stated: StatedWorkFormat | undefined, ...values: SQLInputValue[]): unknown;
  };
  readonly markSeen: { run(...values: SQLInputValue[]): unknown };
  readonly remove: { run(...values: SQLInputValue[]): unknown };
  /** B752: адрес остался за вакансией, уехавшей к другому кластеру. */
  readonly addressGivenAway: (key: string, path: string, clusterId: string) => boolean;
  readonly publishedPath: { get(...values: SQLInputValue[]): unknown };
}

function prepareAddressGivenAway(db: DatabaseSync) {
  const redirect = db.prepare(
    `SELECT old_path AS path, new_cluster_id AS target, step_id AS step
       FROM vacancy_catalog_redirects WHERE old_key = ?`,
  );
  const drop = db.prepare('DELETE FROM vacancy_catalog_redirects WHERE old_key = ?');
  return (key: string, path: string, clusterId: string): boolean => {
    const row = redirect.get(key) as { path: string; target: string; step: string } | undefined;
    if (row?.step === absorbStepOf(clusterId)) {
      // B959: поглощённая карточка вернулась, адрес снова её.
      drop.run(key);
      return false;
    }
    return row !== undefined && row.path === path && row.target !== clusterId;
  };
}

const FIRST_SEEN_READY = new WeakSet<DatabaseSync>();

/** The table exists before the first write or delete of a card on this connection. */
export function ensureCatalogFirstSeen(db: DatabaseSync): void {
  if (FIRST_SEEN_READY.has(db)) return;
  db.exec(CATALOG_FIRST_SEEN_TABLE);
  FIRST_SEEN_READY.add(db);
}

/**
 * Deletes the rows that follow a card (first seen, B889 facets); every path that removes a
 * catalog card calls it.
 */
export function forgetCatalogFirstSeen(db: DatabaseSync, clusterId: string): void {
  ensureCatalogFirstSeen(db);
  db.prepare('DELETE FROM catalog_first_seen WHERE cluster_id = ?').run(clusterId);
  forgetCatalogEntryFacets(db, clusterId);
}

type Writer = { run(...values: SQLInputValue[]): unknown };

/**
 * B890: the first-seen row follows the card. A card with no entry yet is new and gets its
 * row in the same transaction; a rewrite or re-projection keeps it; removing the card
 * removes the row.
 */
function trackFirstSeen(db: DatabaseSync, upsert: Writer, remove: Writer) {
  ensureCatalogFirstSeen(db);
  const exists = db.prepare('SELECT 1 FROM catalog_entries WHERE cluster_id = ?');
  const insert = db.prepare(
    'INSERT OR IGNORE INTO catalog_first_seen (cluster_id, first_seen_ms) VALUES (?, ?)',
  );
  const forget = db.prepare('DELETE FROM catalog_first_seen WHERE cluster_id = ?');
  ensureCatalogEntryFacets(db);
  const forgetFacets = db.prepare('DELETE FROM catalog_entry_facets WHERE cluster_id = ?');
  const runStated = (stated: StatedWorkFormat | undefined, ...values: SQLInputValue[]) => {
    const known = exists.get(values[0] as string);
    const result = upsert.run(...values);
    if (result === undefined) return result;
    if (!known) insert.run(values[0] as string, Date.now());
    // B889: формат и месячная зарплата карточки пишутся вместе с ней.
    upsertCatalogEntryFacets(
      db,
      values[0] as string,
      facetsOf(
        {
          isRemote: values[6] === 1,
          statedWorkFormat: stated,
          title: values[3] as string,
          summary: values[8] as string,
          location: values[5] as string | null,
          salaryLabel: values[7] as string | null,
        },
        getCurrencyRates(),
      ),
    );
    return result;
  };
  return {
    upsert: {
      run: (...values: SQLInputValue[]) => runStated(undefined, ...values),
      runStated,
    },
    remove: {
      run: (...values: SQLInputValue[]) => {
        forget.run(values[0] as string);
        forgetFacets.run(values[0] as string);
        return remove.run(...values);
      },
    },
  };
}

const UPSERT_ENTRY_SQL = `INSERT INTO catalog_entries (
     cluster_id, entry_key, path, title, company, location, is_remote,
     salary_label, summary, skills_json, source_url, source_name,
     published_at, last_seen_at, source_count, status,
     place_slug, place_label, role_slug, role_label, published_ms, last_seen_ms
   ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
   ON CONFLICT(cluster_id) DO UPDATE SET
     entry_key = excluded.entry_key,
     path = excluded.path,
     title = excluded.title,
     company = excluded.company,
     location = excluded.location,
     is_remote = excluded.is_remote,
     salary_label = excluded.salary_label,
     summary = excluded.summary,
     skills_json = excluded.skills_json,
     source_url = excluded.source_url,
     source_name = excluded.source_name,
     published_at = excluded.published_at,
     last_seen_at = CASE WHEN excluded.last_seen_ms >= catalog_entries.last_seen_ms
       THEN excluded.last_seen_at ELSE catalog_entries.last_seen_at END,
     source_count = excluded.source_count,
     status = excluded.status,
     place_slug = excluded.place_slug,
     place_label = excluded.place_label,
     role_slug = excluded.role_slug,
     role_label = excluded.role_label,
     published_ms = excluded.published_ms,
     last_seen_ms = max(excluded.last_seen_ms, catalog_entries.last_seen_ms)`;

/**
 * The 32-bit `vacancyKey` of two different clusters can collide (03.11 prod:
 * UNIQUE entry_key aborted a whole Indeed write). The first holder keeps the
 * key, the later cluster is simply not addressable, and the write goes on.
 */
export function prepareCatalogProjectionStatements(db: DatabaseSync): CatalogProjectionStatements {
  const removeEntry = db.prepare('DELETE FROM catalog_entries WHERE cluster_id = ?');
  const holder = db.prepare(
    'SELECT cluster_id FROM catalog_entries WHERE entry_key = ? AND cluster_id <> ?',
  );
  const statement = db.prepare(UPSERT_ENTRY_SQL);
  const tracked = trackFirstSeen(
    db,
    {
      run: (...values: SQLInputValue[]) => {
        if (holder.get(values[1] as string, values[0] as string)) return undefined;
        return statement.run(...values);
      },
    },
    removeEntry,
  );
  return {
    upsert: tracked.upsert,
    markSeen: db.prepare(
      `INSERT INTO catalog_entries_seen (cluster_id, processed_at) VALUES (?, ?)
       ON CONFLICT(cluster_id) DO UPDATE SET processed_at = excluded.processed_at`,
    ),
    remove: tracked.remove,
    addressGivenAway: prepareAddressGivenAway(db),
    publishedPath: db.prepare('SELECT path FROM catalog_entries WHERE cluster_id = ?'),
  };
}

/**
 * B969: a card published while the board number stood for the employer's name keeps that address
 * when the real name arrives.
 */
function keptAddress(
  published: string | undefined,
  next: string,
  sources: VacancyCluster['sources'],
): string {
  if (!published) return next;
  const company = /-at-(.+)-[0-9a-z]+$/.exec(published)?.[1];
  const ids = (sources ?? []).map((source) => source.sourceId ?? '');
  return company && isCodeOfOneSource(company, ids) ? published : next;
}

export function writeCatalogEntry(
  cluster: VacancyCluster,
  statements: CatalogProjectionStatements,
  // Пул считает строку до блокировки записи (B702) и передаёт готовой.
  entry = catalogEntryRowOfCluster(cluster),
): void {
  const published = statements.publishedPath.get(cluster.id) as { path: string } | undefined;
  const path = entry ? keptAddress(published?.path, entry.path, cluster.sources) : '';
  if (!entry || statements.addressGivenAway(entry.key, path, cluster.id)) {
    // An unaddressable role is intentionally absent from the public catalog,
    // but still marked as inspected so it cannot hold the backfill open.
    statements.remove.run(cluster.id);
    statements.markSeen.run(cluster.id, Date.now());
    return;
  }
  const publishedMs = Date.parse(entry.publishedAt);
  const lastSeenMs = Date.parse(entry.lastSeenAt);
  statements.upsert.runStated(
    entry.statedWorkFormat,
    entry.clusterId,
    entry.key,
    path,
    entry.title,
    entry.company,
    entry.location ?? null,
    entry.isRemote ? 1 : 0,
    entry.salaryLabel ?? null,
    entry.summary,
    JSON.stringify(entry.skills),
    entry.sourceUrl,
    entry.sourceName ?? null,
    entry.publishedAt,
    entry.lastSeenAt,
    entry.sourceCount,
    entry.status,
    entry.placeSlug ?? null,
    entry.placeLabel ?? null,
    entry.roleSlug ?? null,
    entry.roleLabel ?? null,
    Number.isFinite(publishedMs) ? publishedMs : 0,
    Number.isFinite(lastSeenMs) ? lastSeenMs : 0,
  );
  statements.markSeen.run(cluster.id, Date.now());
}
