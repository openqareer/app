import {
  CLUSTER_SIBLINGS_SQL,
  clusterSiblingsParams,
  parseClusterSiblings,
  type ClusterSibling,
} from './clusterSiblingsQuery';
import { CITY_PLACES_SCHEMA } from './cityPlacesTable';
import { citySectionsOn, inOwnCity } from './cityEntries/cityEntriesTable';
import {
  countAlsoInCity,
  inCitiesSql,
  newestAlsoInCity,
  newestInSection,
  type SectionConditions,
} from './cityEntries/cityEntriesRead';
import { withTextSalary } from './textSalary';
import { readCompanyCatalogRows } from './catalogCompanySearch';
import { warmCatalogSearch } from './catalogSearchWarmup';
import { readCompanyRows, readTitleRows } from './catalogTitleSearch';
import { parsePlaceRow, type PlaceCountRow } from './conditionPlaceCounts';
import { freshnessAnchorMs, VACANCY_POOL_INDEX_FIRST_SEEN_COLUMN } from './poolLiveness';
import { INDEX_FRESHNESS, keepingNewerDates } from './indexDates';
/** B889: сколько строк списка просматривает страница с фильтром формата и зарплаты. */
export const FACET_SCAN_CAP = 4000;

interface FacetRow {
  readonly workFormat: string | null;
  readonly salaryMonthRub: number | null;
  readonly company: string;
}

const CATALOG_ENTRY_COLUMNS = `cluster_id, entry_key, path, title, company, location, is_remote,
  salary_label, summary, skills_json, source_url, source_name,
  published_at, last_seen_at, source_count, status,
  place_slug, place_label, role_slug, role_label, published_ms, last_seen_ms`;

type FacetListRow = FacetRow & { readonly entryKey: string; readonly publishedMs: number };

const FACET_LIST_SQL = {
  columns: `catalog_entries.entry_key AS entryKey, catalog_entries.published_ms AS publishedMs,
    catalog_entries.company AS company, f.work_format AS workFormat,
    f.salary_month_rub AS salaryMonthRub`,
  joins: 'LEFT JOIN catalog_entry_facets f ON f.cluster_id = catalog_entries.cluster_id',
};

/** Условия списка раздела для страницы с фильтром; публичное правило без псевдонимов таблиц. */
function facetListWhere(
  query: CatalogEntriesQuery,
  inPlace: SectionConditions = {
    where: query.place ? ['place_slug = ?'] : [],
    params: query.place ? [query.place] : [],
  },
): { where: string[]; params: SQLInputValue[] } {
  const where = [publicCatalogEntry(), ...inPlace.where];
  const params: SQLInputValue[] = [...inPlace.params];
  if (query.role) {
    where.push('role_slug = ?');
    params.push(query.role);
  }
  if (query.after) {
    where.push('published_ms <= ? AND (published_ms < ? OR entry_key > ?)');
    params.push(query.after.publishedMs, query.after.publishedMs, query.after.key);
  }
  return { where, params };
}

/** B889: строка списка подходит под формат, «Зарплата от» и компанию (`wantedCompany` — в нижнем регистре). */
function facetRowMatches(
  row: FacetRow,
  query: CatalogEntriesQuery,
  wantedCompany: string | undefined,
): boolean {
  if (query.format && row.workFormat !== query.format) return false;
  if (
    query.salaryFrom !== undefined &&
    (row.salaryMonthRub === null || row.salaryMonthRub < query.salaryFrom)
  ) {
    return false;
  }
  return wantedCompany === undefined || row.company.toLowerCase() === wantedCompany;
}
/* eslint-disable max-lines -- pool persistence and its bounded public projection
   share one SQLite transaction boundary. */
import { readInWorker } from '../data/readInWorker';
import { nextTurn } from '../data/chunkedRows';
import { PLACEMENT_TABLES } from '../companyDirectory/placement/placementSchema';
import { CLOSED_CARDS_SCHEMA, replaceSlowClosedTrigger } from '../data/closedCardsSchema';
import { CLUSTER_SPLIT_TABLES } from '../data/clusterSplitSchema';
import { closedCardIntake } from './closedCardIntake';
import { closedCardIds, movedCardIds, notClosed } from './closedCards';
import {
  prepareAbsorbRedirects,
  type AbsorbRedirectOptions,
} from './absorbRedirects/absorbRedirects';
import { candidateReferencedClusters } from './clusterSplit';
import { createPassCursor, type PassCursor } from '../maintenance/passCursor';
import { admitOpenAge, type OpenAgeAdmission } from './atsOpenAge';
import {
  prunePoolInBatches,
  prunePoolInBatchesAsync,
  type PruneControl,
  pruneClusterKeysInBatches,
  pruneClusterKeysInBatchesAsync,
  type PruneLimits,
  type PruneReport,
} from './poolPruneBatches';
import { refusedIntake, type IntakeRefusal } from './expiredPurgeCards';
import { markHoldersSeen } from './holderSeen';
import { readDiskCapacity } from './diskCapacity';
import {
  CATALOG_TEXT_HIDDEN_TABLE_SQL,
  catalogEntriesTotalSql,
  readCatalogTextMarks,
  prepareTextArrival,
  publicCatalogEntrySql,
  unhideCatalogText,
} from './catalogTextHidden';
import { clustersWithArrivedExcerpt } from './catalogTextRecord';
import { freeSpaceCritical, hasWriteRoomMb } from './diskGuard';
import { matchMoveHoldsFill } from './matchMoveGate';
import { createWalGate } from './textFillGuard';
import { VACANCY_POOL_GONE_TABLE } from './expiredPurgeSchema';
import {
  FEED_RELISTED_TABLE,
  noteRelistChecks,
  relistCandidates,
  type RelistAnswers,
} from './feedRelisting';
import {
  CATALOG_ENTRIES_TOTAL_TABLE,
  CATALOG_LISTINGS_TABLE,
  CATALOG_TOTALS_TABLE,
} from './catalogTotalsTable';
import { expireClusterSources } from './clusterExpiry';
import { CLUSTER_TEXT_PENDING_TABLE } from './clusterTextPendingTable';
import { HH_STUB_TEXT_CHARS, hhCutTextSql } from './hhStubText';
import { createHostChallengePauses, type HostChallengePauses } from './hostChallengePause';
import {
  DETAIL_TEXT_PRIORITY_TABLE,
  peekDetailTextPriority,
  requestDetailTextPriority,
  settleDetailTextPriority,
  sourcesWithDetailTextPriority,
} from './detailTextPriority';
import {
  dueSelectionLiveness,
  markSelectionLivenessChecked,
  markSelectionLivenessTried,
  recentlyTried,
  closedSelection,
  closedSelectionOffLoop,
  recentlyChecked,
  requestSelectionLiveness,
  type SelectionPlaces,
  SELECTION_LIVENESS_TABLE,
} from './selectionLiveness';
import { markTextAbsent } from './textAbsent';
import { logGoneEvidence } from './goneEvidence';
import { listPageMode, noteListPage } from './listPageStore';
import { ABSENT_QUEUE_TABLE, confirmsAbsence, queueAbsent, rememberControls } from './absentCards';
import {
  CONFIRMED_GONE_INSERT_SQL,
  CONFIRMED_GONE_TABLES,
  emptiedCardState,
  type CloseCardResult,
} from './closeEmptiedCards';
import { archiveCatalogCard } from '../seo/catalogArchive';
import {
  HH_TEXT_PRIORITY_MAX_IDS,
  HH_TEXT_PRIORITY_TABLE,
  prepareFreshHhText,
} from './hhTextPriorityTable';
import { loadRoleTextPage, type HhRoleTextPage, type HhTextRoleTarget } from './hhTextRolePosition';
import { normalizeSalaryLabel } from './catalogCopy';
import { readUnclusteredPoolPage, type UnclusteredPoolPage } from './unclusteredPoolPage';
import {
  createUnclusteredCatchUpCursor,
  type UnclusteredCatchUpCursor,
} from './unclusteredCatchUpCursor';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { DatabaseSync, type SQLInputValue, type StatementSync } from 'node:sqlite';
import {
  forgetCatalogFirstSeen,
  prepareCatalogProjectionStatements,
  writeCatalogEntry,
} from './catalogEntryWriter';
import type { UnifiedVacancy, VacancyCluster } from '../domain/unifiedVacancy';
import {
  MIGRATION_23,
  VACANCY_CLUSTERS_TABLE,
  VACANCY_POOL_EXPIRED_AT_COLUMN,
  VACANCY_CLUSTER_INPUT_TABLE,
  VACANCY_CATALOG_ENTRIES_TABLE,
  VACANCY_CLUSTER_KEYS_TABLE,
  VACANCY_CLUSTER_REPRESENTATIVE_COLUMN,
  VACANCY_POOL_INDEX_TABLE,
  VACANCY_SOURCE_OBSERVATIONS_COLUMN,
  VACANCY_SOURCE_SYNC_REQUESTED_AT_COLUMN,
  VACANCY_SOURCE_SYNC_STARTED_AT_COLUMN,
  MIGRATION_35,
} from '../data/sqliteSchema';
import {
  VACANCY_POOL_TEXT_TABLE,
  poolPayload,
  packPayload,
  poolTextPack,
  poolTextWriter,
  registerPoolText,
  rowPayload,
} from './poolText';
import { unchangedRowMarker } from './unchangedRows';
import { withHeldWorkFormats } from './hhWorkFormatSwitch';
import type { StatedWorkFormat } from '../../shared/workFormat';
import {
  createTextNeedFill,
  type TextNeedSlice,
  needsFullText,
  prepareTextNeedReinstate,
  prepareTextNeedSync,
  TEXT_NEED_TABLE,
  hasTextNeed,
  readSourcesNeedingText,
} from './textNeedQueue';
import { noteWriteBusy } from './syncStages';
import {
  ensureTextCheckMarks,
  MARK_RULE_VERSION,
  markSigSql,
  prepareMarkWriter,
} from './textCheckMarks';
import { MATCH_ORDER_SCHEMA } from './vacancyMatchIndex';
import { OverCapTokens } from './overCapTokens';
import { VacancyMatchReader, type MatchRowReader, type ReadIntent } from './vacancyMatchReader';
import { matchPayload, matchRowMissing, hasPoolRecord } from './matchRowTable';
import { parseVacancy } from './parseVacancy';
import { matchRowWriter } from './matchRowWriter';
import { buildSemanticMatchQuery } from './semanticMatchQuery';
import { isMatchFactsReady } from './matchFactsTable';
import { isMatchLeadReady } from './matchLeadTable';
import {
  storedHhSampleByRole,
  storedHhSampleByText,
  type StoredHhSampleQuery,
} from './storedHhSampleQuery';
import {
  campaignLevelWindow,
  campaignLevelFloor,
  candidateRoleFunctionCodes,
} from './titleParse/candidateRoleFunctions';
import { LEVEL_RANK } from './levelMatcher';
import { HH_SEARCH_SOURCE_ID } from './hhSearchState';
import { mergeHhVacancySnapshot } from './hhVacancySnapshot';
import { isDetailTextSource } from './detailTextSources';
import { mergeWorkdaySnapshot } from './workdayDescriptions';
import type { SourceObservations } from './sourceHealthVerdict';
import type { CandidateMatchProfile } from './vacancyMatcher';
import type { FunctionCode } from '../../shared/roleTaxonomy';
import {
  clusterProjectionOf,
  DEFAULT_MATCH_CANDIDATE_LIMIT,
  SEMANTIC_MATCH_CANDIDATE_LIMIT,
  extractMatchTerms,
  freshnessWindow,
  normalizeQuery,
  parseMs,
  searchTextOf,
  type FreshnessWindow,
  type MatchCandidateQueryOptions,
  type VacancyPoolPage,
  type VacancyPoolQuery,
} from './vacancyPoolQuery';
import type {
  CatalogChipQuery,
  CatalogTotalsRow,
  MergeSliceResult,
  SliceWriteOptions,
  StoredSourceState,
  SourceStateStamp,
  ListedCounts,
  VacancyLink,
  VacancyPoolStore,
  ClusterMerge,
} from './vacancyPoolStore';
import {
  catalogEntryRowOfCluster,
  type CatalogEntriesPage,
  type CatalogEntriesQuery,
  type CatalogEntryRow,
} from './vacancyCatalogProjection';
import { withFacetFormats } from './catalogEntryFormats';
import { roleLabelFromTitle, type CatalogListingSummary } from './vacancyCatalogFacets';
import {
  companyMatchName,
  companyNameTokens,
  parseRepresentative,
  serializeRepresentative,
  sourceMemberKey,
  type ClusterKey,
  type ClusterRepresentative,
  type VacancyClusterLookup,
} from './vacancyDeduplicator';
import {
  clusterKeyDiff,
  prepareClusterWrite,
  type ClusterKeyDiff,
  type PreparedCluster,
} from './clusterWritePreparation';
import { applySqliteBusyTimeout } from '../data/sqliteBusyTimeout';
import type { SalaryStats } from './catalogSalaryStats';
import { readCatalogSalaryStats } from './catalogSalaryStatsStore';
import { readCatalogSectionFacts, type SectionFacts } from './catalogSectionFacts';
import { readCatalogChipCounts, readCatalogChipKeys } from './catalogChipStore';
import { createClosedClusterCheck } from './clusterOpenRecord';
import type { ChipCounts } from './catalogChips';
import { extractSkillsFromText } from '../connectors/telegramChannelParser';
import { mapYielding } from './mapYielding';
import { placeDisplayName } from './catalogPlaceName';
import { CLOSED_SELECTION_TTL_MS, memoizeClosedSelection } from './closedSelectionMemo';
import { CATALOG_LISTINGS_SQL, type CatalogListingRow } from './catalogListingsSql';
import { countCatalogListingsInWindows } from './catalogListingWindows';

const CATALOG_TOTALS_SLICE_ROWS = 20_000;
const CATALOG_ACTIVE_SLICE_SQL = `SELECT count(*) AS seen, max(rowid) AS last,
              coalesce(sum(json_extract(cluster_json, '$.status') = 'active'), 0) AS active
         FROM (SELECT rowid, cluster_json FROM vacancy_clusters
                WHERE rowid > ? ORDER BY rowid LIMIT ?)`;
interface ActiveSliceRow {
  readonly seen: number;
  readonly last: number | null;
  readonly active: number;
}
export const TEXT_BACKFILL_MIN_ROOM_MB = 7 * 1024;
const TEXT_SCANS_TURN_MS = 25;
/** Открытый каталог; при `OPENQAREER_HIDE_NO_TEXT=on` без скрытых «без текста» (B891). Читается при каждом запросе. */
const publicCatalogEntry = (): string => publicCatalogEntrySql();
const CATALOG_TOTALS_SLICE_PAUSE_MS = 50;
/** Prod 19.11: the coldest selection seen took 45 s; the snapshot waits, no request does. */
const SNAPSHOT_READ_TIMEOUT_MS = 120_000;
/** B702: snapshot builds wait for a place of the reader instead of failing at once. */
const SNAPSHOT_BUSY_WAIT = { waitMs: 60_000, maxWaiting: 32 } as const;
const SCREEN_MAIN: ReadIntent = { background: false, kind: 'main' };
/** B940: the server is short of memory, so the background reader does not stay between passes. */
const BACKGROUND_READER_IDLE_MS = 2 * 60_000;

export interface CatalogTotalsSliceOptions {
  /** B878: окно счёта на файловой базе, в потоке чтения. */
  readonly workerSliceRows?: number;
  readonly sliceRows?: number;
  readonly pause?: () => Promise<void>;
  readonly computedAt?: string;
}

interface VacancyRow {
  payload: string;
  textPack?: Uint8Array | null;
}

interface SourceStateRow {
  source_id: string;
  last_sync_at: string | null;
  last_status: string | null;
  last_error_message: string | null;
  items_found_total: number;
  items_active_total: number;
  observations: string | null;
  sync_requested_at: string | null;
  sync_started_at: string | null;
}

interface CatalogEntrySqlRow {
  cluster_id: string;
  entry_key: string;
  path: string;
  title: string;
  company: string;
  location: string | null;
  is_remote: number;
  salary_label: string | null;
  summary: string;
  skills_json: string;
  source_url: string;
  source_name: string | null;
  published_at: string;
  last_seen_at: string;
  source_count: number;
  status: 'active' | 'archived';
  place_slug: string | null;
  place_label: string | null;
  role_slug: string | null;
  role_label: string | null;
  published_ms: number;
  last_seen_ms: number;
}

/** 03.11: a sibling process holding an older reading ledger never overwrites a newer one. */
const OBSERVATIONS_NEWER_WINS = `CASE
  WHEN excluded.observations IS NULL THEN vacancy_source_state.observations
  WHEN vacancy_source_state.observations IS NULL THEN excluded.observations
  WHEN coalesce(json_extract(excluded.observations, '$.lastReadingAt'), '')
    >= coalesce(json_extract(vacancy_source_state.observations, '$.lastReadingAt'), '')
  THEN excluded.observations
  ELSE vacancy_source_state.observations
END`;

const SOURCE_STATUSES = new Set(['healthy', 'degraded', 'error']);

/** Сколько строк дочитывается из `payload` за один шаг фонового прохода. */
export const BACKFILL_CHUNK = 2_000;
/** Окно `rowid` одного шага дочитывания после готовности (B649-2). */
export const BACKFILL_WINDOW_ROWS = 5_000;

interface BackfillRow {
  rowid: number;
  id: string;
  source_id: string;
  payload: string;
  expired_at: string | null;
}
/** Public catalog projection is intentionally smaller than the legacy index pass. */
export const CATALOG_BACKFILL_CHUNK = 100;

/** Дальше этого корзина ключа не считается: сторона и так «большая» (B230). */
const BUCKET_SIZE_CAP = 2_000;
/** Во сколько раз большая сторона пары ещё читается целиком, а не точечно. */
const COMPARABLE_BUCKET_RATIO = 8;

/** Живые строки индекса: похороненная запись из пула не отдаётся (B200 срез 2). */
const ALIVE = 'i.expired = 0';
/** B761: срез до этого числа записей считается без потока чтения. */
export const SYNC_SLICE_LIMIT = 24;
const FRESH = `${ALIVE} AND i.published_ms BETWEEN ? AND ?`;
const SOURCE_LINKS = `SELECT i.id, i.url FROM vacancy_pool_index i WHERE i.source_id = ? AND ${ALIVE}`;
/** Запись целиком по живой строке индекса. */
const PAYLOAD_OF = `SELECT ${poolPayload('p')} AS payload FROM vacancy_pool_index i JOIN vacancy_pool p ON p.id = i.id`;

/**
 * Наблюдения лежат одним JSON-значением, как `payload` у самой вакансии.
 * Запись, которую не удалось прочитать, наблюдением не считается: обнулённая
 * живость честнее наполовину разобранной (B200).
 */
function parseObservations(raw: string | null): SourceObservations | undefined {
  if (!raw) return undefined;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return undefined;
    return parsed as SourceObservations;
  } catch {
    return undefined;
  }
}

function flag(value: boolean | undefined): number | null {
  return value === undefined ? null : value ? 1 : 0;
}

/**
 * B642: запись, которой нет в полном чтении источника, снимается сразу. Каждое
 * такое снятие идёт в журнал со ссылкой, чтобы удаления проверялись выборкой.
 */
function logAbsentRemoved(
  sourceId: string,
  rows: readonly { id: string; url: string | null }[],
): void {
  for (const row of rows) {
    console.info(
      JSON.stringify({ event: 'pool_absent_removed', sourceId, id: row.id, url: row.url ?? '' }),
    );
  }
}

function yieldToEventLoop(): Promise<void> {
  return new Promise((resolve) => setImmediate(resolve));
}

/**
 * Строка индекса записи (B221). Считается один раз при записи — теми же
 * функциями, которыми пул в памяти отвечает на запросы, чтобы обе реализации
 * не разошлись.
 */
function indexColumns(vacancy: UnifiedVacancy, sourceId: string): SQLInputValue[] {
  return [
    vacancy.id,
    sourceId,
    freshnessAnchorMs(vacancy) ?? null,
    parseMs(vacancy.provenance.observedAt) ?? null,
    vacancy.status === 'active' ? 1 : 0,
    flag(vacancy.isRemote),
    typeof vacancy.url === 'string' ? vacancy.url : '',
    searchTextOf(vacancy),
  ];
}

function semanticDateColumns(vacancy: UnifiedVacancy): SQLInputValue[] {
  return [vacancy.id, freshnessAnchorMs(vacancy) ?? null, flag(vacancy.isRemote)];
}

/**
 * The vacancy pool on disk. Opens its own connection to the same file the
 * candidate store uses, the way the auth service does, so the tables are
 * created by the process that actually owns the pool (B164).
 *
 * Since B221 the engine reads the pool from here instead of a copy in the
 * heap: counts, pages and point lookups are SQL, and memory follows the size
 * of a request rather than the size of the pool.
 */
/**
 * Порция записи пула (PRB-043 срез 2). Контракт обслуживателя B230: ни одна
 * транзакция не держит write-lock дольше секунды, иначе HTTP-процесс ждёт
 * его на входе кандидата. Замер на проде 2026-09-21 (`pool-slice-written`,
 * Indeed, 7 292 строки): 250 строк — до 1 196 мс, около 5 мс на строку;
 * локальный бенч давал 0,3 мс и не считается. 100 строк — с запасом вдвое.
 */
export const DEFAULT_POOL_WRITE_CHUNK = 100;
/** Площадок на один запрос состояний по списку — ниже предела параметров SQLite. */
const SOURCE_STATE_ID_CHUNK = 500;
/**
 * PRB-041 (prod 03.11): a 100-row hh upsert held the write lock 21 s and the web process
 * waited 15 s for it. A transaction commits once it has worked this long, so a web write
 * waits about this much, not a whole chunk.
 */
export const DEFAULT_POOL_WRITE_BUDGET_MS = 100;

export type PoolWriteEvent =
  | {
      readonly kind: 'transaction';
      readonly operation: 'upsert' | 'remove';
      readonly sourceId: string;
      readonly rows: number;
      readonly durationMs: number;
      /** Part of `durationMs` spent waiting for another writer before the work began. */
      readonly lockWaitMs: number;
    }
  | {
      readonly kind: 'slice';
      readonly operation: 'replace' | 'merge';
      readonly sourceId: string;
      readonly upserted: number;
      /** Из них без перезаписи: только отметка «видели» (B901). */
      readonly unchanged: number;
      /** B954: переписаны только из-за формата работы, названного площадкой. */
      readonly formatOnly: number;
      readonly removed: number;
      readonly transactions: number;
      readonly maxTransactionMs: number;
      readonly totalMs: number;
    }
  | ({ readonly kind: 'prune' } & PruneReport);

export interface SqliteVacancyPoolStoreOptions {
  readonly databasePath: string;
  /** B878: места меньше порога; по умолчанию — по свободному месту рядом с базой. */
  readonly diskCritical?: () => boolean;
  /** Откат B901: переписывать и неизменившиеся записи. */
  readonly rewriteUnchanged?: boolean;
  readonly matchReader?: MatchRowReader;
  /** Подставной читатель фоновых расчётов (B940) для тестов. */
  readonly backgroundMatchReader?: MatchRowReader;
  /** Строк на одну транзакцию записи среза; по умолчанию `DEFAULT_POOL_WRITE_CHUNK`. */
  readonly writeChunkSize?: number;
  /** Работы на одну транзакцию записи среза; по умолчанию `DEFAULT_POOL_WRITE_BUDGET_MS`. */
  readonly writeBudgetMs?: number;
  /** Ожидание между транзакциями записи кластеров; нужно только фоновому писателю. */
  readonly clusterWritePause?: () => void;
  /** B959: переход с адреса карточки, поглощённой сведением; по умолчанию выключено. */
  readonly absorbRedirects?: AbsorbRedirectOptions;
  /** Свидетель каждой транзакции записи и итога замены среза — для журнала обслуживателя. */
  readonly onWrite?: (event: PoolWriteEvent) => void;
  /** Подбор по смыслу вместо LIKE по описанию (B267 S3); по умолчанию старое поведение. */
  readonly matchMode?: 'legacy' | 'semantic';
  /** B702: `false` — прежний запрос и при полной таблице руководящих вакансий. */
  readonly matchLead?: boolean;
  /** Потолок корзины токена (B230/B761); по умолчанию `BUCKET_SIZE_CAP`, меньше — в тестах. */
  readonly bucketSizeCap?: number;
  /** Часы для памяти о токенах за потолком (B761); по умолчанию `Date.now`. */
  readonly now?: () => number;
}

// Importing the path helper here would make the table's SQL shape leak into
// the route. The values are already validated slugs from the same helper that
// created the projection, so constructing the route is safe.
function listingSummaryOf(row: CatalogListingRow): CatalogListingSummary {
  const path = row.role_slug
    ? `/vacancies/${row.place_slug}/${row.role_slug}`
    : `/vacancies/${row.place_slug}`;
  return {
    place: row.place_slug,
    placeLabel: placeDisplayName(row.place_slug, row.place_label),
    ...(row.role_slug
      ? {
          role: row.role_slug,
          // Rows projected before B535 stored a label rebuilt from the
          // transliterated slug («Programmist 1c»): read it from a title.
          roleLabel: row.role_title
            ? roleLabelFromTitle(row.role_title)
            : (row.role_label ?? row.role_slug),
        }
      : {}),
    path,
    count: row.count,
    ...(row.main_count === undefined ? {} : { mainCount: row.main_count }),
  };
}

/** Строк индекса за вызов при поиске снятых hh-записей с живым кластером (B641). */
/**
 * B761: окно строк индекса на один кусок обхода снятых hh и предел куска по времени. На
 * медленном диске окно в 20 000 широких строк держало цикл секунды каждые 12 с.
 */
const EXPIRED_HH_CLUSTER_WINDOW = 1_000;
const EXPIRED_HH_CLUSTER_MAX_WINDOWS = 20;
const EXPIRED_HH_CLUSTER_BUDGET_MS = 100;

/** B641: the worker polls pending requests every 5 s; a covering partial index skips observations. */
const SOURCE_SYNC_REQUESTED_INDEX = `CREATE INDEX IF NOT EXISTS vacancy_source_state_requested
  ON vacancy_source_state (source_id, sync_requested_at, sync_started_at)
  WHERE sync_requested_at IS NOT NULL`;

export const SOURCE_STATE_STAMPS_SQL = `SELECT source_id, last_sync_at, last_status
  FROM vacancy_source_state WHERE source_id > ? ORDER BY source_id LIMIT ?`;

export class SqliteVacancyPoolStore implements VacancyPoolStore {
  private readonly database: DatabaseSync;
  private readonly databasePath: string;
  private readonly diskCritical: () => boolean;
  private readonly rewriteUnchanged: boolean;
  private readonly fillWalGate = createWalGate();
  /** Newest `stored_at` this process gave each source (see nextSliceTimestamp). */
  private readonly lastSliceAt = new Map<string, number>();
  private matchReader?: MatchRowReader;
  /**
   * Prod 19.11: one candidate's selection read 2.5 GB of pages, 20-45 s on a cold cache. It has its
   * own reader with a budget that lets it finish; the snapshot, not the HTTP request, waits for it.
   */
  private snapshotReader?: MatchRowReader;
  /** B940: one for the whole process; started by the first background build. */
  private backgroundReader?: MatchRowReader;
  private readonly hhTextTargetNoted = new Map<string, { key: string; ms: number }>();
  private readonly writeChunkSize: number;
  private readonly writeBudgetMs: number;
  private readonly clusterWritePause: (() => void) | undefined;
  private readonly absorbRedirects: AbsorbRedirectOptions | undefined;
  private readonly onWrite?: (event: PoolWriteEvent) => void;
  /** Окно rowid для снятия кластеров со снятых строк hh (B641). */
  private expiredHhClusterCursor = 0;
  readonly matchMode: 'legacy' | 'semantic';
  /** Докуда дошёл фоновый проход по `rowid`: каждый шаг начинает с него, а не с начала таблицы. */
  private backfillCursor = 0;
  private backfillWindowCursor = 0;
  /** Докуда дошёл bounded materialized-catalog pass. */
  private catalogBackfillCursor = 0;
  /** Completion is durable and makes later timer ticks pure no-ops. */
  private catalogBackfillComplete = false;
  /** Докуда дошло заполнение `vacancy_cluster_keys` по старым кластерам (B230). */
  private clusterKeysBackfillCursor = 0;
  private clusterKeysBackfillComplete = false;
  /** Раз увидели строку в `vacancy_semantic` — считаем таблицу наполненной насовсем:
   * обслуживатель её не опустошает, а лишний запрос на каждого кандидата не нужен. */
  private semanticTableSeenReady = false;
  private matchFactsSeen = false;
  private matchLeadSeen = false;
  private readonly matchLead: boolean;
  /** Докуда дошло обогащение управленческими навыками по описаниям (B307). */
  private descriptionSkillsCursor = 0;
  /** Позиция прохода очистки сирот (B535): сначала кластеры, потом карточки. */
  /** Курсор прохода записей без кластера (B763), как у сирот — в памяти процесса. */
  private unclusteredCursor: UnclusteredCatchUpCursor | undefined;
  private readonly bucketSizeCap: number;
  private orphanState: PassCursor<OrphanCursor> | undefined;
  private closedCluster?: (clusterId: string) => boolean;
  private orphanCursor: OrphanCursor = {
    phase: 'clusters',
    rowid: 0,
  };
  private overCapTokensCache?: OverCapTokens;

  private get overCapTokens(): OverCapTokens {
    this.overCapTokensCache ??= new OverCapTokens(this.database);
    return this.overCapTokensCache;
  }
  /** B702: снятые записи подборки читаются вне веб-потока, ответ живёт минуту. */
  private readonly closedSelectionMemo = memoizeClosedSelection(
    () => closedSelectionOffLoop(this.database),
    { ttlMs: CLOSED_SELECTION_TTL_MS },
  );
  private readonly clock: () => number;

  constructor(options: SqliteVacancyPoolStoreOptions) {
    this.matchReader = options.matchReader;
    this.backgroundReader = options.backgroundMatchReader;
    const { writeChunkSize = DEFAULT_POOL_WRITE_CHUNK, writeBudgetMs } = options;
    this.writeChunkSize = Math.max(1, Math.floor(writeChunkSize));
    this.writeBudgetMs = Math.max(0, writeBudgetMs ?? DEFAULT_POOL_WRITE_BUDGET_MS);
    this.clusterWritePause = options.clusterWritePause;
    this.absorbRedirects = options.absorbRedirects;
    this.onWrite = options.onWrite;
    [this.matchMode, this.matchLead] = [options.matchMode ?? 'legacy', options.matchLead ?? true];
    this.bucketSizeCap = Math.max(1, Math.floor(options.bucketSizeCap ?? BUCKET_SIZE_CAP));
    this.clock = options.now ?? Date.now;
    if (options.databasePath !== ':memory:')
      mkdirSync(dirname(options.databasePath), { recursive: true });
    this.databasePath = options.databasePath;
    this.diskCritical = options.diskCritical ?? (() => freeSpaceCritical(this.database));
    this.rewriteUnchanged =
      options.rewriteUnchanged ?? process.env.OPENQAREER_POOL_REWRITE_UNCHANGED === 'on';
    this.database = new DatabaseSync(options.databasePath);
    this.database.exec('PRAGMA journal_mode = WAL;');
    applySqliteBusyTimeout(this.database);
    this.database.exec('PRAGMA foreign_keys = ON;');
    this.database.exec(MIGRATION_23);
    this.ensureSourceStateColumns();
    this.ensureColumn('vacancy_pool', 'expired_at', VACANCY_POOL_EXPIRED_AT_COLUMN);
    this.database.exec(VACANCY_POOL_TEXT_TABLE);
    registerPoolText(this.database);
    this.ensurePoolIndex();
    // Match LIMIT must stop in index order; CASE remote sorting previously
    // joined and sorted the entire fresh pool, including every wide payload.
    this.database.exec(MATCH_ORDER_SCHEMA);
    this.database.exec(VACANCY_CLUSTER_INPUT_TABLE);
    this.database.exec(VACANCY_POOL_GONE_TABLE + CONFIRMED_GONE_TABLES);
    this.database.exec(ABSENT_QUEUE_TABLE + FEED_RELISTED_TABLE);
    this.database.exec(VACANCY_CLUSTERS_TABLE + VACANCY_CATALOG_ENTRIES_TABLE);
    this.database.exec(CATALOG_TEXT_HIDDEN_TABLE_SQL);
    this.database.exec(CATALOG_TOTALS_TABLE + CATALOG_LISTINGS_TABLE + CATALOG_ENTRIES_TOTAL_TABLE);
    this.database.exec(
      HH_TEXT_PRIORITY_TABLE +
        DETAIL_TEXT_PRIORITY_TABLE +
        CLUSTER_TEXT_PENDING_TABLE +
        SELECTION_LIVENESS_TABLE,
    );
    this.database.exec(
      VACANCY_CLUSTER_KEYS_TABLE + PLACEMENT_TABLES + CLUSTER_SPLIT_TABLES + CLOSED_CARDS_SCHEMA,
    );
    replaceSlowClosedTrigger(this.database);
    this.database.exec(CITY_PLACES_SCHEMA);
    // `vacancy_semantic` (B267 S2/S3): тот же файл наполняет обслуживатель,
    // но собственное соединение пула должно видеть таблицу и вне прод-файла
    // (например, `:memory:` в тестах, где второго соединения не будет).
    this.database.exec(MIGRATION_35);
    this.ensureColumn('vacancy_clusters', 'representative', VACANCY_CLUSTER_REPRESENTATIVE_COLUMN);
    this.readBackfillStates();
  }

  /** Где остановились дозаполнения ключей склеек и витрины каталога. */
  private readBackfillStates(): void {
    const keysState = this.database
      .prepare('SELECT cursor_rowid, completed FROM cluster_keys_backfill_state WHERE id = 1')
      .get() as { cursor_rowid: number; completed: number } | undefined;
    this.clusterKeysBackfillComplete = keysState?.completed === 1;
    this.clusterKeysBackfillCursor = keysState?.cursor_rowid ?? 0;
    const projectionState = this.database
      .prepare('SELECT cursor_rowid, completed FROM catalog_projection_state WHERE id = 1')
      .get() as { cursor_rowid: number; completed: number } | undefined;
    this.catalogBackfillComplete = projectionState?.completed === 1;
    this.catalogBackfillCursor = projectionState?.cursor_rowid ?? 0;
  }

  /**
   * Достраивает колонку на базе, созданной раньше неё. `MIGRATION_23` обязан
   * оставаться идемпотентным, а `ADD COLUMN IF NOT EXISTS` в SQLite нет —
   * поэтому наличие колонки проверяется явно.
   */
  /** Индекс пула и его поздние колонки (B221, B642). */
  private ensurePoolIndex(): void {
    this.database.exec(`${VACANCY_POOL_INDEX_TABLE};${SOURCE_SYNC_REQUESTED_INDEX};`);
    this.ensureColumn('vacancy_pool_index', 'first_seen_ms', VACANCY_POOL_INDEX_FIRST_SEEN_COLUMN);
    this.database.exec(TEXT_NEED_TABLE);
  }

  private ensureSourceStateColumns(): void {
    this.ensureColumn('vacancy_source_state', 'observations', VACANCY_SOURCE_OBSERVATIONS_COLUMN);
    this.ensureColumn(
      'vacancy_source_state',
      'sync_requested_at',
      VACANCY_SOURCE_SYNC_REQUESTED_AT_COLUMN,
    );
    this.ensureColumn(
      'vacancy_source_state',
      'sync_started_at',
      VACANCY_SOURCE_SYNC_STARTED_AT_COLUMN,
    );
  }

  private ensureColumn(table: string, column: string, ddl: string): void {
    const columns = this.database.prepare(`PRAGMA table_info(${table})`).all() as unknown as Array<{
      name: string;
    }>;
    if (columns.some((existing) => existing.name === column)) return;
    this.database.exec(ddl);
  }

  /**
   * Сколько записей ещё без строки индекса: сделанные до B221. Ноль — база
   * готова отвечать на запросы целиком.
   */
  pendingBackfill(): number {
    const row = this.database
      .prepare(
        `SELECT count(*) AS n FROM vacancy_pool p
          WHERE (NOT EXISTS (SELECT 1 FROM vacancy_pool_index i WHERE i.id = p.id)
               OR ${matchRowMissing('p.id')})`,
      )
      .get() as { n: number };
    return row.n;
  }

  /**
   * Один шаг дочитывания: разбирает `payload` у порции записей без строки
   * индекса и заводит её. Возвращает, сколько строк обработано; ноль — всё
   * готово. Идёт порциями, чтобы вызывающий мог уступать цикл событий между
   * шагами: на проде это 170 000 строк, и целиком они заняли бы окно проверки
   * здоровья.
   */
  backfillStep(chunk: number = BACKFILL_CHUNK): number {
    // Курсор по `rowid`: без него каждый шаг заново перебирал бы уже
    // проиндексированные строки, и проход был бы квадратным.
    const rows = this.database
      .prepare(
        `SELECT p.rowid AS rowid, p.id, p.source_id, ${poolPayload('p')} AS payload, p.expired_at
           FROM vacancy_pool p
          WHERE p.rowid > ?
            AND (NOT EXISTS (SELECT 1 FROM vacancy_pool_index i WHERE i.id = p.id)
               OR ${matchRowMissing('p.id')})
          ORDER BY p.rowid LIMIT ?`,
      )
      .all(this.backfillCursor, chunk) as unknown as BackfillRow[];
    if (rows.length === 0) {
      this.backfillCursor = 0;
      return 0;
    }
    this.backfillRows(rows);
    this.backfillCursor = rows[rows.length - 1]!.rowid;
    return rows.length;
  }

  private backfillRows(rows: readonly BackfillRow[]): void {
    const insert = this.prepareIndexUpsert();
    const textNeed = prepareTextNeedSync(this.database);
    const projection = matchRowWriter(this.database);
    const hasIndexRow = this.database.prepare('SELECT 1 FROM vacancy_pool_index WHERE id = ?');
    const remove = this.database.prepare('DELETE FROM vacancy_pool WHERE id = ?');
    this.inTransaction(() => {
      for (const row of rows) {
        // Строка, которую нельзя прочитать или проиндексировать, вакансией не
        // является — раньше её молча пропускал `restore`, теперь она уходит из
        // базы. Ключ индекса — ключ строки, а не поле из текста: иначе строка,
        // чей текст называет другой идентификатор, оставалась бы без индекса
        // навсегда, и проход не кончался бы.
        const vacancy = parseVacancy(row.payload);
        if (!vacancy) {
          remove.run(row.id);
          continue;
        }
        const projected = { ...vacancy, id: row.id };
        // Строка индекса с выката 1 уже есть: переписывать её целиком (и все
        // её индексы) впятеро дороже, чем добавить одну проекцию.
        if (hasIndexRow.get(row.id) === undefined) {
          // Любая другая ошибка — не повод тихо удалять строку: она всплывает
          // в лог старта, а проход повторится на следующем запуске.
          insert.run(...indexColumns(projected, row.source_id), row.expired_at === null ? 0 : 1);
          textNeed(projected, row.source_id);
        }
        // После индекса: его триггер заводит строку фактов, проекция дописывает в неё место.
        projection(row.id, clusterProjectionOf(projected));
      }
    });
  }

  /**
   * Шаг дочитывания по окну `rowid` (B649-2): `backfillStep` искал первую
   * недочитанную строку и на пуле, где дочитывать нечего, проходил его весь
   * одним запросом (172 с на проде 12.11). Окно ограничивает и чтение.
   */
  backfillWindowStep(
    windowRows: number = BACKFILL_WINDOW_ROWS,
    fromCursor?: number,
  ): { done: boolean; cursor: number } {
    const from = fromCursor ?? this.backfillWindowCursor;
    const upper = from + windowRows;
    const rows = this.database
      .prepare(
        `SELECT p.rowid AS rowid, p.id, p.source_id, ${poolPayload('p')} AS payload, p.expired_at
           FROM vacancy_pool p
          WHERE p.rowid > ? AND p.rowid <= ?
            AND (NOT EXISTS (SELECT 1 FROM vacancy_pool_index i WHERE i.id = p.id)
               OR ${matchRowMissing('p.id')})
          ORDER BY p.rowid`,
      )
      .all(from, upper) as unknown as BackfillRow[];
    if (rows.length > 0) this.backfillRows(rows);
    const max = (
      this.database.prepare('SELECT coalesce(max(rowid), 0) AS n FROM vacancy_pool').get() as {
        n: number;
      }
    ).n;
    const done = upper >= max;
    this.backfillWindowCursor = done ? 0 : upper;
    return { done, cursor: this.backfillWindowCursor };
  }

  private readVacancies(sql: string, params: SQLInputValue[]): UnifiedVacancy[] {
    const statement = this.database.prepare(sql);
    const vacancies: UnifiedVacancy[] = [];
    for (const row of statement.iterate(...params) as IterableIterator<VacancyRow>) {
      const parsed = parseVacancy(rowPayload(row));
      // A row we cannot read back is not a vacancy we may serve: dropping it
      // keeps the pool honest instead of surfacing a half-decoded card.
      if (parsed) vacancies.push(parsed);
    }
    return vacancies;
  }

  loadVacancies(window?: FreshnessWindow): UnifiedVacancy[] {
    return window
      ? this.readVacancies(`${PAYLOAD_OF} WHERE ${FRESH}`, [window.fromMs, window.toMs])
      : this.readVacancies(`${PAYLOAD_OF} WHERE ${ALIVE}`, []);
  }

  /**
   * Вход сведения по одной записи из узкой таблицы индекса — без join с
   * `vacancy_pool` и без полных текстов. Курсор базы остаётся открытым, пока
   * сведение идёт и уступает цикл событий; в куче в каждый момент — одна
   * проекция сверх того, что держит само сведение.
   */
  *iterateClusterInput(window: FreshnessWindow): IterableIterator<UnifiedVacancy> {
    const statement = this.database.prepare(
      `SELECT ${matchPayload('i.id')} AS payload FROM vacancy_pool_index i
        WHERE ${FRESH}`,
    );
    for (const row of statement.iterate(
      window.fromMs,
      window.toMs,
    ) as IterableIterator<VacancyRow>) {
      const parsed = parseVacancy(row.payload);
      if (parsed) yield parsed;
    }
  }

  getVacancy(id: string): UnifiedVacancy | undefined {
    return this.readVacancies(`${PAYLOAD_OF} WHERE i.id = ? AND ${ALIVE}`, [id])[0];
  }

  /** Снятая запись не пропадает — нужна только для ключа `member` (B247 S5). */
  getVacancyIncludingExpired(id: string): UnifiedVacancy | undefined {
    return (
      this.readVacancies(`${PAYLOAD_OF} WHERE i.id = ?`, [id])[0] ??
      // B878: вычищенная снятая вакансия — карточка без текста.
      this.readVacancies('SELECT record AS payload FROM vacancy_pool_gone WHERE id = ?', [id])[0]
    );
  }

  /** B891: снятые записи из улова официальной ленты, чью страницу пора спросить. */
  relistCandidates(vacancies: readonly UnifiedVacancy[]): readonly UnifiedVacancy[] {
    return relistCandidates(this.database, vacancies, this.clock());
  }

  /** B891: вернуть открывшиеся, остальные спросить позже. */
  settleRelisting(answers: RelistAnswers): number {
    noteRelistChecks(this.database, answers, this.clock());
    return this.reinstateExpired(answers.open);
  }

  /** B878: что из улова не писать (`refusedIntake`). */
  refusedIntake(vacancies: readonly UnifiedVacancy[]): IntakeRefusal {
    return refusedIntake(this.database, vacancies, this.diskCritical(), this.clock());
  }

  markHoldersSeen(holderIds: readonly string[], seenMs: number): number {
    if (holderIds.length === 0) return 0;
    let marked = 0;
    this.inTransaction(() => {
      marked = markHoldersSeen(this.database, holderIds, seenMs);
    });
    return marked;
  }

  expiredAmong(vacancyIds: readonly string[]): ReadonlySet<string> {
    const rows = this.database
      .prepare(
        `SELECT i.id AS id FROM json_each(?) k CROSS JOIN vacancy_pool_index i ON i.id = k.value
          WHERE i.expired = 1`,
      )
      .all(JSON.stringify(vacancyIds)) as { id: string }[];
    return new Set(rows.map((row) => row.id));
  }

  expiredAtOf(id: string): string | undefined {
    const row = this.database
      .prepare(
        `SELECT expired_at FROM vacancy_pool WHERE id = ?1
         UNION ALL SELECT expired_at FROM vacancy_pool_gone
           WHERE id = ?1 AND NOT EXISTS (SELECT 1 FROM vacancy_pool WHERE id = ?1)`,
      )
      .get(id) as { expired_at: string | null } | undefined;
    return row?.expired_at ?? undefined;
  }

  salaryCurrenciesByClusterIds(clusterIds: readonly string[]): Record<string, number> {
    const result: Record<string, number> = {};
    const ids = [...new Set(clusterIds)].slice(0, 500);
    for (let start = 0; start < ids.length; start += 100) {
      const chunk = ids.slice(start, start + 100);
      const rows = this.database
        .prepare(
          `SELECT upper(json_extract(cluster_json, '$.salary.currency')) AS currency, count(*) AS n
             FROM vacancy_clusters
            WHERE id IN (${chunk.map(() => '?').join(',')})
            GROUP BY currency`,
        )
        .all(...chunk) as Array<{ currency: string | null; n: number }>;
      for (const row of rows) {
        if (row.currency) result[row.currency] = (result[row.currency] ?? 0) + row.n;
      }
    }
    return result;
  }

  hasVacancy(id: string): boolean {
    return (
      this.database
        .prepare(`SELECT 1 FROM vacancy_pool_index i WHERE i.id = ? AND ${ALIVE}`)
        .get(id) !== undefined
    );
  }

  countVacancies(window: FreshnessWindow): number {
    const row = this.database
      .prepare(`SELECT count(*) AS n FROM vacancy_pool_index i WHERE ${FRESH}`)
      .get(window.fromMs, window.toMs) as { n: number };
    return row.n;
  }

  async countVacanciesInWorker(window: FreshnessWindow): Promise<number> {
    const rows = await readInWorker<{ n: number }>(
      this.database,
      `SELECT count(*) AS n FROM vacancy_pool_index i WHERE ${FRESH}`,
      [window.fromMs, window.toMs],
    );
    return Number(rows[0]?.n ?? 0);
  }

  countBySource(window: FreshnessWindow): ReadonlyMap<string, number> {
    const rows = this.database
      .prepare(
        // Окно свежести обычно накрывает весь пул, а планировщик считает его
        // узким и лезет за каждой строкой: покрывающий индекс называется явно.
        `SELECT i.source_id, count(*) AS n
           FROM vacancy_pool_index i INDEXED BY vacancy_pool_index_source_fresh
          WHERE ${FRESH} GROUP BY i.source_id`,
      )
      .all(window.fromMs, window.toMs) as unknown as Array<{ source_id: string; n: number }>;
    return new Map(rows.map((row) => [row.source_id, row.n]));
  }

  countSourceSlice(sourceId: string): { total: number; active: number } {
    const row = this.database
      .prepare(
        `SELECT count(*) AS total, coalesce(sum(i.is_active), 0) AS active
           FROM vacancy_pool_index i WHERE i.source_id = ? AND ${ALIVE}`,
      )
      .get(sourceId) as { total: number; active: number };
    return { total: row.total, active: row.active };
  }

  sourceHasRows(sourceId: string): boolean {
    return (
      this.database
        .prepare(`SELECT 1 FROM vacancy_pool_index i WHERE i.source_id = ? AND ${ALIVE} LIMIT 1`)
        .get(sourceId) !== undefined
    );
  }

  async countSourceSliceAsync(sourceId: string): Promise<{ total: number; active: number }> {
    // Малый срез — сразу, по предельному запросу: прод 15.12, 0,1–0,2 мс на строку на холодном
    // кэше, при 24 строках синхронная часть до 5 мс. Большой — в потоке чтения.
    const head = this.database
      .prepare(
        `SELECT count(*) AS total, coalesce(sum(is_active), 0) AS active FROM
           (SELECT i.is_active FROM vacancy_pool_index i WHERE i.source_id = ? AND ${ALIVE} LIMIT ?)`,
      )
      .get(sourceId, SYNC_SLICE_LIMIT + 1) as { total: number; active: number };
    if (head.total <= SYNC_SLICE_LIMIT) return { total: head.total, active: head.active };
    const rows = await readInWorker<{ total: number; active: number }>(
      this.database,
      `SELECT count(*) AS total, coalesce(sum(i.is_active), 0) AS active
         FROM vacancy_pool_index i WHERE i.source_id = ? AND ${ALIVE}`,
      [sourceId],
    );
    return { total: Number(rows[0]?.total ?? 0), active: Number(rows[0]?.active ?? 0) };
  }

  countAllSourceSlices(): ReadonlyMap<string, { total: number; active: number }> {
    const rows = this.database
      .prepare(
        `SELECT i.source_id, count(*) AS total, coalesce(sum(i.expired = 0), 0) AS active
           FROM vacancy_pool_index i
          GROUP BY i.source_id
          ORDER BY i.source_id`,
      )
      .all() as unknown as Array<{ source_id: string; total: number; active: number }>;
    return new Map(rows.map((row) => [row.source_id, { total: row.total, active: row.active }]));
  }

  queryVacancies(query: VacancyPoolQuery): VacancyPoolPage {
    if (query.sourceIds && query.sourceIds.length === 0) return { total: 0, items: [] };
    const where: string[] = [FRESH];
    const params: SQLInputValue[] = [query.window.fromMs, query.window.toMs];
    if (query.sourceIds) {
      // Один JSON-параметр: источников больше предела переменных SQLite (B649).
      where.push('i.source_id IN (SELECT value FROM json_each(?))');
      params.push(JSON.stringify(query.sourceIds));
    }
    if (query.isRemote !== undefined) {
      where.push('i.is_remote = ?');
      params.push(query.isRemote ? 1 : 0);
    }
    const needle = normalizeQuery(query.query);
    if (needle !== undefined) {
      where.push('instr(i.search_text, ?) > 0');
      params.push(needle);
    }
    const condition = where.join(' AND ');
    const total = (
      this.database
        .prepare(`SELECT count(*) AS n FROM vacancy_pool_index i WHERE ${condition}`)
        .get(...params) as { n: number }
    ).n;
    // Фильтр и порядок — по узкому индексу; тексты читаются только у страницы.
    const items = this.readVacancies(
      `${PAYLOAD_OF} WHERE ${condition}
        ORDER BY i.published_ms DESC, i.id ASC LIMIT ? OFFSET ?`,
      [...params, query.limit, query.offset],
    );
    return { total, items };
  }

  private matchQuery(
    terms: readonly string[],
    seenIds: ReadonlySet<string>,
    window: FreshnessWindow,
    preferRemote: boolean,
    limit: number,
  ): { sql: string; params: SQLInputValue[] } {
    const remote = '(CASE WHEN i.is_remote = 1 THEN 1 ELSE 0 END)';
    const order = `${preferRemote ? `${remote} DESC, ` : ''}i.published_ms DESC, i.id ASC`;
    const termFilter = terms.length
      ? `AND (${terms.map(() => 'i.search_text LIKE ?').join(' OR ')})`
      : '';
    const exclusion = seenIds.size ? 'AND i.id NOT IN (SELECT value FROM json_each(?))' : '';
    const index = preferRemote ? 'vacancy_pool_match_remote' : 'vacancy_pool_index_fresh';
    return {
      // Only selected IDs join wide cluster JSON. MATERIALIZED is intentional:
      // SQLite otherwise flattens the subquery back into the unbounded join.
      sql: `WITH selected AS MATERIALIZED (
        SELECT i.id, i.published_ms, ${remote} AS remote_order
        FROM vacancy_pool_index i INDEXED BY ${index}
        WHERE ${ALIVE} AND i.is_active = 1 AND i.published_ms BETWEEN ? AND ?
          ${termFilter} ${exclusion}
        ORDER BY ${order} LIMIT ?
      ) SELECT ${matchPayload('s.id')} AS payload FROM selected s
        WHERE ${hasPoolRecord('s.id')}
        ORDER BY ${preferRemote ? 's.remote_order DESC, ' : ''}s.published_ms DESC, s.id ASC`,
      params: [
        window.fromMs,
        window.toMs,
        ...terms.map((term) => `%${term}%`),
        ...(seenIds.size ? [JSON.stringify([...seenIds])] : []),
        limit,
      ],
    };
  }

  private isSemanticTableReady(): boolean {
    if (this.semanticTableSeenReady) return true;
    const row = this.database.prepare('SELECT 1 FROM vacancy_semantic LIMIT 1').get();
    this.semanticTableSeenReady = row !== undefined;
    return this.semanticTableSeenReady;
  }

  /**
   * Единая точка входа режима (B267 S3, план §5): пусто означает legacy —
   * флаг выключен, роли кампании не свелись к известной функции, или
   * `vacancy_semantic` ещё не наполнена обслуживателем (S2 не догнал S3 по
   * времени на этом инстансе).
   */
  resolveSemanticFunctions(candidate: CandidateMatchProfile): FunctionCode[] {
    if (this.matchMode !== 'semantic') return [];
    const codes = candidateRoleFunctionCodes(candidate.targetRoles);
    if (codes.length === 0) return [];
    if (!this.isSemanticTableReady()) {
      console.warn(
        JSON.stringify({
          event: 'vacancy-match-semantic-not-ready',
          candidateId: candidate.candidateId,
        }),
      );
      return [];
    }
    return codes;
  }

  private semanticQuery(
    candidate: CandidateMatchProfile,
    functionCodes: readonly FunctionCode[],
    window: FreshnessWindow,
    preferRemote: boolean,
    limit: number,
    projection?: 'places',
  ): { sql: string; params: SQLInputValue[] } {
    const levelFloorRank = campaignLevelFloor(candidate.targetRoles, candidate.targetLevel);
    this.noteHhTextRoleTarget(candidate.candidateId, functionCodes, levelFloorRank ?? null);
    const levelWindow = campaignLevelWindow(candidate.targetRoles, candidate.targetLevel);
    return buildSemanticMatchQuery({
      requireRecord: true,
      functionCodes,
      levelRank: candidate.targetLevel ? LEVEL_RANK[candidate.targetLevel] : null,
      levelFloorRank,
      functionLevelFloors: levelWindow.floors,
      functionSpecialistTitles: levelWindow.specialistTitles,
      ...(candidate.matchGeography ? { geography: candidate.matchGeography } : {}),
      ...(candidate.gradeRange ? { gradeRange: candidate.gradeRange } : {}),
      window,
      preferRemote,
      limit,
      facts: this.isMatchFactsReady(),
      lead: this.isMatchLeadReady(),
      ...(projection ? { projection } : {}),
    });
  }

  /** B702: перенос идёт в обслуживании; до его конца подбор читает прежние таблицы. */
  private isMatchFactsReady(): boolean {
    this.matchFactsSeen ||= isMatchFactsReady(this.database);
    return this.matchFactsSeen;
  }

  private isMatchLeadReady(): boolean {
    if (!this.matchLead) return false;
    this.matchLeadSeen ||= isMatchLeadReady(this.database);
    return this.matchLeadSeen;
  }

  queryMatchCandidates(
    candidate: CandidateMatchProfile,
    options?: MatchCandidateQueryOptions,
  ): UnifiedVacancy[] {
    const limit = options?.limit ?? DEFAULT_MATCH_CANDIDATE_LIMIT;
    if (limit <= 0) return [];
    const window = freshnessWindow(options?.nowMs);
    const preferRemote = Boolean(candidate.preferredRemote);

    const semanticFunctions = candidate.semanticRoleFunctions?.length
      ? candidate.semanticRoleFunctions
      : this.resolveSemanticFunctions(candidate);
    if (semanticFunctions.length > 0) {
      const query = this.semanticQuery(candidate, semanticFunctions, window, preferRemote, limit);
      return this.readVacancies(query.sql, query.params);
    }

    const terms = extractMatchTerms(candidate);

    const results: UnifiedVacancy[] = [];
    const seenIds = new Set<string>();

    if (terms.length > 0) {
      const query = this.matchQuery(terms, seenIds, window, preferRemote, limit);
      for (const item of this.readVacancies(query.sql, query.params)) {
        results.push(item);
        seenIds.add(item.id);
      }
    }

    if (results.length < limit) {
      const remaining = limit - results.length;
      const query = this.matchQuery([], seenIds, window, preferRemote, remaining);
      for (const item of this.readVacancies(query.sql, query.params)) {
        if (!seenIds.has(item.id)) {
          results.push(item);
          seenIds.add(item.id);
        }
      }
    }

    return results;
  }

  /**
   * B839: строки для чисел мест — условия подборки без географии и без окна выдачи. `null`:
   * целиком не прочитать (подбор не смысловой или строк больше предела), числа не показываются.
   */
  async queryPlaceRowsAsync(
    candidate: CandidateMatchProfile,
    limit: number,
  ): Promise<PlaceCountRow[] | null> {
    const functions = candidate.semanticRoleFunctions?.length
      ? candidate.semanticRoleFunctions
      : this.resolveSemanticFunctions(candidate);
    if (functions.length === 0) return null;
    const { matchGeography: _ignored, ...anywhere } = candidate;
    const query = this.semanticQuery(
      anywhere,
      functions,
      freshnessWindow(),
      false,
      limit,
      'places',
    );
    const rows =
      this.databasePath === ':memory:'
        ? (this.database.prepare(query.sql).all(...query.params) as { payload: string }[])
        : await this.readInOwnProcess(query);
    if (rows.length >= limit) return null;
    return mapYielding(rows, (row) => parsePlaceRow(row.payload));
  }

  /** Свой процесс на одно чтение: в очереди читателя подборки «Вакансии» ждали бы этот обход. */
  private async readInOwnProcess(query: {
    sql: string;
    params: SQLInputValue[];
  }): Promise<{ payload: string }[]> {
    const reader = new VacancyMatchReader(this.databasePath, SNAPSHOT_READ_TIMEOUT_MS);
    try {
      return await reader.read(query.sql, query.params);
    } finally {
      reader.close();
    }
  }

  async queryMatchCandidatesAsync(
    candidate: CandidateMatchProfile,
    options?: MatchCandidateQueryOptions,
  ): Promise<UnifiedVacancy[]> {
    // An in-memory store cannot be reopened by a worker; production is file-backed.
    if (this.databasePath === ':memory:') return this.queryMatchCandidates(candidate, options);
    const limit = options?.limit ?? DEFAULT_MATCH_CANDIDATE_LIMIT;
    if (limit <= 0) return [];
    const window = freshnessWindow(options?.nowMs);
    const preferRemote = Boolean(candidate.preferredRemote);

    const semanticFunctions = candidate.semanticRoleFunctions?.length
      ? candidate.semanticRoleFunctions
      : this.resolveSemanticFunctions(candidate);
    if (semanticFunctions.length > 0) {
      const semanticLimit = options?.limit ?? SEMANTIC_MATCH_CANDIDATE_LIMIT;
      const query = this.semanticQuery(
        candidate,
        semanticFunctions,
        window,
        preferRemote,
        semanticLimit,
      );
      const rows = await this.readSnapshotRows(query, false, 'semantic', options?.intent);
      // B702: thousands of payloads parsed in one piece held the loop seconds on a cold read.
      const parsed = await mapYielding(rows, (row) => parseVacancy(row.payload));
      return parsed.filter((item): item is UnifiedVacancy => Boolean(item));
    }

    const terms = extractMatchTerms(candidate);
    const results: UnifiedVacancy[] = [];
    const seenIds = new Set<string>();
    for (const phase of terms.length ? [terms, []] : [[]]) {
      if (results.length >= limit) break;
      const query = this.matchQuery(phase, seenIds, window, preferRemote, limit - results.length);
      const rows = await this.readSnapshotRows(query, phase.length > 0, 'legacy', options?.intent);
      const parsed = await mapYielding(rows, (row) => parseVacancy(row.payload));
      for (const item of parsed) {
        if (item && !seenIds.has(item.id)) {
          results.push(item);
          seenIds.add(item.id);
        }
      }
    }
    return results;
  }

  /**
   * Свежие записи собственного обхода hh для роли — рыночный срез хода
   * консультанта, когда api.hh.ru закрыт для анонимных запросов (29.10):
   * сначала точные совпадения по тексту, остаток — той же функции и близкого
   * уровня (так английская роль находит русские названия hh). Читается тем же
   * дочерним процессом, что и подбор.
   */
  async queryStoredHhSampleAsync(
    text: string,
    limit: number,
    nowMs?: number,
  ): Promise<UnifiedVacancy[]> {
    if (limit <= 0) return [];
    const window = freshnessWindow(nowMs);
    const byText = storedHhSampleByText(text, window, limit);
    const exact = byText ? await this.readStoredSample(byText) : [];
    if (exact.length >= limit) return exact;
    const byRole = storedHhSampleByRole(text, window, limit);
    const similar = byRole ? await this.readStoredSample(byRole) : [];
    const seen = new Set(exact.map((item) => item.id));
    return [...exact, ...similar.filter((item) => !seen.has(item.id))].slice(0, limit);
  }

  private async readStoredSample(query: StoredHhSampleQuery): Promise<UnifiedVacancy[]> {
    if (this.databasePath === ':memory:') return this.readVacancies(query.sql, query.params);
    const reader = (this.matchReader ??= new VacancyMatchReader(this.databasePath));
    const rows = await reader.read(query.sql, query.params);
    return rows.flatMap((row) => {
      const vacancy = parseVacancy(rowPayload(row));
      return vacancy ? [seenAtLeast(vacancy, (row as { observedMs?: number }).observedMs)] : [];
    });
  }

  /** Запускает дочерний read-only процесс вне HTTP-обработчика (C44). */
  warmMatchReader(): void {
    if (this.databasePath === ':memory:') return;
    const reader = (this.matchReader ??= new VacancyMatchReader(this.databasePath));
    if (reader instanceof VacancyMatchReader) reader.warm();
    const snapshots = this.snapshotRowReader();
    if (snapshots instanceof VacancyMatchReader) snapshots.warm();
  }

  /** B918: прогрев дискового кэша под поиск по названию. */
  async warmTitleSearch() {
    // Таблицу фильтров создаёт первая запись вакансий; до неё читать нечего.
    if (!this.hasCatalogFacets()) return { recent: 0, words: 0 };
    return warmCatalogSearch(this.database);
  }

  /** An injected stand-in (tests) answers the snapshot reads too. */
  private snapshotRowReader(): MatchRowReader {
    this.snapshotReader ??=
      this.matchReader && !(this.matchReader instanceof VacancyMatchReader)
        ? this.matchReader
        : new VacancyMatchReader(
            this.databasePath,
            SNAPSHOT_READ_TIMEOUT_MS,
            undefined,
            SNAPSHOT_BUSY_WAIT,
          );
    return this.snapshotReader;
  }

  /** B940: a background build never makes a screen's read wait for it. */
  private rowReader(background: boolean): MatchRowReader {
    if (!background) return this.snapshotRowReader();
    this.backgroundReader ??=
      this.matchReader && !(this.matchReader instanceof VacancyMatchReader)
        ? this.matchReader
        : new VacancyMatchReader(
            this.databasePath,
            SNAPSHOT_READ_TIMEOUT_MS,
            undefined,
            SNAPSHOT_BUSY_WAIT,
            { idleMs: BACKGROUND_READER_IDLE_MS },
          );
    return this.backgroundReader;
  }

  /** Роль, которой нет ни в одной записи, заставляет обойти весь пул — на
   * проде это ~20 с, дольше бюджета читателя. Такой отказ фазы по терминам
   * не отменяет подбор: кандидат получает свежие записи из фазы дополнения,
   * а отказ самой фазы дополнения остаётся отказом чтения. */
  private async readSnapshotRows(
    query: { sql: string; params: SQLInputValue[] },
    termPhase: boolean,
    path: 'semantic' | 'legacy',
    intent: ReadIntent = SCREEN_MAIN,
  ): Promise<{ payload: string }[]> {
    const reader = this.rowReader(intent.background);
    try {
      return await reader.read(query.sql, query.params, { ...intent, path });
    } catch (error) {
      if (!termPhase) throw error;
      console.warn(
        JSON.stringify({
          event: 'vacancy-match-term-phase-skipped',
          reason: error instanceof Error ? error.message : String(error),
        }),
      );
      return [];
    }
  }

  loadSourceLinks(sourceId: string): VacancyLink[] {
    return this.database.prepare(SOURCE_LINKS).all(sourceId) as unknown as VacancyLink[];
  }

  loadSourceLinksAsync(sourceId: string): Promise<VacancyLink[]> {
    return readInWorker<VacancyLink>(this.database, SOURCE_LINKS, [sourceId]);
  }

  liveAmong(sourceId: string, vacancyIds: readonly string[]): ReadonlySet<string> {
    // `+` держит поиск по первичному ключу: по индексу источника пришлось бы обойти весь срез.
    const rows = this.database
      .prepare(
        `SELECT i.id AS id FROM json_each(?) k CROSS JOIN vacancy_pool_index i ON i.id = k.value
          WHERE ${ALIVE} AND +i.source_id = ?`,
      )
      .all(JSON.stringify(vacancyIds), sourceId) as { id: string }[];
    return new Set(rows.map((row) => row.id));
  }

  /**
   * Хоронит объявления, чей адрес сервер объявил несуществующим. Возвращает,
   * сколько записей похоронено этим вызовом: уже похороненное не переписывается
   * — первая дата смерти и есть дата смерти.
   */
  loadUnseenLinks(sourceIds: readonly string[], beforeMs: number, limit: number): VacancyLink[] {
    if (sourceIds.length === 0 || limit <= 0) return [];
    return this.database
      .prepare(
        `SELECT i.id, i.url FROM vacancy_pool_index i INDEXED BY vacancy_pool_index_source
          WHERE i.expired = 0 AND i.source_id IN (SELECT value FROM json_each(?)) AND i.observed_ms < ?
          ORDER BY i.observed_ms LIMIT ?`,
      )
      .all(JSON.stringify(sourceIds), beforeMs, limit) as unknown as VacancyLink[];
  }

  admitOpenAge(
    ids: readonly string[],
    portion: number,
    takeable?: ReadonlySet<string>,
  ): OpenAgeAdmission {
    return admitOpenAge(this.database, ids, {
      portion,
      nowMs: this.clock(),
      ...(takeable ? { takeable } : {}),
    });
  }

  holdWorkFormats(vacancies: readonly UnifiedVacancy[]): UnifiedVacancy[] {
    return withHeldWorkFormats(vacancies, (ids) => {
      const rows = this.database
        .prepare(
          `SELECT id, json_extract(${poolPayload()}, '$.provenance.statedWorkFormat') AS format
             FROM vacancy_pool WHERE id IN (SELECT value FROM json_each(?))`,
        )
        .all(JSON.stringify(ids)) as Array<{ id: string; format: StatedWorkFormat | null }>;
      return new Map(rows.flatMap((row) => (row.format ? [[row.id, row.format] as const] : [])));
    });
  }

  countListed(vacancyIds: readonly string[]): ListedCounts {
    const row = this.database
      .prepare(
        `SELECT count(CASE WHEN i.expired = 0 THEN 1 END) AS open,
                count(CASE WHEN i.expired = 1 THEN 1 END) AS buried,
                count(CASE WHEN i.id IS NULL THEN g.id END) AS returned
           FROM json_each(?) j
           LEFT JOIN vacancy_pool_index i ON i.id = j.value
           LEFT JOIN vacancy_pool_gone g ON g.id = j.value`,
      )
      .get(JSON.stringify(vacancyIds)) as unknown as ListedCounts;
    return { open: row.open, buried: row.buried, returned: row.returned };
  }

  markSeen(vacancyIds: readonly string[], nowMs: number, seenBeforeMs?: number): number {
    if (vacancyIds.length === 0) return 0;
    const index = this.database.prepare(
      `UPDATE vacancy_pool_index SET observed_ms = ?2, published_ms = max(coalesce(published_ms, 0), ?2)
        WHERE id = ?1 AND expired = 0 AND coalesce(observed_ms, 0) < ?3
          AND coalesce(observed_ms, 0) <= ?2`,
    );
    const semantic = this.database.prepare(
      'UPDATE vacancy_semantic SET published_ms = max(coalesce(published_ms, 0), ?2) WHERE id = ?1',
    );
    let marked = 0;
    this.inTransaction(() => {
      for (const id of vacancyIds) {
        const { changes } = index.run(id, nowMs, seenBeforeMs ?? Number.MAX_SAFE_INTEGER);
        marked += Number(changes);
        if (seenBeforeMs === undefined || changes) semantic.run(id, nowMs);
      }
    });
    return marked;
  }

  reinstateExpired(vacancyIds: readonly string[]): number {
    if (vacancyIds.length === 0) return 0;
    const pool = this.database.prepare(
      'UPDATE vacancy_pool SET expired_at = NULL WHERE id = ? AND expired_at IS NOT NULL',
    );
    const index = this.database.prepare(
      'UPDATE vacancy_pool_index SET expired = 0 WHERE id = ? AND expired = 1',
    );
    const queue = prepareTextNeedReinstate(this.database);
    let restored = 0;
    this.inTransaction(() => {
      for (const id of vacancyIds) {
        restored += Number(pool.run(id).changes);
        index.run(id);
        queue(id);
      }
    });
    return restored;
  }

  /** B911: снятие по ответу о самой вакансии: запись хоронится и ставится в очередь карточек. */
  retireConfirmed(vacancyIds: readonly string[], atIso: string): number {
    if (vacancyIds.length === 0) return 0;
    const queue = this.database.prepare(CONFIRMED_GONE_INSERT_SQL);
    let buried = 0;
    this.inTransaction(() => {
      buried = this.bury(vacancyIds, atIso);
      for (const id of vacancyIds) queue.run(id, atIso);
    });
    return buried;
  }

  /** B911: шаг обслуживания: опустевшая карточка уходит из каталога в архив одной транзакцией. */
  closeEmptiedCard(clusterId: string, seenJson: string): CloseCardResult {
    let result: CloseCardResult = 'kept';
    this.inTransaction(() => {
      // Закрытую другой карточкой `deleteClusterRows` не трогает: и копии в архив ей не нужно.
      if (this.closedCards().has(clusterId)) return;
      result = emptiedCardState(this.database, clusterId, seenJson);
      if (result !== 'closed') return;
      archiveCatalogCard(this.database, clusterId);
      this.deleteClusterRows(clusterId);
    });
    return result;
  }

  markExpired(vacancyIds: readonly string[], atIso: string): number {
    if (vacancyIds.length === 0) return 0;
    let buried = 0;
    this.inTransaction(() => {
      buried = this.bury(vacancyIds, atIso);
    });
    return buried;
  }

  /** Только внутри открытой транзакции. */
  private bury(vacancyIds: readonly string[], atIso: string): number {
    const bury = this.database.prepare(
      'UPDATE vacancy_pool SET expired_at = ? WHERE id = ? AND expired_at IS NULL',
    );
    const mark = this.database.prepare(
      'UPDATE vacancy_pool_index SET expired = 1 WHERE id = ? AND expired = 0',
    );
    const unqueue = this.database.prepare('DELETE FROM vacancy_text_need WHERE id = ?');
    let buried = 0;
    for (const id of vacancyIds) {
      buried += Number(bury.run(atIso, id).changes);
      unqueue.run(id);
      mark.run(id);
    }
    return buried;
  }

  loadRequestedSourceSyncs(): {
    sourceId: string;
    syncRequestedAt: string;
    syncStartedAt?: string;
  }[] {
    const rows = this.database
      .prepare(
        `SELECT source_id, sync_requested_at, sync_started_at
           FROM vacancy_source_state WHERE sync_requested_at IS NOT NULL`,
      )
      .all() as unknown as {
      source_id: string;
      sync_requested_at: string;
      sync_started_at: string | null;
    }[];
    return rows.map((row) => ({
      sourceId: row.source_id,
      syncRequestedAt: row.sync_requested_at,
      ...(row.sync_started_at ? { syncStartedAt: row.sync_started_at } : {}),
    }));
  }

  loadSourceStateStamps(afterId: string, limit: number): SourceStateStamp[] {
    const rows = this.database.prepare(SOURCE_STATE_STAMPS_SQL).all(afterId, limit) as unknown as {
      source_id: string;
      last_sync_at: string | null;
      last_status: string | null;
    }[];
    return rows.map((row) => ({
      sourceId: row.source_id,
      ...(row.last_sync_at ? { lastSyncAt: row.last_sync_at } : {}),
      ...(row.last_status && SOURCE_STATUSES.has(row.last_status)
        ? { lastStatus: row.last_status as StoredSourceState['lastStatus'] }
        : {}),
    }));
  }

  loadSourceStates(sourceIds?: readonly string[]): StoredSourceState[] {
    return this.readSourceStateRows(sourceIds).map((row) => {
      const observations = parseObservations(row.observations);
      return {
        sourceId: row.source_id,
        ...(row.last_sync_at ? { lastSyncAt: row.last_sync_at } : {}),
        ...(row.last_status && SOURCE_STATUSES.has(row.last_status)
          ? { lastStatus: row.last_status as StoredSourceState['lastStatus'] }
          : {}),
        ...(row.last_error_message ? { lastErrorMessage: row.last_error_message } : {}),
        itemsFoundTotal: row.items_found_total,
        itemsActiveTotal: row.items_active_total,
        ...(row.sync_requested_at ? { syncRequestedAt: row.sync_requested_at } : {}),
        ...(row.sync_started_at ? { syncStartedAt: row.sync_started_at } : {}),
        ...(observations === undefined ? {} : { observations }),
      };
    });
  }

  /**
   * B736: на проде 76 275 состояний и 55 МБ наблюдений — полное чтение занимало
   * 4,5 с. Страница админки читает только свои площадки по первичному ключу.
   */
  private readSourceStateRows(sourceIds?: readonly string[]): SourceStateRow[] {
    const columns = `SELECT source_id, last_sync_at, last_status, last_error_message,
                items_found_total, items_active_total, observations,
                sync_requested_at, sync_started_at
           FROM vacancy_source_state`;
    if (!sourceIds) return this.database.prepare(columns).all() as unknown as SourceStateRow[];
    const unique = [...new Set(sourceIds)];
    const rows: SourceStateRow[] = [];
    for (let start = 0; start < unique.length; start += SOURCE_STATE_ID_CHUNK) {
      const chunk = unique.slice(start, start + SOURCE_STATE_ID_CHUNK);
      const sql = `${columns} WHERE source_id IN (${chunk.map(() => '?').join(', ')})`;
      rows.push(...(this.database.prepare(sql).all(...chunk) as unknown as SourceStateRow[]));
    }
    return rows;
  }

  /**
   * Запись обновляется целиком, кроме даты смерти: похороненное объявление,
   * которое площадка показала снова, остаётся похороненным (B200 срез 2).
   */
  private prepareUpsert() {
    return this.database.prepare(
      `INSERT INTO vacancy_pool (id, source_id, published_at, stored_at, payload)
       VALUES (?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET
         source_id = excluded.source_id,
         published_at = excluded.published_at,
         stored_at = excluded.stored_at,
         payload = excluded.payload`,
    );
  }

  /**
   * Строка индекса при повторе обновляется так же — кроме признака
   * похороненности. Первичная запись берёт его у строки пула: та уже может
   * быть похоронена, но ещё не проиндексирована (проход после B221 идёт).
   */
  private prepareIndexUpsert() {
    return this.database.prepare(
      `INSERT INTO vacancy_pool_index (
         id, source_id, published_ms, observed_ms, is_active, is_remote, url, search_text, expired,
         first_seen_ms
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, coalesce(
         (SELECT p.expired_at IS NOT NULL FROM vacancy_pool p WHERE p.id = ?1), ?9),
         coalesce((SELECT g.first_seen_ms FROM vacancy_pool_gone g WHERE g.id = ?1), ?4))
       ON CONFLICT(id) DO UPDATE SET
         source_id = excluded.source_id,
         ${keepingNewerDates('excluded.observed_ms', 'excluded.published_ms')},
         is_active = excluded.is_active,
         is_remote = excluded.is_remote,
         url = excluded.url,
         search_text = excluded.search_text`,
    );
  }

  /**
   * hh переопубликует вакансию под тем же id: дата индекса пула сдвигается,
   * а строка смыслового индекса хранила дату первой вставки (на проде 01.11
   * так устарели 383 тыс. из 1,05 млн строк). Дата догоняется при записи —
   * по первичному ключу, без прохода по таблице.
   */
  private prepareSemanticDateSync() {
    return this.database.prepare(
      `UPDATE vacancy_semantic SET published_ms = ${INDEX_FRESHNESS}, is_remote = ?3
       WHERE id = ?1 AND (published_ms IS NOT ${INDEX_FRESHNESS} OR is_remote IS NOT ?3)`,
    );
  }

  private prepareClusterTextPending() {
    return this.database.prepare(
      'INSERT OR IGNORE INTO cluster_text_pending (vacancy_id, requested_ms) VALUES (?, ?)',
    );
  }

  /**
   * Записи, которым сведение должно заново найти двойников по тексту (01.11):
   * сначала очередь дочитанных текстов, потом один проход по старым записям с
   * текстом. Курсор — `rowid`, за вызов просматривается не больше `scan` строк.
   */
  nextClusterTextBatch(limit = 200, scan = 5_000): UnifiedVacancy[] {
    const want = Math.max(1, Math.min(Math.trunc(limit), 1_000));
    const queued = this.database
      .prepare('SELECT vacancy_id AS id FROM cluster_text_pending ORDER BY requested_ms LIMIT ?')
      .all(want) as unknown as Array<{ id: string }>;
    if (queued.length > 0) {
      const remove = this.database.prepare('DELETE FROM cluster_text_pending WHERE vacancy_id = ?');
      this.inTransaction(() => queued.forEach((row) => remove.run(row.id)));
      return queued
        .map((row) => this.getVacancy(row.id))
        .filter((vacancy): vacancy is UnifiedVacancy => vacancy !== undefined);
    }
    const state = this.database
      .prepare('SELECT cursor_rowid, completed FROM cluster_text_backfill_state WHERE id = 1')
      .get() as { cursor_rowid: number; completed: number };
    if (state.completed === 1) return [];
    const rows = this.database
      .prepare(
        `SELECT rowid, ${poolPayload()} AS payload, expired_at FROM vacancy_pool
          WHERE rowid > ? ORDER BY rowid LIMIT ?`,
      )
      .all(state.cursor_rowid, Math.max(1, Math.trunc(scan))) as unknown as Array<{
      rowid: number;
      payload: string;
      expired_at: string | null;
    }>;
    if (rows.length === 0) {
      this.database
        .prepare('UPDATE cluster_text_backfill_state SET completed = 1 WHERE id = 1')
        .run();
      return [];
    }
    this.database
      .prepare('UPDATE cluster_text_backfill_state SET cursor_rowid = ? WHERE id = 1')
      .run(rows[rows.length - 1]!.rowid);
    const found: UnifiedVacancy[] = [];
    for (const row of rows) {
      if (row.expired_at !== null || !row.payload.includes('"fullDescription"')) continue;
      try {
        const vacancy = JSON.parse(row.payload) as UnifiedVacancy;
        if (vacancy.fullDescription?.trim()) found.push(vacancy);
      } catch {
        // Повреждённая запись двойника не ищет.
      }
    }
    return found;
  }

  /** Loads only the HH and Workday records in one write chunk so collection
   * snapshots can preserve loaded descriptions without hydrating the
   * 500k-record slice (detail-text sources since B535). */
  private loadExistingHhVacancies(
    sourceId: string,
    chunk: readonly UnifiedVacancy[],
  ): Map<string, UnifiedVacancy> {
    const existing = new Map<string, UnifiedVacancy>();
    if (!mergesStoredSnapshot(sourceId)) return existing;
    const ids = Array.from(new Set(chunk.map((vacancy) => vacancy.id)));
    const bindLimit = 800;
    for (let offset = 0; offset < ids.length; offset += bindLimit) {
      const selected = ids.slice(offset, offset + bindLimit);
      const placeholders = selected.map(() => '?').join(', ');
      const rows = this.database
        .prepare(
          // `+source_id`: with ~800 bound ids the planner otherwise walks the
          // whole source index (458k hh rows on prod, 82 s of a 90 s profile, B761).
          `SELECT id, ${poolPayload()} AS payload FROM vacancy_pool
            WHERE +source_id = ? AND id IN (${placeholders})
              AND CASE WHEN json_valid(payload) THEN (
                length(trim(coalesce(json_extract(${poolPayload()}, '$.description'), ''))) > 0 OR
                length(trim(coalesce(json_extract(${poolPayload()}, '$.fullDescription'), ''))) > 0 OR
                json_array_length(payload, '$.responsibilities') > 0 OR
                json_array_length(payload, '$.qualifications') > 0
              ) ELSE 0 END`,
        )
        .all(sourceId, ...selected) as Array<{ id: string; payload: string }>;
      for (const row of rows) {
        const parsed = parseVacancy(row.payload);
        if (parsed) existing.set(row.id, parsed);
      }
    }
    return existing;
  }

  /** Byte length of each stored payload, read from the record header (no overflow pages). */
  private storedPayloadBytes(ids: readonly string[]): Map<string, number> {
    const bytes = new Map<string, number>();
    const unique = Array.from(new Set(ids));
    const bindLimit = 800;
    for (let offset = 0; offset < unique.length; offset += bindLimit) {
      const selected = unique.slice(offset, offset + bindLimit);
      const rows = this.database
        .prepare(
          `SELECT id, octet_length(payload) + coalesce(octet_length(${poolTextPack()}), 0) AS bytes FROM vacancy_pool
            WHERE id IN (${selected.map(() => '?').join(', ')})`,
        )
        .all(...selected) as Array<{ id: string; bytes: number }>;
      for (const row of rows) bytes.set(row.id, row.bytes);
    }
    return bytes;
  }

  /**
   * PRB-041: the stored hh snapshots of a chunk are read, parsed and merged
   * before the write lock — inside it they held the lock 11–18 s for one row.
   */
  private prepareUpsertRows(
    sourceId: string,
    chunk: readonly UnifiedVacancy[],
  ): readonly PreparedUpsertRow[] {
    if (!mergesStoredSnapshot(sourceId))
      return mergeUpsertRows(sourceId, chunk, new Map(), new Map());
    const bytes = this.storedPayloadBytes(chunk.map((vacancy) => vacancy.id));
    return mergeUpsertRows(sourceId, chunk, this.loadExistingHhVacancies(sourceId, chunk), bytes);
  }

  /**
   * Inside the transaction: another writer (hh text pass, skills backfill) may
   * have stored text since the read. A changed payload length re-reads the
   * chunk under the lock so the loaded text is merged, not overwritten.
   */
  private refreshChangedRows(
    sourceId: string,
    rows: readonly PreparedUpsertRow[],
  ): readonly PreparedUpsertRow[] {
    if (!mergesStoredSnapshot(sourceId)) return rows;
    const bytes = this.storedPayloadBytes(rows.map((row) => row.vacancy.id));
    if (rows.every((row) => bytes.get(row.vacancy.id) === row.bytes)) return rows;
    const vacancies = rows.map((row) => row.vacancy);
    return mergeUpsertRows(
      sourceId,
      vacancies,
      this.loadExistingHhVacancies(sourceId, vacancies),
      bytes,
    );
  }

  /**
   * Пишет срез порциями, каждая — своя транзакция. Одна дата `stored_at` на
   * весь вызов: по ней замена среза потом отличает записи этого чтения от тех,
   * что площадка больше не показывает.
   */
  private upsertAll(
    sourceId: string,
    vacancies: readonly UnifiedVacancy[],
    tally: WriteTally,
  ): { storedAt: string; unchanged: number; formatOnly: number } {
    const storedAt = this.nextSliceTimestamp(sourceId);
    const statements = this.prepareUpsertStatements();
    for (let offset = 0; offset < vacancies.length; offset += this.writeChunkSize) {
      let pending = this.prepareUpsertRows(
        sourceId,
        vacancies.slice(offset, offset + this.writeChunkSize),
      );
      while (pending.length > 0) {
        const rows = pending;
        pending = pending.slice(
          this.writeTransaction('upsert', sourceId, tally, () =>
            this.upsertRows(sourceId, rows, storedAt, statements),
          ),
        );
      }
    }
    return {
      storedAt,
      unchanged: statements.unchanged.size,
      formatOnly: statements.formatOnly.size,
    };
  }

  /** Async counterpart for the maintenance worker: one event-loop turn per transaction. */
  private async upsertAllAsync(
    sourceId: string,
    vacancies: readonly UnifiedVacancy[],
    tally: WriteTally,
    { onChunkWritten, readAtMs }: SliceWriteOptions = {},
  ): Promise<{ storedAt: string; unchanged: number; formatOnly: number }> {
    const storedAt = this.sliceTimestamp(sourceId, readAtMs);
    const statements = this.prepareUpsertStatements();
    for (let offset = 0; offset < vacancies.length; offset += this.writeChunkSize) {
      const chunk = vacancies.slice(offset, offset + this.writeChunkSize);
      let pending = this.prepareUpsertRows(sourceId, chunk);
      await yieldToEventLoop();
      while (pending.length > 0) {
        const rows = pending;
        pending = pending.slice(
          this.writeTransaction('upsert', sourceId, tally, () =>
            this.upsertRows(sourceId, rows, storedAt, statements),
          ),
        );
        await yieldToEventLoop();
      }
      // B763: порция сводится сразу — остановка посреди среза не оставит её без кластера.
      const { unchanged } = statements;
      await onChunkWritten?.(
        chunk.filter((vacancy) => !unchanged.has(vacancy.id)),
        chunk.filter((vacancy) => unchanged.has(vacancy.id)),
      );
    }
    return {
      storedAt,
      unchanged: statements.unchanged.size,
      formatOnly: statements.formatOnly.size,
    };
  }

  private prepareUpsertStatements() {
    return {
      insert: this.prepareUpsert(),
      text: poolTextWriter(this.database),
      index: this.prepareIndexUpsert(),
      textNeed: prepareTextNeedSync(this.database),
      semanticDates: this.prepareSemanticDateSync(),
      projection: matchRowWriter(this.database),
      textPending: this.prepareClusterTextPending(),
      reopened: this.database.prepare('DELETE FROM vacancy_pool_gone WHERE id = ?'),
      textArrival: prepareTextArrival(this.database),
      freshHhText: prepareFreshHhText(this.database),
      markUnchanged: this.rewriteUnchanged ? undefined : unchangedRowMarker(this.database),
      /** Id вакансий этого вызова, получивших только отметку «видели». */
      unchanged: new Set<string>(),
      /** B954: перезаписи только из-за формата площадки. */
      formatOnly: new Set<string>(),
    };
  }

  /** Writes prepared rows until the transaction spends its budget; returns how many. */
  private upsertRows(
    sourceId: string,
    prepared: readonly PreparedUpsertRow[],
    storedAt: string,
    statements: ReturnType<SqliteVacancyPoolStore['prepareUpsertStatements']>,
  ): number {
    const startedAt = performance.now();
    let written = 0;
    for (const row of this.refreshChangedRows(sourceId, prepared)) {
      const { previous, stored, payload, textPack, projection } = row;
      const mark = statements.markUnchanged?.(sourceId, stored, storedAt);
      if (mark === 'format-only') statements.formatOnly.add(stored.id);
      if (mark === 'seen') {
        statements.unchanged.add(stored.id);
        written += 1;
        if (performance.now() - startedAt >= this.writeBudgetMs) break;
        continue;
      }
      statements.insert.run(stored.id, sourceId, stored.publishedAt, storedAt, payload);
      statements.text(stored.id, textPack);
      statements.index.run(...indexColumns(stored, sourceId), 0);
      statements.textNeed(stored, sourceId);
      // Открытая заново вакансия снова в пуле: карточка закрытой больше не нужна.
      statements.reopened.run(stored.id);
      statements.textArrival(stored);
      statements.semanticDates.run(...semanticDateColumns(stored));
      statements.projection(stored.id, projection);
      if (gainedFullText(previous, stored)) statements.textPending.run(stored.id, Date.now());
      if (isFreshHhWithoutText(sourceId, row)) statements.freshHhText.run(stored.id, Date.now());
      written += 1;
      if (performance.now() - startedAt >= this.writeBudgetMs) break;
    }
    return written;
  }

  /**
   * B934: у среза из буфера дата — момент чтения, а не приёма. Строки, записанные
   * позже чтения, новее этой даты и заменой не снимаются.
   */
  private sliceTimestamp(sourceId: string, readAtMs: number | undefined): string {
    if (readAtMs === undefined) return this.nextSliceTimestamp(sourceId);
    this.lastSliceAt.set(sourceId, Math.max(readAtMs, this.lastSliceAt.get(sourceId) ?? readAtMs));
    return new Date(readAtMs).toISOString();
  }

  /** Соединение пула: приём из буфера пишет счётчики и свой номер одной транзакцией. */
  transactionDatabase(): DatabaseSync {
    return this.database;
  }

  /**
   * `stored_at` distinguishes the current source read from the previous one.
   * Wall-clock milliseconds can repeat on two adjacent ticks, including an
   * empty replacement, which would leave the old row alive because the stale
   * predicate deliberately uses `<` (not `<=`) to protect newly inserted rows.
   *
   * PRB-041: the newest time is kept per source in this process, not read back
   * with MAX(stored_at) — over 664K hh rows that held the HTTP event loop
   * 1.1–1.2 s on every description a matched page loaded (20 s cold). Times
   * come from the same host clock in every process, so the wall clock is
   * already past another process's slice except within the same millisecond.
   */
  private nextSliceTimestamp(sourceId: string): string {
    const previous = this.lastSliceAt.get(sourceId) ?? Number.NEGATIVE_INFINITY;
    const next = Math.max(Date.now(), previous + 1);
    this.lastSliceAt.set(sourceId, next);
    return new Date(next).toISOString();
  }

  /**
   * Снимает записи по списку id порциями — из проекции, пула и индекса. Срез
   * снимается по собственным колонкам пула, а не по индексу: строка, ещё не
   * дошедшая до индекса (проход после B221), иначе пережила бы замену.
   */
  private removeByIds(sourceId: string, ids: readonly string[], tally: WriteTally): number {
    const removeProjection = this.database.prepare(
      'DELETE FROM vacancy_cluster_input WHERE id = ?',
    );
    const removeMatchRow = this.database.prepare('DELETE FROM vacancy_match_row WHERE id = ?');
    const removeIndex = this.database.prepare('DELETE FROM vacancy_pool_index WHERE id = ?');
    const remove = this.database.prepare('DELETE FROM vacancy_pool WHERE id = ?');
    let removed = 0;
    for (let offset = 0; offset < ids.length; offset += this.writeChunkSize) {
      const chunk = ids.slice(offset, offset + this.writeChunkSize);
      this.writeTransaction('remove', sourceId, tally, () => {
        for (const id of chunk) {
          removeProjection.run(id);
          removeMatchRow.run(id);
          removeIndex.run(id);
          removed += Number(remove.run(id).changes);
        }
        return chunk.length;
      });
    }
    return removed;
  }

  private async removeByIdsAsync(
    sourceId: string,
    ids: readonly string[],
    tally: WriteTally,
  ): Promise<number> {
    const removeProjection = this.database.prepare(
      'DELETE FROM vacancy_cluster_input WHERE id = ?',
    );
    const removeMatchRow = this.database.prepare('DELETE FROM vacancy_match_row WHERE id = ?');
    const removeIndex = this.database.prepare('DELETE FROM vacancy_pool_index WHERE id = ?');
    const remove = this.database.prepare('DELETE FROM vacancy_pool WHERE id = ?');
    let removed = 0;
    for (let offset = 0; offset < ids.length; offset += this.writeChunkSize) {
      const chunk = ids.slice(offset, offset + this.writeChunkSize);
      this.writeTransaction('remove', sourceId, tally, () => {
        for (const id of chunk) {
          removeProjection.run(id);
          removeMatchRow.run(id);
          removeIndex.run(id);
          removed += Number(remove.run(id).changes);
        }
        return chunk.length;
      });
      await yieldToEventLoop();
    }
    return removed;
  }

  private writeTransaction(
    operation: 'upsert' | 'remove',
    sourceId: string,
    tally: WriteTally,
    operationBody: () => number,
  ): number {
    const startedAt = performance.now();
    this.database.exec('BEGIN IMMEDIATE');
    const lockWaitMs = performance.now() - startedAt;
    let rows: number;
    try {
      rows = operationBody();
      this.database.exec('COMMIT');
    } catch (error) {
      this.database.exec('ROLLBACK');
      throw error;
    }
    const durationMs = performance.now() - startedAt;
    tally.transactions += 1;
    tally.maxTransactionMs = Math.max(tally.maxTransactionMs, durationMs);
    this.onWrite?.({ kind: 'transaction', operation, sourceId, rows, durationMs, lockWaitMs });
    return rows;
  }

  /** B911: кого из пропавших снимать сразу; спрашиваемые площадки ждут проверки в очереди. */
  private absentToRemove(
    sourceId: string,
    rows: readonly { id: string; url: string | null }[],
    readAt: string,
  ): readonly { id: string; url: string | null }[] {
    if (!confirmsAbsence(sourceId)) return rows;
    this.inTransaction(() => queueAbsent(this.database, sourceId, rows, readAt));
    return [];
  }

  /**
   * Замена среза порциями (PRB-043 срез 2). Сначала пишется новое чтение,
   * потом порциями снимается всё живое из этого источника, чего это чтение
   * не касалось — по `stored_at` старше начала вызова. Между порциями пул —
   * надмножество старого и нового, прерванная замена доделывается следующей.
   * Похороненная запись переживает замену: иначе доказательство смерти
   * стиралось бы следующим же опросом площадки (B200 срез 2).
   */
  replaceSourceSlice(sourceId: string, vacancies: readonly UnifiedVacancy[]): void {
    const startedAt = performance.now();
    const tally: WriteTally = { transactions: 0, maxTransactionMs: 0 };
    const { storedAt, ...counts } = this.upsertAll(sourceId, vacancies, tally);
    // Курсор по rowid: индекс `vacancy_pool_source` хранит rowid, поэтому срез
    // источника проходится один раз, а не с начала на каждую порцию. Нового
    // индекса не нужно — его создание на 3,8 ГБ прода съело бы окно выката.
    const stale = this.database.prepare(
      `SELECT p.rowid AS row, p.id, i.url FROM vacancy_pool p
         LEFT JOIN vacancy_pool_index i ON i.id = p.id
        WHERE p.source_id = ? AND p.rowid > ? AND p.expired_at IS NULL AND p.stored_at < ?
        ORDER BY p.rowid LIMIT ?`,
    );
    this.inTransaction(() => rememberControls(this.database, sourceId, storedAt));
    let removed = 0;
    let cursor = 0;
    for (;;) {
      const rows = stale.all(sourceId, cursor, storedAt, this.writeChunkSize) as Array<{
        row: number;
        id: string;
        url: string | null;
      }>;
      if (rows.length === 0) break;
      cursor = rows[rows.length - 1].row;
      const gone = this.absentToRemove(sourceId, rows, storedAt);
      logAbsentRemoved(sourceId, gone);
      removed += this.removeByIds(
        sourceId,
        gone.map((row) => row.id),
        tally,
      );
    }
    this.onWrite?.({
      kind: 'slice',
      operation: 'replace',
      sourceId,
      upserted: vacancies.length,
      ...counts,
      removed,
      transactions: tally.transactions,
      maxTransactionMs: tally.maxTransactionMs,
      totalMs: performance.now() - startedAt,
    });
  }

  async replaceSourceSliceAsync(
    sourceId: string,
    vacancies: readonly UnifiedVacancy[],
    options: SliceWriteOptions = {},
  ): Promise<void> {
    const startedAt = performance.now();
    const tally: WriteTally = { transactions: 0, maxTransactionMs: 0 };
    const { storedAt, ...counts } = await this.upsertAllAsync(sourceId, vacancies, tally, options);
    const stale = this.database.prepare(
      `SELECT p.rowid AS row, p.id, i.url FROM vacancy_pool p
         LEFT JOIN vacancy_pool_index i ON i.id = p.id
        WHERE p.source_id = ? AND p.rowid > ? AND p.expired_at IS NULL AND p.stored_at < ?
        ORDER BY p.rowid LIMIT ?`,
    );
    this.inTransaction(() => rememberControls(this.database, sourceId, storedAt));
    let removed = 0;
    let cursor = 0;
    for (;;) {
      const rows = stale.all(sourceId, cursor, storedAt, this.writeChunkSize) as Array<{
        row: number;
        id: string;
        url: string | null;
      }>;
      if (rows.length === 0) break;
      cursor = rows[rows.length - 1].row;
      const gone =
        options.absent === 'remove' ? rows : this.absentToRemove(sourceId, rows, storedAt);
      logAbsentRemoved(sourceId, gone);
      removed += await this.removeByIdsAsync(
        sourceId,
        gone.map((row) => row.id),
        tally,
      );
      await yieldToEventLoop();
    }
    this.onWrite?.({
      kind: 'slice',
      operation: 'replace',
      sourceId,
      upserted: vacancies.length,
      ...counts,
      removed,
      transactions: tally.transactions,
      maxTransactionMs: tally.maxTransactionMs,
      totalMs: performance.now() - startedAt,
    });
  }

  mergeSourceSlice(
    sourceId: string,
    vacancies: readonly UnifiedVacancy[],
    dropObservedBefore?: string,
  ): MergeSliceResult {
    const startedAt = performance.now();
    const tally: WriteTally = { transactions: 0, maxTransactionMs: 0 };
    const dropBeforeMs = parseMs(dropObservedBefore);
    const { unchanged, formatOnly } = this.upsertAll(sourceId, vacancies, tally);
    let dropped: VacancyLink[] = [];
    if (dropBeforeMs !== undefined) {
      // Полное перечисление, растянутое на тики, закончилось: запись, которую
      // не видел ни один тик с его начала, площадка больше не показывает (B219).
      dropped = this.database
        .prepare(
          `SELECT i.id AS id, i.url AS url FROM vacancy_pool_index i
                   WHERE i.source_id = ? AND ${ALIVE}
                     AND (i.observed_ms IS NULL OR i.observed_ms < ?)`,
        )
        .all(sourceId, dropBeforeMs) as unknown as VacancyLink[];
      this.removeByIds(
        sourceId,
        dropped.map((link) => link.id),
        tally,
      );
    }
    this.onWrite?.({
      kind: 'slice',
      operation: 'merge',
      sourceId,
      upserted: vacancies.length,
      unchanged,
      formatOnly,
      removed: dropped.length,
      transactions: tally.transactions,
      maxTransactionMs: tally.maxTransactionMs,
      totalMs: performance.now() - startedAt,
    });
    return { dropped };
  }

  async mergeSourceSliceAsync(
    sourceId: string,
    vacancies: readonly UnifiedVacancy[],
    dropObservedBefore?: string,
    options: SliceWriteOptions = {},
  ): Promise<MergeSliceResult> {
    const startedAt = performance.now();
    const tally: WriteTally = { transactions: 0, maxTransactionMs: 0 };
    const dropBeforeMs = parseMs(dropObservedBefore);
    const { unchanged, formatOnly } = await this.upsertAllAsync(
      sourceId,
      vacancies,
      tally,
      options,
    );
    let dropped: VacancyLink[] = [];
    if (dropBeforeMs !== undefined) {
      dropped = this.database
        .prepare(
          `SELECT i.id AS id, i.url AS url FROM vacancy_pool_index i
                   WHERE i.source_id = ? AND ${ALIVE}
                     AND (i.observed_ms IS NULL OR i.observed_ms < ?)`,
        )
        .all(sourceId, dropBeforeMs) as unknown as VacancyLink[];
      await this.removeByIdsAsync(
        sourceId,
        dropped.map((link) => link.id),
        tally,
      );
    }
    this.onWrite?.({
      kind: 'slice',
      operation: 'merge',
      sourceId,
      upserted: vacancies.length,
      unchanged,
      formatOnly,
      removed: dropped.length,
      transactions: tally.transactions,
      maxTransactionMs: tally.maxTransactionMs,
      totalMs: performance.now() - startedAt,
    });
    return { dropped };
  }

  saveSourceState(state: StoredSourceState): void {
    this.database
      .prepare(
        `INSERT INTO vacancy_source_state (
           source_id, last_sync_at, last_status, last_error_message,
           items_found_total, items_active_total, observations,
           sync_requested_at, sync_started_at
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(source_id) DO UPDATE SET
           last_sync_at = excluded.last_sync_at,
           last_status = excluded.last_status,
           last_error_message = excluded.last_error_message,
           items_found_total = excluded.items_found_total,
           items_active_total = excluded.items_active_total,
           observations = ${OBSERVATIONS_NEWER_WINS},
           sync_requested_at = CASE
             WHEN vacancy_source_state.sync_requested_at IS NULL
             THEN excluded.sync_requested_at
             WHEN excluded.sync_requested_at IS NULL
             THEN vacancy_source_state.sync_requested_at
             WHEN vacancy_source_state.sync_requested_at >= excluded.sync_requested_at
             THEN vacancy_source_state.sync_requested_at
             ELSE excluded.sync_requested_at
           END,
           sync_started_at = CASE
             WHEN vacancy_source_state.sync_requested_at IS NOT NULL
               AND excluded.sync_requested_at IS NOT NULL
               AND vacancy_source_state.sync_requested_at > excluded.sync_requested_at
             THEN vacancy_source_state.sync_started_at
             WHEN excluded.sync_started_at IS NULL
             THEN vacancy_source_state.sync_started_at
             ELSE excluded.sync_started_at
           END`,
      )
      .run(
        state.sourceId,
        state.lastSyncAt ?? null,
        state.lastStatus ?? null,
        state.lastErrorMessage ?? null,
        state.itemsFoundTotal,
        state.itemsActiveTotal,
        state.observations ? JSON.stringify(state.observations) : null,
        state.syncRequestedAt ?? null,
        state.syncStartedAt ?? null,
      );
    this.stampPlacementHealth(state);
  }

  /** B643-5: здоровье размещения идёт за состоянием площадки, дата полного чтения — только за полным. */
  private stampPlacementHealth(state: StoredSourceState): void {
    const checkedAt = state.lastSyncAt ? Date.parse(state.lastSyncAt) : Number.NaN;
    if (!state.lastStatus || !Number.isFinite(checkedAt)) return;
    this.database
      .prepare(
        `UPDATE company_placement SET health = ?, last_checked_at = ?,
           last_full_read_at = CASE WHEN ? = 1 THEN ? ELSE last_full_read_at END
         WHERE source_id = ?`,
      )
      .run(state.lastStatus, checkedAt, state.fullRead === true ? 1 : 0, checkedAt, state.sourceId);
  }

  requestSourceSync(sourceId: string, requestedAt: string): void {
    this.database
      .prepare(
        `INSERT INTO vacancy_source_state (
           source_id, items_found_total, items_active_total, sync_requested_at
         ) VALUES (?, 0, 0, ?)
         ON CONFLICT(source_id) DO UPDATE SET
           sync_requested_at = CASE
             WHEN vacancy_source_state.sync_requested_at IS NULL
               OR vacancy_source_state.sync_requested_at < excluded.sync_requested_at
             THEN excluded.sync_requested_at
             ELSE vacancy_source_state.sync_requested_at
           END`,
      )
      .run(sourceId, requestedAt);
  }

  markSourceSyncStarted(sourceId: string, requestedAt: string, startedAt: string): boolean {
    const result = this.database
      .prepare(
        `UPDATE vacancy_source_state
            SET sync_started_at = ?
          WHERE source_id = ? AND sync_requested_at = ?`,
      )
      .run(startedAt, sourceId, requestedAt);
    return Number(result.changes) === 1;
  }

  clearSourceSyncRequest(sourceId: string, requestedAt: string): boolean {
    const result = this.database
      .prepare(
        `UPDATE vacancy_source_state
            SET sync_requested_at = NULL,
                sync_started_at = NULL
          WHERE source_id = ? AND sync_requested_at = ?`,
      )
      .run(sourceId, requestedAt);
    return Number(result.changes) === 1;
  }

  prune(knownSourceIds: readonly string[]): void {
    // Пустой или неполный список значит «источники не загрузились», а не
    // «всё чужое»: чистка неизвестных тогда пропускается (инцидент 12.11).
    const report = prunePoolInBatches(this.database, knownSourceIds, this.pruneLimits());
    this.onWrite?.({ kind: 'prune', ...report });
  }

  /** То же, что `prune`, но отпускает цикл событий между транзакциями (B649-2). */
  async pruneAsync(knownSourceIds: readonly string[], control?: PruneControl): Promise<void> {
    const report = await prunePoolInBatchesAsync(
      this.database,
      knownSourceIds,
      this.pruneLimits(),
      control,
    );
    this.onWrite?.({ kind: 'prune', ...report });
  }

  async pruneClusterKeysAsync(control?: PruneControl): Promise<void> {
    const report = await pruneClusterKeysInBatchesAsync(this.database, this.pruneLimits(), control);
    this.onWrite?.({ kind: 'prune', ...report });
  }

  private pruneLimits(): PruneLimits {
    return { chunkRows: this.writeChunkSize, budgetMs: this.writeBudgetMs };
  }

  private prepareClusterUpsert() {
    return this.database.prepare(
      `INSERT INTO vacancy_clusters (
         id, fingerprint, title, company, cluster_json, items_count, updated_at, representative
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET
         fingerprint = excluded.fingerprint,
         title = excluded.title,
         company = excluded.company,
         cluster_json = excluded.cluster_json,
         items_count = excluded.items_count,
         updated_at = excluded.updated_at,
         representative = excluded.representative`,
    );
  }

  private markCatalogSeen(
    clusterId: string,
    processedAt = Date.now(),
    statement?: { run(...values: SQLInputValue[]): unknown },
  ): void {
    const markSeen =
      statement ??
      this.database.prepare(
        `INSERT INTO catalog_entries_seen (cluster_id, processed_at) VALUES (?, ?)
         ON CONFLICT(cluster_id) DO UPDATE SET processed_at = excluded.processed_at`,
      );
    markSeen.run(clusterId, processedAt);
  }

  private upsertCatalogEntry(cluster: VacancyCluster): void {
    writeCatalogEntry(cluster, prepareCatalogProjectionStatements(this.database));
  }

  private persistCatalogProjectionBatch(
    rows: ReadonlyArray<{ rowid: number; id: string; cluster_json: string }>,
  ): void {
    const statements = prepareCatalogProjectionStatements(this.database);
    this.inTransaction(() => {
      for (const row of rows) {
        try {
          const parsed = JSON.parse(row.cluster_json) as VacancyCluster;
          if (parsed && typeof parsed.id === 'string') {
            writeCatalogEntry(parsed, statements);
          } else {
            statements.remove.run(row.id);
            this.markCatalogSeen(row.id, Date.now(), statements.markSeen);
          }
        } catch {
          // A corrupt cluster is not a public entry. Marking its row seen keeps
          // one bad snapshot from preventing the projection from completing.
          statements.remove.run(row.id);
          this.markCatalogSeen(row.id, Date.now(), statements.markSeen);
        }
      }
      this.database
        .prepare(
          `UPDATE catalog_projection_state
              SET cursor_rowid = ?, completed = 0, updated_at = ?
            WHERE id = 1`,
        )
        .run(rows[rows.length - 1]!.rowid, Date.now());
    });
  }

  /** One bounded pass over durable cluster JSON; public reads never call this. */
  backfillCatalogEntriesStep(chunk: number = CATALOG_BACKFILL_CHUNK): number {
    if (this.catalogBackfillComplete) return 0;
    const boundedChunk = Math.max(1, Math.min(Math.trunc(chunk), 1_000));
    // Completion is sticky. Without this guard a timer tick reset the cursor
    // to zero and rewrote the first 500 clusters forever, eventually starving
    // the production HTTP event loop (B229).
    if (this.pendingCatalogEntries() === 0) {
      const maxRow = this.database
        .prepare('SELECT coalesce(max(rowid), 0) AS rowid FROM vacancy_clusters')
        .get() as { rowid: number };
      this.catalogBackfillCursor = maxRow.rowid;
      this.catalogBackfillComplete = true;
      this.database
        .prepare(
          `UPDATE catalog_projection_state
              SET cursor_rowid = ?, completed = 1, updated_at = ?
            WHERE id = 1`,
        )
        .run(maxRow.rowid, Date.now());
      return 0;
    }
    const rows = this.database
      .prepare(
        `SELECT rowid, id, cluster_json
           FROM vacancy_clusters
          WHERE rowid > ?
          ORDER BY rowid ASC
          LIMIT ?`,
      )
      .all(this.catalogBackfillCursor, boundedChunk) as unknown as Array<{
      rowid: number;
      id: string;
      cluster_json: string;
    }>;

    if (rows.length === 0) {
      const maxRow = this.database
        .prepare('SELECT coalesce(max(rowid), 0) AS rowid FROM vacancy_clusters')
        .get() as { rowid: number };
      this.catalogBackfillCursor = maxRow.rowid;
      this.catalogBackfillComplete = true;
      this.database
        .prepare(
          `UPDATE catalog_projection_state
              SET cursor_rowid = ?, completed = 1, updated_at = ?
            WHERE id = 1`,
        )
        .run(maxRow.rowid, Date.now());
      return 0;
    }

    this.persistCatalogProjectionBatch(rows);
    this.catalogBackfillCursor = rows[rows.length - 1]!.rowid;
    return rows.length;
  }

  pendingCatalogEntries(): number {
    const row = this.database
      .prepare(
        `SELECT count(*) AS n
           FROM vacancy_clusters c
           LEFT JOIN catalog_entries_seen s ON s.cluster_id = c.id
          WHERE s.cluster_id IS NULL`,
      )
      .get() as { n: number };
    return row.n;
  }

  catalogProjectionReady(): boolean {
    return this.catalogBackfillComplete || this.pendingCatalogEntries() === 0;
  }

  /**
   * Подборка кандидата в голову очереди текста hh (01.11): `rank` — место в подборке.
   * Строка, уже стоящая в очереди, берёт лучшее из мест.
   */
  requestHhTextPriority(
    vacancyIds: readonly string[],
    baseRank = 0,
    nowMs: number = Date.now(),
  ): void {
    const ids = vacancyIds
      .filter((id) => id.startsWith(`${HH_SEARCH_SOURCE_ID}:`))
      .slice(0, HH_TEXT_PRIORITY_MAX_IDS);
    if (ids.length === 0) return;
    const insert = this.database.prepare(
      `INSERT INTO hh_text_priority (vacancy_id, rank, requested_ms) VALUES (?, ?, ?)
       ON CONFLICT(vacancy_id) DO UPDATE SET rank = min(rank, excluded.rank),
         requested_ms = excluded.requested_ms`,
    );
    this.inTransaction(() => ids.forEach((id, index) => insert.run(id, baseRank + index, nowMs)));
  }

  /**
   * Голова очереди подборок: живые hh-записи без текста. Строки, которым текст уже
   * не нужен (дочитан, снят, удалён из пула), уходят из очереди тут же.
   */
  peekHhTextPriority(limit: number): string[] {
    const want = Math.max(1, Math.min(Math.trunc(limit), 100));
    const rows = this.database
      .prepare(
        `SELECT q.vacancy_id AS id,
                CASE WHEN p.id IS NOT NULL AND ${HH_NEEDS_PRIORITY_TEXT} THEN 1 ELSE 0 END AS need
           FROM hh_text_priority q
           LEFT JOIN vacancy_pool p ON p.id = q.vacancy_id
          ORDER BY q.rank ASC, q.requested_ms DESC
          LIMIT ?`,
      )
      .all(want * 4) as Array<{ id: string; need: number }>;
    const done = rows.filter((row) => row.need !== 1).map((row) => row.id);
    if (done.length > 0) this.dropHhTextPriority(done);
    return rows
      .filter((row) => row.need === 1)
      .slice(0, want)
      .map((row) => row.id);
  }

  /** B797: верх подборки в сверку живости. */
  requestSelectionLiveness(
    request: readonly string[] | SelectionPlaces,
    nowMs: number = Date.now(),
  ): void {
    requestSelectionLiveness(this.database, request, nowMs);
  }

  closedSelection(): ReadonlySet<string> {
    return closedSelection(this.database);
  }

  closedSelectionAsync(): Promise<ReadonlySet<string>> {
    return this.closedSelectionMemo();
  }

  selectionRecentlyTried(id: string, nowMs: number = Date.now()): boolean {
    return recentlyTried(this.database, id, nowMs);
  }

  selectionRecentlyChecked(id: string, nowMs: number = Date.now()): boolean {
    return recentlyChecked(this.database, id, nowMs);
  }

  dueSelectionLiveness(limit: number, nowMs: number = Date.now()): string[] {
    return dueSelectionLiveness(this.database, limit, nowMs);
  }

  markSelectionLivenessTried(
    vacancyId: string,
    nowMs: number = Date.now(),
    retryInMs?: number,
  ): void {
    markSelectionLivenessTried(this.database, vacancyId, nowMs, retryInMs);
  }

  markSelectionLivenessChecked(vacancyId: string, nowMs: number = Date.now()): void {
    markSelectionLivenessChecked(this.database, vacancyId, nowMs);
  }

  dropHhTextPriority(vacancyIds: readonly string[]): void {
    const remove = this.database.prepare('DELETE FROM hh_text_priority WHERE vacancy_id = ?');
    for (const id of vacancyIds) remove.run(id);
  }

  /** B791: подборки и открытые карточки первыми в дочитке площадок без текста в списке. */
  requestDetailTextPriority(
    vacancyIds: readonly string[],
    baseRank = 0,
    nowMs: number = Date.now(),
  ): void {
    if (vacancyIds.length === 0) return;
    this.inTransaction(() => requestDetailTextPriority(this.database, vacancyIds, baseRank, nowMs));
  }

  peekDetailTextPriority(
    sourceId: string,
    limit: number,
    excludeIds: readonly string[] = [],
  ): string[] {
    return peekDetailTextPriority(this.database, sourceId, limit, excludeIds);
  }

  /** Позиция обхода текста hh (02.11): воркер перезапускается ~22 раза в сутки и шёл заново. */
  loadHhTextCursor(): string | undefined {
    const row = this.database.prepare('SELECT cursor FROM hh_text_state WHERE id = 1').get() as
      { cursor: string | null } | undefined;
    return row?.cursor ?? undefined;
  }

  saveHhTextCursor(cursor: string | undefined): void {
    this.database
      .prepare(
        `INSERT INTO hh_text_state (id, cursor) VALUES (1, ?)
         ON CONFLICT(id) DO UPDATE SET cursor = excluded.cursor`,
      )
      .run(cursor ?? null);
  }

  /**
   * Снятая hh-запись снимает и свой кластер (02.11: 75 строк ролей владельца были сняты в
   * пуле, а кластер оставался активным). Источник 13K снятых строк, партия за вызов.
   */
  archiveExpiredHhClusters(limit: number, now: () => number = () => performance.now()): number {
    const batch = Math.max(1, Math.trunc(limit));
    const startedAt = now();
    let archived = 0;
    for (let window = 0; window < EXPIRED_HH_CLUSTER_MAX_WINDOWS; window += 1) {
      const step = this.archiveExpiredHhWindow(batch);
      archived += step.archived;
      if (step.stop || now() - startedAt >= EXPIRED_HH_CLUSTER_BUDGET_MS) break;
    }
    return archived;
  }

  /** Одно окно обхода; `stop` — партия полна или обход дошёл до конца. */
  private archiveExpiredHhWindow(limit: number): { archived: number; stop: boolean } {
    // B641 10.11: один запрос по всем 45K снятым строкам hh шёл 5,7 с каждые 12 с и
    // возвращал ноль. Теперь вызов смотрит окно строк индекса по rowid и идёт дальше.
    const from = this.expiredHhClusterCursor;
    const to = from + EXPIRED_HH_CLUSTER_WINDOW;
    const rows = this.database
      .prepare(
        `SELECT c.id AS id, i.rowid AS rowid FROM vacancy_pool_index i
           JOIN vacancy_clusters c ON c.id = 'cluster-' || i.id
          WHERE i.rowid > ? AND i.rowid <= ?
            AND i.source_id = '${HH_SEARCH_SOURCE_ID}' AND i.expired = 1
            AND ${notClosed('c.id')}
            AND coalesce(json_extract(c.cluster_json, '$.status'), 'active') = 'active'
          ORDER BY i.rowid
          LIMIT ?`,
      )
      .all(from, to, limit) as Array<{ id: string; rowid: number }>;
    const maxRowid = (
      this.database.prepare('SELECT max(rowid) AS m FROM vacancy_pool_index').get() as {
        m: number | null;
      }
    ).m;
    const full = rows.length >= limit;
    // Полная партия: дальше с последней строки — кластер с живым источником остаётся
    // активным и не должен держать обход (B761). Иначе — следующее окно или начало.
    const nextWindow = maxRowid !== null && to < maxRowid ? to : 0;
    this.expiredHhClusterCursor = full ? rows[rows.length - 1]!.rowid : nextWindow;
    let archived = 0;
    for (const row of rows) {
      const cluster = this.getCluster(row.id);
      if (!cluster) continue;
      const next = expireClusterSources(cluster, this.expiredMemberIds(cluster));
      if (next === cluster) continue;
      this.upsertCluster(next);
      if (next.status === 'archived') archived += 1;
    }
    return { archived, stop: full || this.expiredHhClusterCursor === 0 };
  }

  /** Снятые записи среди членов кластера, включая ту, по которой он заведён. */
  private expiredMemberIds(cluster: VacancyCluster): Set<string> {
    const expired = this.database.prepare(
      'SELECT 1 FROM vacancy_pool_index WHERE id = ? AND expired = 1',
    );
    const ids = [cluster.id.replace(/^cluster-/u, ''), ...cluster.sources.map(sourceMemberKey)];
    return new Set(ids.filter((id): id is string => Boolean(id && expired.get(id))));
  }

  /** Сколько строк подборок ещё ждут текст: для оценки времени догона. */
  countHhTextPriority(): number {
    const row = this.database.prepare('SELECT count(*) AS n FROM hh_text_priority').get() as {
      n: number;
    };
    return row.n;
  }

  /**
   * Следующие hh-записи без дочитанного текста (B535): сначала карточки
   * публичного каталога, свежие первыми, потом остальной пул. Курсор — позиция
   * в обходе; `undefined` — проход закончен. За вызов просматривается не больше
   * `HH_TEXT_SCAN_LIMIT` строк, чтобы тик не стал полным чтением пула.
   */
  loadHhTextCandidates(
    cursor: string | undefined,
    limit: number,
    clock: () => number = () => performance.now(),
  ): HhTextCandidates {
    const startedAt = clock();
    const budgetMs = this.hhFirstPass().load()
      ? HH_TEXT_SCAN_BUDGET_MS
      : HH_TEXT_FIRST_PASS_BUDGET_MS;
    const want = Math.max(1, Math.min(Math.trunc(limit), 100));
    const ids: string[] = [];
    let scanned = 0;
    let pages = 0;
    let at: HhTextPosition | undefined = parseHhTextCursor(cursor);
    while (at && ids.length < want) {
      if (scanned >= HH_TEXT_SCAN_LIMIT) break;
      if (pages > 0 && clock() - startedAt >= budgetMs) break;
      const { rows, next }: HhTextScanPage = this.hhTextPage(at, HH_TEXT_PAGE);
      if (rows.length === 0 && !next) {
        at = nextHhTextPhase(at);
        continue;
      }
      pages += 1;
      this.markHhTextSeen(rows);
      let taken = 0;
      for (const row of rows) {
        scanned += 1;
        taken += 1;
        at = { phase: at.phase, ms: row.ms, key: row.key };
        if (row.need === 1) ids.push(row.id);
        if (ids.length >= want) break;
      }
      // Строки кончились раньше куска каталога: позиция встаёт на его конец.
      if (taken === rows.length && next) at = { phase: at.phase, ...next };
    }
    if (!at) this.hhFirstPass().save({ done: true });
    return { ids, ...(at ? { cursor: formatHhTextCursor(at) } : {}) };
  }

  private hhFirstPassCursor?: PassCursor<{ done: boolean }>;

  /** Сменилось правило «нужен текст» — отметки недействительны, и проход снова первый. */
  private hhFirstPass(): PassCursor<{ done: boolean }> {
    this.hhFirstPassCursor ??= createPassCursor(this.database, {
      name: 'hh-text-first-pass',
      version: String(MARK_RULE_VERSION.hh),
      accepts: (value): value is { done: boolean } =>
        typeof (value as { done?: unknown } | null)?.done === 'boolean',
    });
    return this.hhFirstPassCursor;
  }

  /** Строки ролей активных кампаний: своя позиция, воркер берёт её первой (04.11). */
  loadHhRoleTextCandidates(
    position: string | undefined,
    limit: number,
    nowMs: number = Date.now(),
  ): HhRoleTextPage {
    const targets = this.hhTextRoleTargets(nowMs);
    if (targets.length === 0) return { ids: [], position: position ?? '' };
    // B901: отметки страницы пишутся одной транзакцией: COMMIT на проде стоит миллисекунды.
    const seen: HhTextMarkRow[] = [];
    const page = loadRoleTextPage({
      database: this.database,
      sourceId: HH_SEARCH_SOURCE_ID,
      targets,
      position,
      limit: Math.max(1, Math.min(Math.trunc(limit), 100)),
      nowMs,
      needsText: (id) => {
        const row = this.hhTextMarkRow(id);
        if (row) seen.push(row);
        return row?.need === 1;
      },
    });
    this.markHhTextSeen(seen);
    return page;
  }

  loadHhRoleTextPosition(): string | undefined {
    const row = this.database
      .prepare('SELECT position FROM hh_text_role_position WHERE id = 1')
      .get() as { position: string } | undefined;
    return row?.position;
  }

  saveHhRoleTextPosition(position: string): void {
    this.database
      .prepare(
        `INSERT INTO hh_text_role_position (id, position) VALUES (1, ?)
         ON CONFLICT(id) DO UPDATE SET position = excluded.position`,
      )
      .run(position);
  }

  /**
   * Цель кампании для очереди текста hh: функции и нижняя граница уровня, как у подбора.
   * Пишется, когда подбор кандидата считается; пустые коды цель снимают.
   */
  recordHhTextRoleTarget(
    candidateId: string,
    codes: readonly string[],
    floor: number | null,
    nowMs: number = Date.now(),
  ): void {
    if (codes.length === 0) {
      this.database
        .prepare('DELETE FROM hh_text_role_targets WHERE candidate_id = ?')
        .run(candidateId);
      return;
    }
    this.database
      .prepare(
        `INSERT INTO hh_text_role_targets (candidate_id, function_codes, level_floor, updated_ms)
         VALUES (?, ?, ?, ?)
         ON CONFLICT(candidate_id) DO UPDATE SET function_codes = excluded.function_codes,
           level_floor = excluded.level_floor, updated_ms = excluded.updated_ms`,
      )
      .run(candidateId, JSON.stringify([...codes].sort()), floor, nowMs);
    // Past its term a target no longer steers the queue; the row has no reason to stay.
    this.database
      .prepare('DELETE FROM hh_text_role_targets WHERE updated_ms < ?')
      .run(nowMs - HH_TEXT_TARGET_TTL_MS);
  }

  /** Аккаунт удалён: цель кандидата уходит вместе с ним. */
  forgetHhTextRoleTarget(candidateId: string): void {
    this.recordHhTextRoleTarget(candidateId, [], null);
    this.hhTextTargetNoted.delete(candidateId);
  }

  /** Подбор кандидата считался: его цель ведёт очередь текста hh. Пишет раз в час на цель. */
  private noteHhTextRoleTarget(
    candidateId: string,
    codes: readonly string[],
    floor: number | null,
  ): void {
    const key = `${[...codes].sort().join(',')}|${floor ?? ''}`;
    const last = this.hhTextTargetNoted.get(candidateId);
    const nowMs = Date.now();
    if (last && last.key === key && nowMs - last.ms < HH_TEXT_TARGET_REFRESH_MS) return;
    try {
      this.recordHhTextRoleTarget(candidateId, codes, floor, nowMs);
      this.hhTextTargetNoted.set(candidateId, { key, ms: nowMs });
    } catch (error) {
      // Цель — ускорение очереди текста, не условие подбора: подбор идёт дальше.
      console.warn(
        JSON.stringify({
          event: 'hh-text-role-target-failed',
          errorName: error instanceof Error ? error.name : 'UnknownError',
        }),
      );
    }
  }

  private hhTextRoleTargets(nowMs: number = Date.now()): HhTextRoleTarget[] {
    const rows = this.database
      .prepare(
        `SELECT function_codes AS codes, level_floor AS floor FROM hh_text_role_targets
          WHERE updated_ms >= ? ORDER BY updated_ms DESC LIMIT ?`,
      )
      .all(nowMs - HH_TEXT_TARGET_TTL_MS, HH_TEXT_MAX_TARGETS) as Array<{
      codes: string;
      floor: number | null;
    }>;
    return rows.flatMap((row) => {
      try {
        const codes = JSON.parse(row.codes) as unknown;
        if (!Array.isArray(codes) || codes.length === 0) return [];
        return [{ codes: codes.map(String), floor: row.floor }];
      } catch {
        return [];
      }
    });
  }

  private readonly hhStatements = new Map<string, StatementSync>();

  /** B901: `prepare` на каждую строку стоил на проде около 14 с за 10 минут. */
  private hhStatement(key: string, sql: () => string): StatementSync {
    const known = this.hhStatements.get(key);
    if (known) return known;
    ensureTextCheckMarks(this.database);
    const statement = this.database.prepare(sql());
    this.hhStatements.set(key, statement);
    return statement;
  }

  private hhMarkWriter?: (id: string, sig: string) => void;

  /** B901: текст берётся один раз на строку, проверенная по отметке не открывается вовсе. */
  private hhTextMarkRow(id: string): HhTextMarkRow | undefined {
    const needsText = hhNeedsTextOn('txt', 'pexp', 'pshort', 'phidden');
    const unseen = 'p.expired_at IS NULL AND m.id IS NULL';
    return this.hhStatement(
      'row',
      () =>
        // MATERIALIZED: иначе SQLite разворачивает подзапрос и берёт текст 13 раз на строку.
        `WITH one AS MATERIALIZED (SELECT p.id AS id, ${markSigSql('hh', 'p')} AS sig, ${unseen} AS unseen,
                        p.expired_at AS pexp,
                        CASE WHEN ${unseen} THEN json_extract(p.payload, '$.descriptionShort') END AS pshort,
                        CASE WHEN ${unseen} THEN json_extract(p.payload, '$.descriptionHidden') END AS phidden,
                        CASE WHEN ${unseen} THEN ${HH_TEXT_SQL} END AS txt
                   FROM vacancy_pool p
                   LEFT JOIN vacancy_text_check_mark m
                     ON m.scope = 'hh' AND m.id = p.id AND m.sig = ${markSigSql('hh', 'p')}
                  WHERE p.id = ?)
         SELECT id, sig, unseen AS checked,
                CASE WHEN unseen AND ${needsText} THEN 1 ELSE 0 END AS need
           FROM one`,
    ).get(id) as HhTextMarkRow | undefined;
  }

  private hhTextPage(at: HhTextPosition, size: number): HhTextScanPage {
    if (at.phase === 'catalog') return this.hhCatalogPage(at, size);
    return { rows: this.hhPoolPage(at, size) };
  }

  /** B901: строки, которым текст не нужен, в следующий раз не распаковываются. */
  private markHhTextSeen(rows: readonly HhTextMarkRow[]): void {
    const seen = rows.filter((row) => row.checked === 1 && row.need !== 1);
    if (seen.length === 0) return;
    this.hhMarkWriter ??= prepareMarkWriter(this.database, 'hh');
    const mark = this.hhMarkWriter;
    this.inTransaction(() => seen.forEach((row) => mark(row.id, row.sig as string)));
  }

  /**
   * B901: каталог проходится кусками по `HH_CATALOG_WINDOW` карточек всех площадок. Раньше один
   * оператор шёл, пока не наберёт страницу hh, и там, где карточки hh редки, держал цикл 13 с (23.12).
   */
  private hhCatalogPage(at: HhTextPosition, size: number): HhTextScanPage {
    const end = this.hhCatalogWindowEnd(at);
    const rows = this.hhCatalogRows(at, end ?? HH_CATALOG_LAST, size);
    // Полная страница: внутри куска строки ещё остались.
    return { rows, ...(end && rows.length < size ? { next: end } : {}) };
  }

  /** Последняя карточка куска; `undefined` — до конца каталога меньше куска. Читает только индекс. */
  private hhCatalogWindowEnd(at: HhTextPosition): HhTextKey | undefined {
    return this.hhStatement(
      'catalog-end',
      () =>
        `SELECT published_ms AS ms, entry_key AS key FROM catalog_entries
          WHERE status = 'active' AND published_ms <= ? AND (published_ms < ? OR entry_key > ?)
          ORDER BY published_ms DESC, entry_key ASC
          LIMIT 1 OFFSET ${HH_CATALOG_WINDOW - 1}`,
    ).get(at.ms, at.ms, at.key) as HhTextKey | undefined;
  }

  /** B761: отдельное `published_ms <= ?` даёт индексу прыгнуть к курсору; с одним `OR` проход рос квадратично. */
  private hhCatalogRows(at: HhTextPosition, end: HhTextKey, size: number): HhTextRow[] {
    const needsText = hhNeedsTextOn('txt', 'pexp', 'pshort', 'phidden');
    const unseen = 'p.id IS NOT NULL AND p.expired_at IS NULL AND m.id IS NULL';
    return this.hhStatement(
      'catalog',
      () =>
        `SELECT id, ms, key, sig, unseen AS checked,
                CASE WHEN unseen AND ${needsText} THEN 1 ELSE 0 END AS need
             FROM (SELECT substr(c.cluster_id, 9) AS id, c.published_ms AS ms, c.entry_key AS key,
                          ${markSigSql('hh', 'p')} AS sig, ${unseen} AS unseen, p.expired_at AS pexp,
                          CASE WHEN ${unseen} THEN json_extract(p.payload, '$.descriptionShort') END AS pshort,
                          CASE WHEN ${unseen} THEN json_extract(p.payload, '$.descriptionHidden') END AS phidden,
                          CASE WHEN ${unseen} THEN ${HH_TEXT_SQL} END AS txt
                     FROM catalog_entries c
                     LEFT JOIN vacancy_pool p
                       ON p.id = substr(c.cluster_id, 9) AND p.source_id = '${HH_SEARCH_SOURCE_ID}'
                     LEFT JOIN vacancy_text_check_mark m
                       ON m.scope = 'hh' AND m.id = p.id AND m.sig = ${markSigSql('hh', 'p')}
                    WHERE c.status = 'active'
                      AND c.cluster_id >= 'cluster-${HH_SEARCH_SOURCE_ID}:'
                      AND c.cluster_id < 'cluster-${HH_SEARCH_SOURCE_ID};'
                      AND c.published_ms <= ? AND (c.published_ms < ? OR c.entry_key > ?)
                      AND c.published_ms >= ? AND (c.published_ms > ? OR c.entry_key <= ?)
                    ORDER BY c.published_ms DESC, c.entry_key ASC
                    LIMIT ?)`,
    ).all(at.ms, at.ms, at.key, end.ms, end.ms, end.key, size) as unknown as HhTextRow[];
  }

  private hhPoolPage(at: HhTextPosition, size: number): HhTextRow[] {
    const needsText = hhNeedsTextOn('txt', 'pexp', 'pshort', 'phidden');
    const unseen = 'c.cluster_id IS NULL AND p.expired_at IS NULL AND m.id IS NULL';
    return this.hhStatement(
      'pool',
      () =>
        `SELECT id, ms, key, sig, unseen AS checked,
                CASE WHEN unseen AND ${needsText} THEN 1 ELSE 0 END AS need
           FROM (SELECT i.id AS id, i.published_ms AS ms, i.id AS key, p.expired_at AS pexp,
                        ${markSigSql('hh', 'p')} AS sig, ${unseen} AS unseen,
                        CASE WHEN ${unseen} THEN json_extract(p.payload, '$.descriptionShort') END AS pshort,
                        CASE WHEN ${unseen} THEN json_extract(p.payload, '$.descriptionHidden') END AS phidden,
                        CASE WHEN ${unseen} THEN ${HH_TEXT_SQL} END AS txt
                   FROM vacancy_pool_index i
                   JOIN vacancy_pool p ON p.id = i.id
                   LEFT JOIN catalog_entries c ON c.cluster_id = 'cluster-' || i.id
                   LEFT JOIN vacancy_text_check_mark m
                     ON m.scope = 'hh' AND m.id = p.id AND m.sig = ${markSigSql('hh', 'p')}
                  WHERE i.source_id = '${HH_SEARCH_SOURCE_ID}' AND i.expired = 0
                    AND i.published_ms <= ? AND (i.published_ms < ? OR i.id > ?)
                  ORDER BY i.published_ms DESC, i.id ASC
                  LIMIT ?)`,
    ).all(at.ms, at.ms, at.key, size) as unknown as HhTextRow[];
  }

  /**
   * Обходы за текстом идут по одному, и оборот цикла занимают не дольше `TEXT_SCANS_TURN_MS`. По обходу
   * на оборот было мало: оборот на проде длится 1,5 с, и двести площадок ждали пять минут (B886, 22.12).
   */
  private textScans: Promise<unknown> = Promise.resolve();
  private textScansTurnMs = 0;

  private textNeedFill?: ReturnType<typeof createTextNeedFill>;

  private get fillTextNeed(): ReturnType<typeof createTextNeedFill> {
    this.textNeedFill ??= createTextNeedFill(this.database, (operation) =>
      this.inTransaction(operation),
    );
    return this.textNeedFill;
  }

  /** B891: один кусок заполнения очереди «текст нужен» для строк, записанных до неё. */
  fillTextNeedSlice(now?: () => number, budgetMs?: number, windowRows?: number): TextNeedSlice {
    return this.fillTextNeed(now, budgetMs, windowRows);
  }

  /**
   * Живые записи площадки без дочитанного текста, новые первыми (B535). B891: очередь «текст
   * нужен» ведёт запись вакансии, обход читает только её строки и только их текст; прежний
   * обход распаковывал текст каждой строки площадки с самой новой (40 с за 10 минут на проде).
   */
  loadVacanciesWithoutFullText(
    sourceId: string,
    limit: number,
    excludeIds: readonly string[],
  ): Promise<UnifiedVacancy[]> {
    const scan = this.textScans.then(async () => {
      if (this.textScansTurnMs >= TEXT_SCANS_TURN_MS) {
        await nextTurn();
        this.textScansTurnMs = 0;
      }
      const startedAt = performance.now();
      try {
        return await this.scanWithoutFullText(sourceId, limit, excludeIds);
      } finally {
        this.textScansTurnMs += performance.now() - startedAt;
      }
    });
    // Отказ получает вызвавший; очередь следующих обходов он не обрывает.
    this.textScans = scan.catch(() => undefined);
    return scan;
  }

  private async scanWithoutFullText(
    sourceId: string,
    limit: number,
    excludeIds: readonly string[],
  ): Promise<UnifiedVacancy[]> {
    const want = Math.max(1, Math.min(Math.trunc(limit), 100));
    const excluded = new Set(excludeIds);
    const queue = this.database.prepare(
      `SELECT n.rowid AS position, n.published_ms AS ms, n.id AS id
         FROM vacancy_text_need n JOIN vacancy_pool p ON p.id = n.id AND p.expired_at IS NULL
        WHERE n.source_id = ?1 AND n.published_ms <= ?2
          AND (n.published_ms < ?2 OR (n.published_ms = ?2 AND n.rowid < ?3))
        ORDER BY n.published_ms DESC, n.rowid DESC LIMIT ?4`,
    );
    const payload = this.database.prepare(
      `SELECT ${poolPayload()} AS payload FROM vacancy_pool WHERE id = ?`,
    );
    const stale = this.database.prepare('DELETE FROM vacancy_text_need WHERE id = ?');
    const found: UnifiedVacancy[] = [];
    let belowMs = Number.MAX_SAFE_INTEGER;
    let belowRow = Number.MAX_SAFE_INTEGER;
    while (found.length < want) {
      const rows = queue.all(
        sourceId,
        belowMs,
        belowRow,
        want + excluded.size,
      ) as unknown as Array<{
        position: number;
        ms: number;
        id: string;
      }>;
      if (rows.length === 0) break;
      for (const row of rows) {
        belowMs = row.ms;
        belowRow = row.position;
        if (excluded.has(row.id) || found.length >= want) continue;
        const stored = payload.get(row.id) as { payload: string } | undefined;
        const vacancy = stored ? parseVacancy(stored.payload) : undefined;
        if (!vacancy) continue;
        // Текст у записи уже есть: очередь отстала от строки, её чинит сам обход.
        if (needsFullText(vacancy, sourceId)) found.push(vacancy);
        else stale.run(row.id);
      }
      if (found.length < want) await nextTurn();
    }
    return found;
  }

  /** B891: из заданных карточек каталога (id кластеров) те, что отмечены «текста нет»; пул не читается. */
  catalogClustersWithoutText(clusterIds: readonly string[]): ReadonlySet<string> {
    return readCatalogTextMarks(this.database, clusterIds);
  }

  /** B891: текст пришёл — карточка возвращается в каталог и получает выжимку, не дожидаясь круга. */
  textArrived(poolId: string): void {
    unhideCatalogText(this.database, poolId);
    for (const cluster of clustersWithArrivedExcerpt(this.database, poolId)) {
      this.retargetClusterText(cluster);
    }
  }

  /** B891: площадки, где есть карточка без текста, открытая человеком или из подборки. */
  sourcesWithDetailTextPriority(sinceMs = 0): string[] {
    return sourcesWithDetailTextPriority(this.database, sinceMs);
  }

  hostChallengePauses(): HostChallengePauses {
    return createHostChallengePauses(this.database);
  }

  settleDetailTextPriority(vacancyIds: readonly string[], nowMs: number = Date.now()): void {
    settleDetailTextPriority(this.database, vacancyIds, nowMs);
  }

  /** B974: страница-список; новая при `on` закрывается (`true`). Занятая база чтение не роняет. */
  noteListPage(page: { readonly id: string; readonly url: string }): boolean {
    const mode = listPageMode(process.env.OPENQAREER_LIST_PAGE);
    if (mode !== 'count' && mode !== 'on') return false;
    let retire = false;
    try {
      this.inTransaction(() => {
        retire = noteListPage(this.database, page, mode, Date.now());
      });
      if (retire) this.retireConfirmed([page.id], new Date().toISOString());
    } catch (error: unknown) {
      console.warn(
        JSON.stringify({ event: 'list_page_write_failed', id: page.id, error: `${error}` }),
      );
      return false;
    }
    if (retire) logGoneEvidence('list_page', { id: page.id, url: page.url, status: 200 });
    return retire;
  }

  markTextAbsent(vacancies: readonly UnifiedVacancy[]): void {
    this.inTransaction(() => markTextAbsent(this.database, vacancies, Date.now()));
  }

  /** B886: площадки с записями в очереди на текст; B901: читаются в своём потоке. */
  sourcesNeedingText(): Promise<ReadonlySet<string>> {
    return readSourcesNeedingText(this.database);
  }

  hasTextNeed(sourceId: string): boolean {
    return hasTextNeed(this.database, sourceId);
  }

  /**
   * B891: дозаполнение сотен тысяч текстов растит базу. Запас (диск + свободные страницы) ниже
   * `TEXT_BACKFILL_MIN_ROOM_MB` останавливает его: приём новых вакансий встаёт на 6 ГБ, до этого запас
   * остаётся сбору. Сжатие `vacancy_pool_text` возвращает место, и дозаполнение идёт дальше.
   */
  hasRoomForTextBackfill(): boolean {
    return this.textFillGateState().open;
  }

  /** B891: почему дозаполнение стоит: WAL выше порога, нет места или идёт перенос строк. Для журнала. */
  textFillGateState(): {
    open: boolean;
    wal: boolean;
    room: boolean;
    walMb: number;
    moving?: boolean;
  } {
    const walMb = readDiskCapacity(this.database.location() ?? undefined)?.walSizeMb ?? 0;
    const wal = this.fillWalGate(walMb);
    const room = hasWriteRoomMb(this.database, TEXT_BACKFILL_MIN_ROOM_MB);
    const moving = matchMoveHoldsFill(this.database);
    return { open: wal && room && !moving, wal, room, walMb: Math.round(walMb), moving };
  }

  /** Те из `ids` площадки, что живы и всё ещё без текста; порядок — как у `ids` (B761). */
  reloadVacanciesWithoutFullText(sourceId: string, ids: readonly string[]): UnifiedVacancy[] {
    const statement = this.database.prepare(
      `SELECT ${poolPayload()} AS payload FROM vacancy_pool
        WHERE id = ? AND source_id = ? AND expired_at IS NULL
          AND length(trim(coalesce(json_extract(${poolPayload()}, '$.fullDescription'), ''))) = 0`,
    );
    return ids
      .map((id) => statement.get(id, sourceId) as { payload: string } | undefined)
      .map((row) => (row ? parseVacancy(row.payload) : undefined))
      .filter((vacancy): vacancy is UnifiedVacancy => vacancy !== undefined);
  }

  /**
   * Один шаг обогащения вакансий с описанием, но без ключевых навыков (B307).
   * Идёт пачками по `rowid`, не перегружая память и уступая цикл событий.
   */
  backfillDescriptionSkillsStep(chunk = 100): {
    inspected: number;
    updated: number;
    passFinished: boolean;
  } {
    const boundedChunk = Math.max(1, Math.min(Math.trunc(chunk), 1_000));
    const rows = this.database
      .prepare(
        `SELECT rowid, id, source_id, ${poolPayload()} AS payload, expired_at
           FROM vacancy_pool
          WHERE rowid > ?
          ORDER BY rowid ASC
          LIMIT ?`,
      )
      .all(this.descriptionSkillsCursor, boundedChunk) as unknown as Array<{
      rowid: number;
      id: string;
      source_id: string;
      payload: string;
      expired_at: string | null;
    }>;

    if (rows.length === 0) {
      this.descriptionSkillsCursor = 0;
      return { inspected: 0, updated: 0, passFinished: true };
    }

    this.descriptionSkillsCursor = rows[rows.length - 1]!.rowid;
    const toUpdate = this.collectDescriptionSkillsUpdates(rows);
    this.applyDescriptionSkillsUpdates(toUpdate);

    return {
      inspected: rows.length,
      updated: toUpdate.length,
      passFinished: false,
    };
  }

  private collectDescriptionSkillsUpdates(
    rows: ReadonlyArray<{
      id: string;
      source_id: string;
      payload: string;
      expired_at: string | null;
    }>,
  ): Array<{ vacancy: UnifiedVacancy; sourceId: string; isExpired: boolean }> {
    const toUpdate: Array<{ vacancy: UnifiedVacancy; sourceId: string; isExpired: boolean }> = [];
    for (const row of rows) {
      const vacancy = parseVacancy(row.payload);
      if (!vacancy) continue;
      const desc = vacancy.fullDescription ?? vacancy.description;
      if (desc && (vacancy.requiredSkills?.length ?? 0) === 0) {
        const newSkills = extractSkillsFromText(desc);
        if (newSkills.length > 0) {
          toUpdate.push({
            vacancy: { ...vacancy, requiredSkills: newSkills },
            sourceId: row.source_id,
            isExpired: row.expired_at !== null,
          });
        }
      }
    }
    return toUpdate;
  }

  private applyDescriptionSkillsUpdates(
    toUpdate: ReadonlyArray<{ vacancy: UnifiedVacancy; sourceId: string; isExpired: boolean }>,
  ): void {
    if (toUpdate.length === 0) return;
    const updatePool = this.database.prepare('UPDATE vacancy_pool SET payload = ? WHERE id = ?');
    const writeText = poolTextWriter(this.database);
    const index = this.prepareIndexUpsert();
    const textNeed = prepareTextNeedSync(this.database);
    const projection = matchRowWriter(this.database);

    this.inTransaction(() => {
      for (const item of toUpdate) {
        const packed = packPayload(JSON.stringify(item.vacancy));
        updatePool.run(packed.payload, item.vacancy.id);
        writeText(item.vacancy.id, packed.textPack);
        index.run(...indexColumns(item.vacancy, item.sourceId), item.isExpired ? 1 : 0);
        textNeed(item.vacancy, item.sourceId);
        projection(item.vacancy.id, clusterProjectionOf(item.vacancy));
      }
    });
  }

  forIntake(batch: readonly UnifiedVacancy[]): readonly UnifiedVacancy[] {
    return closedCardIntake(this.database, batch, this.clock());
  }

  movedCards(clusterIds: readonly string[]): ReadonlySet<string> {
    return movedCardIds(this.database, clusterIds);
  }

  /** B996: карточки, закрытые для приёма. */
  private closedCards(): ReadonlySet<string> {
    return closedCardIds(this.database);
  }

  saveClusters(clusters: VacancyCluster[]): void {
    const closed = this.closedCards();
    const open = clusters.filter((cluster) => !closed.has(cluster.id));
    if (open.length === 0) return;
    const writer = this.clusterWriter();
    this.writeInPortions(open, writer.prepare, writer.write);
  }

  /** Поглотивший кластер и удаление поглощённых идут одной транзакцией: читатель не видит запись дважды. */
  mergeClusters(all: readonly ClusterMerge[]): void {
    const closed = this.closedCards();
    // Слияние с закрытой карточкой не идёт целиком: иначе поглощённая пропала бы без преемника.
    const merges = all.filter(
      ({ kept, goneIds }) => !closed.has(kept.id) && !goneIds.some((id) => closed.has(id)),
    );
    if (merges.length === 0) return;
    // Слияния идут сразу за записью партии: зазор нужен и между этими двумя вызовами.
    this.clusterWritePause?.();
    const writer = this.clusterWriter();
    const { mode = 'off', onAbsorb } = this.absorbRedirects ?? {};
    const redirects =
      mode === 'count' || mode === 'on' ? prepareAbsorbRedirects(this.database, mode) : undefined;
    this.writeInPortions(
      merges,
      ({ kept, goneIds }) => ({ kept: writer.prepare(kept), goneIds }),
      ({ kept, goneIds }) => {
        const writeKept = () => writer.write(kept);
        if (redirects) redirects.follow(goneIds, kept.cluster, writeKept);
        else writeKept();
        for (const id of goneIds) {
          this.deleteClusterRows(id);
          writer.touched(id);
        }
      },
    );
    if (redirects) onAbsorb?.(redirects.tally());
  }

  /**
   * Строка кластера, его запись в каталоге и ключи: неделимая единица записи. `prepare` зовётся
   * до блокировки и делает всё, что не запись; `write` — внутри транзакции (B702).
   */
  private clusterWriter() {
    const upsert = this.prepareClusterUpsert();
    const catalog = prepareCatalogProjectionStatements(this.database);
    const keys = this.prepareClusterKeyStatements();
    // Читает прежнюю строку целиком (страницы переполнения), не поднимая её в кучу: иначе
    // их читает с диска сам UPSERT, уже под блокировкой (1,3–1,9 с на 23 МБ).
    const warm = this.database.prepare(
      'SELECT instr(cluster_json, char(1)) FROM vacancy_clusters WHERE id = ?',
    );
    const dataVersion = this.database.prepare('PRAGMA data_version');
    const version = () => (dataVersion.get() as { data_version: number }).data_version;
    const now = Date.now();
    // Свои записи `data_version` не меняют: записанный в этом вызове кластер перечитывается.
    const written = new Set<string>();
    return {
      prepare: (cluster: VacancyCluster): PreparedCluster => {
        const before = version();
        warm.get(cluster.id);
        const stored = keys.existing.all(cluster.id) as unknown as ClusterKey[];
        return prepareClusterWrite(cluster, stored, before);
      },
      write: (prepared: PreparedCluster): void => {
        const { cluster } = prepared;
        const stale = written.has(cluster.id) || version() !== prepared.version;
        upsert.run(
          cluster.id,
          cluster.id,
          cluster.canonicalTitle,
          cluster.canonicalCompany,
          prepared.json,
          cluster.vacanciesCount,
          now,
          prepared.representative,
        );
        writeCatalogEntry(cluster, catalog, prepared.entry);
        this.writeClusterKeys(cluster, keys, stale ? undefined : prepared.keys);
        written.add(cluster.id);
      },
      touched: (clusterId: string): void => {
        written.add(clusterId);
      },
    };
  }

  /**
   * Транзакция закрывается по бюджету времени (PRB-041): запись 7–17 тыс. строк
   * держала блокировку 1–3,4 с и останавливала чтения HTTP. Запись остаётся
   * синхронной: партия от чтения до записи занимает один такт и не пересекается
   * с другими писателями этого процесса. Короткие транзакции подряд соседа не
   * пропускают: busy_timeout опрашивает блокировку редко, поэтому между ними пауза.
   *
   * Деление безопасно, пока запись не переходит из кластера в кластер иначе как
   * через `mergeClusters`: сведение по ключам ищет сперва по членству, поэтому
   * другого перехода нет. Элемент не делится, так что тяжёлый кластер один может
   * превысить бюджет.
   */
  private writeInPortions<T, P>(
    items: readonly T[],
    prepare: (item: T) => P,
    write: (prepared: P) => void,
  ): void {
    let position = 0;
    let ready: P[] = [];
    while (position < items.length) {
      if (position > 0) this.clusterWritePause?.();
      // Готовим до блокировки: столько, сколько успеваем за тот же бюджет.
      const preparingSince = performance.now();
      while (
        position + ready.length < items.length &&
        (ready.length === 0 || performance.now() - preparingSince < this.writeBudgetMs)
      )
        ready = [...ready, prepare(items[position + ready.length]!)];
      let done = 0;
      this.inTransaction(() => {
        const startedAt = performance.now();
        do {
          write(ready[done]!);
          done += 1;
        } while (done < ready.length && performance.now() - startedAt < this.writeBudgetMs);
      });
      position += done;
      ready = ready.slice(done);
    }
  }

  private prepareClusterKeyStatements() {
    return {
      existing: this.database.prepare(
        'SELECT kind, key FROM vacancy_cluster_keys WHERE cluster_id = ?',
      ),
      remove: this.database.prepare(
        'DELETE FROM vacancy_cluster_keys WHERE cluster_id = ? AND kind = ? AND key = ?',
      ),
      insert: this.database.prepare(
        'INSERT OR IGNORE INTO vacancy_cluster_keys (kind, key, cluster_id) VALUES (?, ?, ?)',
      ),
    };
  }

  /**
   * Ключи следуют за кластером. Прод 10.12: кластеры в 4–10 тысяч ключей переписывались целиком
   * при каждой записи (29–33 тысячи записей, блокировка 1,3–5 с, 522 раза за сутки; сосед по базе
   * ждал её в цикле событий). Теперь пишется только разность: итоговый набор ключей тот же.
   */
  private writeClusterKeys(
    cluster: VacancyCluster,
    statements = this.prepareClusterKeyStatements(),
    ready?: ClusterKeyDiff,
  ): void {
    const diff =
      ready ??
      clusterKeyDiff(cluster, statements.existing.all(cluster.id) as unknown as ClusterKey[]);
    for (const { kind, key } of diff.remove) statements.remove.run(cluster.id, kind, key);
    for (const { kind, key } of diff.insert) statements.insert.run(kind, key, cluster.id);
  }

  private deleteClusterKeys(clusterId: string): void {
    this.database.prepare('DELETE FROM vacancy_cluster_keys WHERE cluster_id = ?').run(clusterId);
  }

  /**
   * Кластеры, которые задели ключи партии (B230): любое прямое совпадение
   * (отпечаток, ссылка, ATS, член) или общий токен работодателя И общий
   * токен названия — ровно то, что `ClusterIndex.candidates` находит в куче.
   * Возвращает в порядке создания, как и индекс: при нескольких кандидатах
   * побеждает старший.
   */
  loadClustersByKeys(lookups: readonly VacancyClusterLookup[]): VacancyCluster[] {
    return this.loadClustersByIds(this.candidateClusterIds(lookups));
  }

  /**
   * Представители кандидатов без чтения JSON: строки ключей, сгруппированные по
   * кластеру. Партия сравнивается с ними, и только совпавший кластер читается
   * целиком (`getCluster`) — куча растёт с числом совпадений, не кандидатов.
   */
  loadClusterRepresentatives(lookups: readonly VacancyClusterLookup[]): ClusterRepresentative[] {
    const ids = this.candidateClusterIds(lookups);
    const found = new Map<string, ClusterRepresentative>();
    const chunk = 500;
    for (let offset = 0; offset < ids.length; offset += chunk) {
      const slice = ids.slice(offset, offset + chunk);
      const marks = slice.map(() => '?').join(', ');
      const rows = this.database
        .prepare(`SELECT id, representative FROM vacancy_clusters WHERE id IN (${marks})`)
        .all(...slice) as unknown as Array<{ id: string; representative: string | null }>;
      for (const row of rows) {
        if (!row.representative) continue;
        const parsed = parseRepresentative(row.id, row.representative);
        if (parsed) found.set(row.id, parsed);
      }
    }
    // Порядок создания, как у индекса в куче: при нескольких кандидатах — старший.
    return ids.filter((id) => found.has(id)).map((id) => found.get(id)!);
  }

  /** Id кластеров-кандидатов в порядке `rowid` — порядке создания. */
  private candidateClusterIds(lookups: readonly VacancyClusterLookup[]): string[] {
    const ids = new Set<string>();
    const bucketSizes = new Map<string, number>();
    // B761: в срезе ATS-доски одна компания и горстка названий — пара читается раз за партию.
    const pairs = new Map<string, readonly string[]>();
    const direct = this.database.prepare(
      'SELECT cluster_id FROM vacancy_cluster_keys WHERE kind = ? AND key = ?',
    );
    for (const lookup of lookups) {
      for (const { kind, key } of lookup.direct) {
        for (const row of direct.all(kind, key) as unknown as Array<{ cluster_id: string }>) {
          ids.add(row.cluster_id);
        }
      }
      if (lookup.companyTokens.length === 0 || lookup.titleTokens.length === 0) continue;
      for (const id of this.clustersSharingCompanyAndTitle(lookup, bucketSizes, pairs)) {
        ids.add(id);
      }
    }
    // До чтения строк: представитель гиганта сам весит мегабайты (B996).
    const closed = this.closedCards();
    return this.orderByCreation(Array.from(ids).filter((id) => !closed.has(id)));
  }

  private orderByCreation(ids: readonly string[]): string[] {
    const ordered: Array<{ rowid: number; id: string }> = [];
    const chunk = 500;
    for (let offset = 0; offset < ids.length; offset += chunk) {
      const slice = ids.slice(offset, offset + chunk);
      const marks = slice.map(() => '?').join(', ');
      const rows = this.database
        .prepare(`SELECT rowid, id FROM vacancy_clusters WHERE id IN (${marks})`)
        .all(...slice) as unknown as Array<{ rowid: number; id: string }>;
      ordered.push(...rows);
    }
    return ordered.sort((a, b) => a.rowid - b.rowid).map((row) => row.id);
  }

  /**
   * «Общий токен работодателя И общий токен названия» — обход со стороны
   * меньшего множества, как в `ClusterIndex.sameCompanyAndTitle`: у крупного
   * работодателя тысячи кластеров, а токен «dev» есть у половины пула.
   * `INTERSECT` считал бы обе стороны целиком на каждую запись.
   */
  private clustersSharingCompanyAndTitle(
    lookup: VacancyClusterLookup,
    bucketSizes: Map<string, number>,
    pairs: Map<string, readonly string[]>,
  ): readonly string[] {
    const company = this.matchTokens('company_token', lookup.companyTokens, bucketSizes);
    if (company.size === 0) return [];
    const title = this.matchTokens('title_token', lookup.titleTokens, bucketSizes);
    if (title.size === 0) return [];
    const pairKey = `${[...company.keys].sort().join('\u0001')}\u0000${[...title.keys].sort().join('\u0001')}`;
    const known = pairs.get(pairKey);
    if (known) return known;
    const found = this.companyAndTitleNeighbours(company, title);
    pairs.set(pairKey, found);
    return found;
  }

  private companyAndTitleNeighbours(
    company: { keys: readonly string[]; size: number },
    title: { keys: readonly string[]; size: number },
  ): readonly string[] {
    const [outerKind, outerKeys, innerKind, innerKeys] =
      company.size <= title.size
        ? (['company_token', company.keys, 'title_token', title.keys] as const)
        : (['title_token', title.keys, 'company_token', company.keys] as const);
    const outerMarks = outerKeys.map(() => '?').join(', ');
    const innerMarks = innerKeys.map(() => '?').join(', ');
    // B761 25.11, прод: при близких корзинах точечная проверка каждого кластера бьёт по
    // разным страницам индекса (в среднем 25 мс, до 456), две корзины подряд — 1,4 мс, до 10.
    const comparable =
      Math.max(company.size, title.size) <=
      Math.min(company.size, title.size) * COMPARABLE_BUCKET_RATIO;
    const rows = this.database
      .prepare(
        `SELECT DISTINCT o.cluster_id AS cluster_id FROM vacancy_cluster_keys o
          WHERE o.kind = ? AND o.key IN (${outerMarks})
            AND ${
              comparable
                ? `+o.cluster_id IN (
              SELECT i.cluster_id FROM vacancy_cluster_keys i
               WHERE i.kind = ? AND i.key IN (${innerMarks})
            )`
                : `EXISTS (
              SELECT 1 FROM vacancy_cluster_keys i
               WHERE i.cluster_id = o.cluster_id AND i.kind = ? AND i.key IN (${innerMarks})
            )`
            }`,
      )
      .all(outerKind, ...outerKeys, innerKind, ...innerKeys) as unknown as Array<{
      cluster_id: string;
    }>;
    return rows.map((row) => row.cluster_id);
  }

  /**
   * B761: токены стороны для сопоставления. Корзина не меньше потолка — слово
   * вроде «group» (29 тыс. кластеров) или «manager» (95 тыс.): соседей по нему
   * обход ищет десятки миллисекунд на запись, а различает он мало. Такие токены
   * не участвуют — список берётся из счёта корзин. Если редких на стороне нет,
   * остаётся самый редкий по точному счёту: у крупного работодателя двойники
   * всё равно встречаются.
   */
  private matchTokens(
    kind: string,
    tokens: readonly string[],
    bucketSizes: Map<string, number>,
  ): { keys: readonly string[]; size: number } {
    const sized = tokens.map((key) => ({ key, size: this.bucketSize(kind, key, bucketSizes) }));
    const present = sized.filter((token) => token.size > 0);
    const rare = present.filter((token) => token.size < this.bucketSizeCap);
    if (rare.length > 0) {
      return { keys: rare.map((token) => token.key), size: sum(rare.map((token) => token.size)) };
    }
    if (present.length === 0) return { keys: [], size: 0 };
    const counted = present.map((token) => ({
      key: token.key,
      size: this.exactBucketSize(kind, token.key, bucketSizes),
    }));
    const rarest = counted.reduce((best, token) => (token.size < best.size ? token : best));
    return { keys: [rarest.key], size: rarest.size };
  }

  /**
   * Точный размер корзины — только для стороны, где все токены за потолком. B761: размер
   * помнится между партиями рядом с токенами за потолком (14 % профиля без памяти).
   */
  private exactBucketSize(kind: string, key: string, cache: Map<string, number>): number {
    const cacheKey = `exact\u0000${kind}\u0000${key}`;
    const cached = cache.get(cacheKey) ?? this.overCapTokens.exactSize(cacheKey, this.clock());
    if (cached !== undefined) return cached;
    const row = this.database
      .prepare('SELECT count(*) AS n FROM vacancy_cluster_keys WHERE kind = ? AND key = ?')
      .get(kind, key) as { n: number };
    cache.set(cacheKey, row.n);
    this.overCapTokens.rememberExact(cacheKey, row.n);
    return row.n;
  }

  /**
   * Размер корзины ключа — по индексу, с кэшем на время одной партии и с
   * потолком: чтобы выбрать меньшую сторону, точный счёт корзины «dev» на
   * сотни тысяч записей не нужен.
   */
  private bucketSize(kind: string, key: string, cache: Map<string, number>): number {
    const cacheKey = `${kind}\u0000${key}`;
    const cached = cache.get(cacheKey);
    if (cached !== undefined) return cached;
    if (this.overCapTokens.has(cacheKey, this.clock())) return this.bucketSizeCap;
    const row = this.database
      .prepare(
        `SELECT count(*) AS n FROM (
           SELECT 1 FROM vacancy_cluster_keys WHERE kind = ? AND key = ? LIMIT ${this.bucketSizeCap}
         )`,
      )
      .get(kind, key) as { n: number };
    cache.set(cacheKey, row.n);
    if (row.n >= this.bucketSizeCap) this.overCapTokens.add(cacheKey);
    return row.n;
  }

  /**
   * Действующие кластеры одного работодателя для экрана компании: токены
   * `company_token` по индексу, затем точное имя без юридической формы по
   * колонке `company` — JSON читается только у совпавших, не больше `limit`.
   */
  loadClustersByCompany(companyName: string, limit: number): VacancyCluster[] {
    const tokens = companyNameTokens(companyName);
    const wanted = companyMatchName(companyName);
    if (tokens.length === 0 || !wanted || limit <= 0) return [];
    const marks = tokens.map(() => '?').join(', ');
    const rows = this.database
      .prepare(
        `SELECT c.id AS id, c.company AS company FROM vacancy_clusters c
          WHERE c.id IN (
            SELECT cluster_id FROM vacancy_cluster_keys
             WHERE kind = 'company_token' AND key IN (${marks})
             GROUP BY cluster_id HAVING COUNT(DISTINCT key) = ?
          )
          ORDER BY c.updated_at DESC`,
      )
      .all(...tokens, tokens.length) as unknown as Array<{ id: string; company: string }>;
    const ids = rows
      .filter((row) => companyMatchName(row.company ?? '') === wanted)
      .map((row) => row.id);
    const found: VacancyCluster[] = [];
    for (let offset = 0; offset < ids.length && found.length < limit; offset += limit) {
      for (const item of this.loadClustersByIds(ids.slice(offset, offset + limit))) {
        if (item.status !== 'active' || this.isClosedCluster(item.id)) continue;
        if (found.length < limit) found.push(item);
      }
    }
    return found;
  }

  private loadClustersByIds(ids: readonly string[]): VacancyCluster[] {
    const clusters: VacancyCluster[] = [];
    const chunk = 500;
    for (let offset = 0; offset < ids.length; offset += chunk) {
      const slice = ids.slice(offset, offset + chunk);
      const marks = slice.map(() => '?').join(', ');
      const rows = this.database
        .prepare(
          `SELECT rowid, cluster_json FROM vacancy_clusters WHERE id IN (${marks}) ORDER BY rowid ASC`,
        )
        .all(...slice) as unknown as Array<{ rowid: number; cluster_json: string }>;
      for (const row of rows) {
        try {
          const parsed = JSON.parse(row.cluster_json) as VacancyCluster;
          if (parsed && typeof parsed.id === 'string') clusters.push(parsed);
        } catch {
          // Повреждённая строка — не сосед.
        }
      }
    }
    return clusters;
  }

  /**
   * Один шаг заполнения ключей по кластерам, записанным до B230. Резюмируем и
   * идемпотентен: курсор — `rowid`, шаг — одна транзакция.
   */
  backfillClusterKeysStep(chunk = CATALOG_BACKFILL_CHUNK): number {
    if (this.clusterKeysBackfillComplete) return 0;
    const boundedChunk = Math.max(1, Math.min(Math.trunc(chunk), 1_000));
    const rows = this.database
      .prepare(
        `SELECT rowid, cluster_json FROM vacancy_clusters
          WHERE rowid > ? ORDER BY rowid ASC LIMIT ?`,
      )
      .all(this.clusterKeysBackfillCursor, boundedChunk) as unknown as Array<{
      rowid: number;
      cluster_json: string;
    }>;
    if (rows.length === 0) {
      this.clusterKeysBackfillComplete = true;
      this.database
        .prepare(
          'UPDATE cluster_keys_backfill_state SET completed = 1, updated_at = ? WHERE id = 1',
        )
        .run(Date.now());
      return 0;
    }
    const statements = this.prepareClusterKeyStatements();
    const representative = this.database.prepare(
      'UPDATE vacancy_clusters SET representative = ? WHERE rowid = ?',
    );
    this.inTransaction(() => {
      for (const row of rows) {
        try {
          const parsed = JSON.parse(row.cluster_json) as VacancyCluster;
          if (parsed && typeof parsed.id === 'string') {
            this.writeClusterKeys(parsed, statements);
            representative.run(serializeRepresentative(parsed), row.rowid);
          }
        } catch {
          // Повреждённый кластер ключей не получает; проекция каталога его тоже пропускает.
        }
      }
      const last = rows[rows.length - 1]!.rowid;
      this.database
        .prepare(
          'UPDATE cluster_keys_backfill_state SET cursor_rowid = ?, updated_at = ? WHERE id = 1',
        )
        .run(last, Date.now());
      this.clusterKeysBackfillCursor = last;
    });
    return rows.length;
  }

  /** Ключи покрывают все кластеры: сведение по ключам можно включать. */
  clusterKeysReady(): boolean {
    return this.clusterKeysBackfillComplete;
  }

  replaceClusters(clusters: VacancyCluster[]): void {
    const upsert = this.prepareClusterUpsert();
    const now = Date.now();
    const currentIds = new Set(clusters.map((cluster) => cluster.id));
    this.inTransaction(() => {
      const existing = this.database
        .prepare(`SELECT id FROM vacancy_clusters WHERE ${notClosed('vacancy_clusters.id')}`)
        .all() as unknown as Array<{ id: string }>;
      for (const row of existing) {
        if (!currentIds.has(row.id)) {
          this.database.prepare('DELETE FROM vacancy_clusters WHERE id = ?').run(row.id);
          this.database.prepare('DELETE FROM catalog_entries WHERE cluster_id = ?').run(row.id);
          forgetCatalogFirstSeen(this.database, row.id);
          this.database
            .prepare('DELETE FROM catalog_entries_seen WHERE cluster_id = ?')
            .run(row.id);
          this.deleteClusterKeys(row.id);
        }
      }
      const keyStatements = this.prepareClusterKeyStatements();
      const closed = this.closedCards();
      for (const cluster of clusters) {
        if (closed.has(cluster.id)) continue;
        upsert.run(
          cluster.id,
          cluster.id,
          cluster.canonicalTitle,
          cluster.canonicalCompany,
          JSON.stringify(cluster),
          cluster.vacanciesCount,
          now,
          serializeRepresentative(cluster),
        );
        this.upsertCatalogEntry(cluster);
        this.writeClusterKeys(cluster, keyStatements);
      }
    });
  }

  loadClusters(): VacancyCluster[] {
    const rows = this.database
      .prepare('SELECT cluster_json FROM vacancy_clusters ORDER BY updated_at DESC, id ASC')
      .all() as unknown as Array<{ cluster_json: string }>;
    const clusters: VacancyCluster[] = [];
    for (const row of rows) {
      try {
        const parsed = JSON.parse(row.cluster_json) as VacancyCluster;
        if (parsed && typeof parsed.id === 'string') {
          clusters.push(parsed);
        }
      } catch {
        // Пропускаем повреждённую строку
      }
    }
    return clusters;
  }

  loadClustersPage(limit: number, offset = 0): VacancyCluster[] {
    const boundedLimit = Math.max(1, Math.min(Math.trunc(limit), 2_000));
    const boundedOffset = Math.max(0, Math.trunc(offset));
    const rows = this.database
      .prepare(
        'SELECT cluster_json FROM vacancy_clusters ORDER BY updated_at DESC, id ASC LIMIT ? OFFSET ?',
      )
      .all(boundedLimit, boundedOffset) as unknown as Array<{ cluster_json: string }>;
    const clusters: VacancyCluster[] = [];
    for (const row of rows) {
      try {
        const parsed = JSON.parse(row.cluster_json) as VacancyCluster;
        if (parsed && typeof parsed.id === 'string') clusters.push(parsed);
      } catch {
        // Ignore one malformed public row without aborting the whole page.
      }
    }
    return clusters;
  }

  /**
   * Один шаг очистки сирот (B535). Пул чистится по подтверждению и заменой среза,
   * а кластер и его карточка каталога оставались: карточка показывала вакансию,
   * которой у нас уже нет, и попадала в sitemap. Кластер удаляется, когда ни
   * одного его члена (`sourceId:externalId`, `sourceId:sourceUrl` или id
   * основателя) нет в индексе пула; похороненная запись — ещё запись. Потом
   * тот же проход снимает карточки, у которых кластера нет вовсе.
   */
  /** Окно пула после курсора: записи, ни один ключ членства которых не лежит в кластерах (B763). */
  readUnclusteredPoolPage(chunk = 500, maxUnclustered?: number): UnclusteredPoolPage {
    this.unclusteredCursor ??= createUnclusteredCatchUpCursor(this.database);
    const page = readUnclusteredPoolPage(
      this.database,
      this.unclusteredCursor.read(),
      chunk,
      parseVacancy,
      maxUnclustered,
    );
    this.unclusteredCursor.write(page.cursor);
    return page;
  }

  removeOrphanClustersStep(chunk = 500): {
    inspected: number;
    removed: number;
    passFinished: boolean;
  } {
    const size = Math.max(1, Math.min(Math.trunc(chunk), 2_000));
    this.restoreOrphanCursor();
    if (this.orphanCursor.phase === 'clusters') {
      const step = this.removeOrphanClustersPage(size);
      if (step) return step;
      this.orphanCursor = { phase: 'entries', rowid: 0 };
    }
    return this.removeOrphanEntriesPage(size);
  }

  private removeOrphanClustersPage(
    size: number,
  ): { inspected: number; removed: number; passFinished: boolean } | undefined {
    const rows = this.database
      .prepare(
        `SELECT rowid, id, cluster_json FROM vacancy_clusters
          WHERE rowid > ? AND ${notClosed('vacancy_clusters.id')} ORDER BY rowid LIMIT ?`,
      )
      .all(this.orphanCursor.rowid, size) as Array<{
      rowid: number;
      id: string;
      cluster_json: string;
    }>;
    if (rows.length === 0) return undefined;
    this.orphanCursor = { phase: 'clusters', rowid: rows[rows.length - 1]!.rowid };
    const present = this.database.prepare('SELECT expired FROM vacancy_pool_index WHERE id = ?');
    const gone: string[] = [];
    const emptyBuried: string[] = [];
    for (const row of rows) {
      const ids = clusterMemberIds(row.id, row.cluster_json);
      if (ids === null) continue;
      const records = ids.flatMap((id) => (present.get(id) ?? []) as { expired: number }[]);
      if (records.length === 0) gone.push(row.id);
      // B752: у кластера без источников от основателя осталась только снятая запись.
      else if (records.every((record) => record.expired) && hasNoSources(row.cluster_json))
        emptyBuried.push(row.id);
    }
    const orphans = [...gone, ...this.unreferencedByCandidates(emptyBuried)];
    this.deleteClustersRows(orphans);
    return { inspected: rows.length, removed: orphans.length, passFinished: false };
  }

  private unreferencedByCandidates(clusterIds: readonly string[]): string[] {
    if (clusterIds.length === 0) return [];
    const referenced = candidateReferencedClusters(this.database);
    return clusterIds.filter((id) => !referenced.has(id));
  }

  private removeOrphanEntriesPage(size: number): {
    inspected: number;
    removed: number;
    passFinished: boolean;
  } {
    const entries = this.database
      .prepare(
        `SELECT e.rowid AS rowid, e.cluster_id AS id, c.id IS NULL AS orphan
           FROM catalog_entries e LEFT JOIN vacancy_clusters c ON c.id = e.cluster_id
          WHERE e.rowid > ? ORDER BY e.rowid LIMIT ?`,
      )
      .all(this.orphanCursor.rowid, size) as Array<{ rowid: number; id: string; orphan: number }>;
    if (entries.length === 0) {
      this.orphanCursor = { phase: 'clusters', rowid: 0 };
      this.saveOrphanCursor();
      return { inspected: 0, removed: 0, passFinished: true };
    }
    this.orphanCursor = { phase: 'entries', rowid: entries[entries.length - 1]!.rowid };
    const orphans = entries.filter((entry) => entry.orphan === 1).map((entry) => entry.id);
    this.deleteClustersRows(orphans);
    return { inspected: entries.length, removed: orphans.length, passFinished: false };
  }

  /** B761: круг идёт часами, перезапуски чаще — место прохода лежит в базе. */
  private restoreOrphanCursor(): void {
    if (this.orphanState) return;
    this.orphanState = createPassCursor(this.database, {
      name: 'orphan-clusters',
      version: '1',
      accepts: isOrphanCursor,
    });
    this.orphanCursor = this.orphanState.load() ?? this.orphanCursor;
  }

  private saveOrphanCursor(): void {
    this.orphanState?.save(this.orphanCursor);
  }

  /** Удаления порции и место за ней — одной транзакцией. */
  private deleteClustersRows(clusterIds: readonly string[]): void {
    if (clusterIds.length === 0) return this.saveOrphanCursor();
    this.inTransaction(() => {
      for (const id of clusterIds) this.deleteClusterRows(id);
      this.saveOrphanCursor();
    });
  }

  private deleteClusterRows(clusterId: string): void {
    if (this.closedCards().has(clusterId)) return;
    this.deleteClusterKeys(clusterId);
    this.database.prepare('DELETE FROM vacancy_clusters WHERE id = ?').run(clusterId);
    this.database.prepare('DELETE FROM catalog_entries WHERE cluster_id = ?').run(clusterId);
    forgetCatalogFirstSeen(this.database, clusterId);
    this.database.prepare('DELETE FROM catalog_entries_seen WHERE cluster_id = ?').run(clusterId);
  }

  pruneClusterKeys(): void {
    const report = pruneClusterKeysInBatches(this.database, this.pruneLimits());
    this.onWrite?.({ kind: 'prune', ...report });
  }

  upsertCluster(cluster: VacancyCluster): void {
    if (this.closedCards().has(cluster.id)) return;
    this.inTransaction(() => {
      const upsert = this.prepareClusterUpsert();
      upsert.run(
        cluster.id,
        cluster.id,
        cluster.canonicalTitle,
        cluster.canonicalCompany,
        JSON.stringify(cluster),
        cluster.vacanciesCount,
        Date.now(),
        serializeRepresentative(cluster),
      );
      this.upsertCatalogEntry(cluster);
      this.writeClusterKeys(cluster);
    });
  }

  /**
   * B891: текст и ссылка карточки переехали на другую запись склейки. Адрес страницы остаётся тем,
   * что стоит в списках и sitemap; карточки без строки каталога он не создаёт.
   */
  retargetClusterText(cluster: VacancyCluster): void {
    if (this.closedCards().has(cluster.id)) return;
    this.inTransaction(() => {
      this.prepareClusterUpsert().run(
        cluster.id,
        cluster.id,
        cluster.canonicalTitle,
        cluster.canonicalCompany,
        JSON.stringify(cluster),
        cluster.vacanciesCount,
        Date.now(),
        serializeRepresentative(cluster),
      );
      this.writeClusterKeys(cluster);
      const stored = this.database
        .prepare('SELECT path FROM catalog_entries WHERE cluster_id = ?')
        .get(cluster.id) as { path: string } | undefined;
      const entry = catalogEntryRowOfCluster(cluster);
      if (!stored || !entry) return;
      writeCatalogEntry(cluster, prepareCatalogProjectionStatements(this.database), {
        ...entry,
        path: stored.path,
      });
    });
  }

  deleteCluster(clusterId: string): void {
    this.inTransaction(() => this.deleteClusterRows(clusterId));
  }

  countClusters(): number {
    const row = this.database.prepare('SELECT count(*) AS n FROM vacancy_clusters').get() as {
      n: number;
    };
    return row.n;
  }

  hasClusters(): boolean {
    return this.database.prepare('SELECT 1 FROM vacancy_clusters LIMIT 1').get() !== undefined;
  }

  /**
   * B485: только процесс обслуживания. Активность кластера хранится лишь в его
   * JSON, поэтому полный проход — здесь, вне HTTP, не чаще раза в 15 минут.
   */
  recomputeCatalogTotals(
    observedAt: string,
    computedAt = new Date().toISOString(),
  ): CatalogTotalsRow {
    const row = this.database
      .prepare(
        `SELECT count(*) AS n FROM vacancy_clusters
          WHERE json_extract(cluster_json, '$.status') = 'active'`,
      )
      .get() as { n: number };
    return this.writeCatalogTotals(row.n, observedAt, computedAt);
  }

  /**
   * Прод 08.11: один проход json_extract по 463 000 кластерам держал очередь
   * обслуживания до 42 с на холодном кэше. Порции по rowid с паузой между ними;
   * кластер, изменившийся между порциями, считается в своём новом виде.
   */
  async recomputeCatalogTotalsInSlices(
    observedAt: string,
    options: CatalogTotalsSliceOptions = {},
  ): Promise<CatalogTotalsRow> {
    const sliceRows = options.sliceRows ?? CATALOG_TOTALS_SLICE_ROWS;
    const pause =
      options.pause ??
      (() => new Promise<void>((done) => setTimeout(done, CATALOG_TOTALS_SLICE_PAUSE_MS)));
    const computedAt = options.computedAt ?? new Date().toISOString();
    // B641 10.11: на проде первая порция держала цикл до 4,9 с, а свод мест в
    // конце — ещё ~2 с. На файловой базе чтения идут в своём потоке, окнами (B878).
    if (this.database.location() && options.sliceRows === undefined) {
      const windowRows = options.workerSliceRows ?? CATALOG_TOTALS_SLICE_ROWS;
      const [active, { listings, total }] = await Promise.all([
        this.countActiveClustersInWorker(windowRows),
        countCatalogListingsInWindows(
          (sql, params) => readInWorker(this.database, sql, params),
          windowRows,
          citySectionsOn(this.database),
        ),
      ]);
      return this.writeCatalogTotals(
        active,
        observedAt,
        computedAt,
        listings.map(listingSummaryOf),
        total,
      );
    }
    const slice = this.database.prepare(CATALOG_ACTIVE_SLICE_SQL);
    const active = await this.countActiveClusters(
      sliceRows,
      (after) => slice.get(after, sliceRows) as unknown as ActiveSliceRow,
      pause,
    );
    return this.writeCatalogTotals(active, observedAt, computedAt);
  }

  /** B878: окно — своё короткое чтение; одно на весь проход держало снимок 337–356 с, и WAL рос. */
  private countActiveClustersInWorker(sliceRows: number): Promise<number> {
    return this.countActiveClusters(sliceRows, async (after) => {
      const params = [after, sliceRows];
      const rows = await readInWorker<ActiveSliceRow>(
        this.database,
        CATALOG_ACTIVE_SLICE_SQL,
        params,
      );
      return rows[0];
    });
  }

  private async countActiveClusters(
    sliceRows: number,
    read: (after: number) => ActiveSliceRow | undefined | Promise<ActiveSliceRow | undefined>,
    pause: () => Promise<void> = async () => undefined,
  ): Promise<number> {
    let after = 0;
    let active = 0;
    for (;;) {
      const row = await read(after);
      if (!row || row.last === null) return active;
      active += row.active;
      after = row.last;
      if (row.seen < sliceRows) return active;
      await pause();
    }
  }

  private writeCatalogTotals(
    clusters: number,
    observedAt: string,
    computedAt: string,
    listings: CatalogListingSummary[] = this.countCatalogListings(),
    entriesTotal: number = (this.database.prepare(catalogEntriesTotalSql()).get() as { n: number })
      .n,
  ): CatalogTotalsRow {
    this.database
      .prepare(
        `INSERT INTO catalog_totals (id, catalog_total, observed_at, computed_at)
         VALUES (1, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET catalog_total = excluded.catalog_total,
           observed_at = excluded.observed_at, computed_at = excluded.computed_at`,
      )
      .run(clusters, observedAt, computedAt);
    this.database
      .prepare(
        `INSERT INTO catalog_listings (id, listings_json, computed_at) VALUES (1, ?, ?)
         ON CONFLICT(id) DO UPDATE SET listings_json = excluded.listings_json,
           computed_at = excluded.computed_at`,
      )
      .run(JSON.stringify(listings), computedAt);
    this.database
      .prepare(
        `INSERT INTO catalog_entries_total (id, total, computed_at) VALUES (1, ?, ?)
         ON CONFLICT(id) DO UPDATE SET total = excluded.total,
           computed_at = excluded.computed_at`,
      )
      .run(entriesTotal, computedAt);
    return { clusters, updatedAt: observedAt, computedAt };
  }

  readCatalogTotals(): CatalogTotalsRow | undefined {
    const row = this.database
      .prepare('SELECT catalog_total, observed_at, computed_at FROM catalog_totals WHERE id = 1')
      .get() as { catalog_total: number; observed_at: string; computed_at: string } | undefined;
    return row
      ? { clusters: row.catalog_total, updatedAt: row.observed_at, computedAt: row.computed_at }
      : undefined;
  }

  readCatalogEntriesTotal(): number | undefined {
    const row = this.database
      .prepare('SELECT total FROM catalog_entries_total WHERE id = 1')
      .get() as { total: number } | undefined;
    return row?.total;
  }

  private catalogEntryFromRow(row: CatalogEntrySqlRow): CatalogEntryRow {
    let skills: string[] = [];
    try {
      const parsed: unknown = JSON.parse(row.skills_json);
      if (Array.isArray(parsed))
        skills = parsed.filter((skill): skill is string => typeof skill === 'string');
    } catch {
      // A malformed compact field is an empty list, never a reason to hydrate
      // the source cluster during a public request.
    }
    const salaryLabel = row.salary_label ? normalizeSalaryLabel(row.salary_label) : '';
    return {
      clusterId: row.cluster_id,
      key: row.entry_key,
      path: row.path,
      title: row.title,
      company: row.company,
      ...(row.location ? { location: row.location } : {}),
      isRemote: row.is_remote === 1,
      ...(salaryLabel ? { salaryLabel } : {}),
      summary: row.summary,
      skills,
      sourceUrl: row.source_url,
      ...(row.source_name ? { sourceName: row.source_name } : {}),
      publishedAt: row.published_at,
      lastSeenAt: row.last_seen_at,
      sourceCount: row.source_count,
      status: row.status as CatalogEntryRow['status'],
      ...(row.place_slug ? { placeSlug: row.place_slug } : {}),
      ...(row.place_label ? { placeLabel: row.place_label } : {}),
      ...(row.role_slug ? { roleSlug: row.role_slug } : {}),
      ...(row.role_label ? { roleLabel: row.role_label } : {}),
    };
  }

  /** Walks every active row of the group: ~1.4 s on prod for the whole catalog; the engine passes a stored total. */
  private countCatalogEntries(condition: string, params: readonly SQLInputValue[]): number {
    return (
      this.database
        .prepare(`SELECT count(*) AS n FROM catalog_entries WHERE ${condition}`)
        .get(...params) as { n: number }
    ).n;
  }

  /**
   * B889: страница с фильтром «Формат работы», «Зарплата от» и компания. Компания ищется по ключам
   * названия. Остальное идёт по индексу раздела в порядке списка, по одной строке и ищет фасеты по
   * первичному ключу; останавливается, когда нашла `limit + 1` совпадений или просмотрела
   * `FACET_SCAN_CAP` строк. Тогда страница может быть короче, а курсор ведёт дальше с последней
   * просмотренной строки, поэтому редкое сочетание не держит запрос дольше обычного.
   */
  private loadCatalogFacetPage(query: CatalogEntriesQuery): CatalogEntriesPage {
    const limit = Math.max(1, Math.min(Math.trunc(query.limit), 500));
    if (!this.hasCatalogFacets()) return { items: [], total: 0 };
    const wantedCompany = query.company?.trim().toLowerCase() || undefined;
    const byKeys = facetListWhere(
      query,
      query.place ? inCitiesSql(this.database, [query.place]) : undefined,
    );
    const indexed = wantedCompany
      ? readCompanyCatalogRows(this.database, wantedCompany, byKeys.where, byKeys.params)
      : null;
    // Пусто по ключам — ещё смотрим свежие карточки: у части из них ключи прежнего названия.
    const fromKeys = indexed?.length ? indexed : undefined;
    const cap = fromKeys ? Infinity : Math.max(1, query.scanCap ?? FACET_SCAN_CAP);
    const matched: { entryKey: string; publishedMs: number }[] = [];
    let last: { entryKey: string; publishedMs: number } | undefined;
    let examined = 0;
    for (const row of fromKeys ??
      newestInSection<FacetListRow>(this.database, query, FACET_LIST_SQL, facetListWhere(query))) {
      examined += 1;
      last = row;
      if (facetRowMatches(row, query, wantedCompany)) matched.push(row);
      if (matched.length > limit || examined >= cap) break;
    }
    const hasMatchNext = matched.length > limit;
    const selected = hasMatchNext ? matched.slice(0, limit) : matched;
    const items = this.namedInCity(this.catalogEntriesByKeys(selected), query.place);
    // Курсор: за последним показанным, если совпадений больше; за последней просмотренной
    // строкой, если просмотр упёрся в потолок и конец списка не достигнут.
    // Компанию искали по ключам и не нашли: пустой список без «Показать ещё».
    const notFound = indexed !== null && selected.length === 0;
    const unread = examined >= cap && !notFound ? last : undefined;
    const cursorFrom = hasMatchNext ? selected.at(-1) : unread;
    return {
      items,
      total: selected.length,
      ...(cursorFrom
        ? { nextCursor: { publishedMs: cursorFrom.publishedMs, key: cursorFrom.entryKey } }
        : {}),
    };
  }

  /**
   * B918: список с поиском по названию (B928 — и компания в городах языка); формат, зарплату и
   * компанию проверяет то же правило.
   */
  private loadCatalogSearchPage(query: CatalogEntriesQuery): CatalogEntriesPage {
    const limit = Math.max(1, Math.min(Math.trunc(query.limit), 500));
    if (!this.hasCatalogFacets()) return { items: [], total: 0 };
    const company = query.company?.trim().toLowerCase() || undefined;
    const accepts = (row: FacetRow) => facetRowMatches(row, query, company);
    const { rows, next } = query.title
      ? readTitleRows(this.database, query, limit, accepts)
      : readCompanyRows(
          this.database,
          { ...query, scanCap: query.scanCap ?? FACET_SCAN_CAP },
          limit,
          accepts,
        );
    const items = this.namedInCity(this.catalogEntriesByKeys(rows), query.place);
    return { items, total: items.length, ...(next ? { nextCursor: next } : {}) };
  }

  private hasCatalogFacets(): boolean {
    // Таблицу создаёт запись карточки или обслуживание; до них фильтр ничего не находит.
    return Boolean(
      this.database
        .prepare(
          "SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'catalog_entry_facets'",
        )
        .get(),
    );
  }

  private withFormats(rows: CatalogEntryRow[]): CatalogEntryRow[] {
    return this.hasCatalogFacets() ? withFacetFormats(this.database, rows) : rows;
  }

  private openEntries(rows: CatalogEntrySqlRow[]): CatalogEntryRow[] {
    const open = rows.filter((row) => !this.isClosedCluster(row.cluster_id));
    return this.withFormats(open.map((row) => this.catalogEntryFromRow(row)));
  }

  /** B978: в разделе Казани карточка называет Казань, даже если её главный город — Москва. */
  private namedInCity(rows: CatalogEntryRow[], place: string | undefined): CatalogEntryRow[] {
    if (!place || !citySectionsOn(this.database)) return rows;
    return rows.map((row) => inOwnCity(this.database, row, place));
  }

  private catalogEntriesByKeys(keys: readonly { entryKey: string }[]): CatalogEntryRow[] {
    return keys
      .map((key) => this.getCatalogEntry(key.entryKey))
      .filter((entry): entry is CatalogEntryRow => entry !== undefined);
  }

  loadCatalogEntriesPage(query: CatalogEntriesQuery): CatalogEntriesPage {
    if (query.title || (query.company && query.places)) return this.loadCatalogSearchPage(query);
    if (query.format || query.salaryFrom !== undefined || query.company) {
      return this.loadCatalogFacetPage(query);
    }
    const limit = Math.max(1, Math.min(Math.trunc(query.limit), 50_000));
    const where = [publicCatalogEntry()];
    const filterParams: SQLInputValue[] = [];
    if (query.place) {
      where.push('place_slug = ?');
      filterParams.push(query.place);
    }
    if (query.role) {
      where.push('role_slug = ?');
      filterParams.push(query.role);
    }
    // B889: начало русского списка — зарплата названа, в названии кириллица.
    if (query.ruSalaried) where.push("salary_label <> '' AND title GLOB '*[А-Яа-яЁё]*'");
    const total =
      query.knownTotal ??
      this.countCatalogEntries(where.join(' AND '), filterParams) +
        countAlsoInCity(this.database, query);

    const pageWhere = [...where];
    const pageParams = [...filterParams];
    if (query.after) {
      // B776: the bound is spelled out so the index seeks; a bare OR of distinct
      // parameters is no range, and the read walked every row above the cursor.
      pageWhere.push('published_ms <= ? AND (published_ms < ? OR entry_key > ?)');
      pageParams.push(query.after.publishedMs, query.after.publishedMs, query.after.key);
    }
    pageParams.push(limit + 1);
    const main = this.database
      .prepare(
        `SELECT ${CATALOG_ENTRY_COLUMNS}
           FROM catalog_entries
          WHERE ${pageWhere.join(' AND ')}
          ORDER BY published_ms DESC, entry_key ASC
          LIMIT ?`,
      )
      .all(...pageParams) as unknown as CatalogEntrySqlRow[];
    const rows = newestAlsoInCity(this.database, query, CATALOG_ENTRY_COLUMNS, main, limit + 1);
    const hasNext = rows.length > limit;
    const selected = hasNext ? rows.slice(0, limit) : rows;
    const last = selected.at(-1);
    return {
      items: this.namedInCity(this.openEntries(selected), query.place),
      total,
      ...(hasNext && last
        ? { nextCursor: { publishedMs: last.published_ms, key: last.entry_key } }
        : {}),
    };
  }

  /** Maintenance writes them with the totals; until its first pass they are counted here. */
  loadCatalogListings(): CatalogListingSummary[] {
    const stored = this.database
      .prepare('SELECT listings_json FROM catalog_listings WHERE id = 1')
      .get() as { listings_json: string } | undefined;
    if (stored) {
      try {
        const parsed: unknown = JSON.parse(stored.listings_json);
        if (Array.isArray(parsed)) return parsed as CatalogListingSummary[];
      } catch {
        // A damaged row is counted again below, as before maintenance wrote one.
      }
    }
    return this.countCatalogListings();
  }

  private countCatalogListings(): CatalogListingSummary[] {
    const rows = this.database
      .prepare(CATALOG_LISTINGS_SQL())
      .all() as unknown as CatalogListingRow[];
    return rows.map(listingSummaryOf);
  }

  getCatalogSalaryStats(query: { place: string; role?: string }): SalaryStats | undefined {
    return readCatalogSalaryStats(this.database, query);
  }

  getCatalogSectionFacts(query: { place: string; role?: string }): SectionFacts | undefined {
    return readCatalogSectionFacts(this.database, query);
  }

  getCatalogChipCounts(listKey: string): ChipCounts {
    return readCatalogChipCounts(this.database, listKey);
  }

  /** B574: `limit + 1` keys by primary-key range, then those rows by the unique key. */
  loadCatalogChipPage(query: CatalogChipQuery): CatalogEntriesPage {
    const limit = Math.max(1, Math.min(Math.trunc(query.limit), 500));
    const keys = readCatalogChipKeys(this.database, { ...query, limit: limit + 1 }, Date.now());
    const hasNext = keys.length > limit;
    const selected = hasNext ? keys.slice(0, limit) : keys;
    const items = selected
      .map((key) => this.getCatalogEntry(key.entryKey))
      .filter((entry): entry is CatalogEntryRow => entry !== undefined);
    const last = selected.at(-1);
    return {
      items,
      total: this.getCatalogChipCounts(query.listKey)[query.chip] ?? 0,
      ...(hasNext && last
        ? { nextCursor: { publishedMs: last.publishedMs, key: last.entryKey } }
        : {}),
    };
  }

  getCatalogEntry(key: string): CatalogEntryRow | undefined {
    const row = this.database
      .prepare(
        `SELECT ${CATALOG_ENTRY_COLUMNS}
           FROM catalog_entries
          WHERE entry_key = ? AND status = 'active' AND path <> ''`,
      )
      .get(key) as CatalogEntrySqlRow | undefined;
    return row && !this.isClosedCluster(row.cluster_id)
      ? this.withFormats([this.catalogEntryFromRow(row)])[0]
      : undefined;
  }

  /** B941: у карточки не осталось открытой записи — её не показывают, что бы ни говорил статус. */
  isClosedCluster(clusterId: string): boolean {
    this.closedCluster ??= createClosedClusterCheck(this.database);
    return this.closedCluster(clusterId);
  }

  /**
   * Сохранённый кластер по ключу `member` (B247 S5) — тот же индексный запрос,
   * что и в `candidateClusterIds`, но на один ключ и без подъёма партии.
   */
  clusterIdForMemberKey(key: string): string | undefined {
    const row = this.database
      .prepare(
        // Запись, получившая свою карточку, ещё числится и в закрытой: своя первой (B996).
        `SELECT cluster_id FROM vacancy_cluster_keys k WHERE kind = ? AND key = ?
          ORDER BY ${notClosed('k.cluster_id')} DESC, cluster_id LIMIT 1`,
      )
      .get('member', key) as { cluster_id: string } | undefined;
    return row?.cluster_id;
  }

  clusterSiblings(seeds: readonly string[], own: readonly string[] = []): ClusterSibling[] {
    const rows = this.database
      .prepare(CLUSTER_SIBLINGS_SQL)
      .all(...clusterSiblingsParams(seeds, own)) as unknown as { payload: string }[];
    return parseClusterSiblings(rows);
  }

  async clusterSiblingsAsync(
    seeds: readonly string[],
    intent: ReadIntent = SCREEN_MAIN,
  ): Promise<ClusterSibling[]> {
    if (this.databasePath === ':memory:') return this.clusterSiblings(seeds);
    const params = clusterSiblingsParams(seeds, []);
    const tag = { kind: 'siblings', background: intent.background } as const;
    const reader = this.rowReader(intent.background);
    return parseClusterSiblings(await reader.read(CLUSTER_SIBLINGS_SQL, params, tag));
  }

  getCluster(clusterId: string): VacancyCluster | undefined {
    const row = this.database
      .prepare('SELECT cluster_json FROM vacancy_clusters WHERE id = ?')
      .get(clusterId) as { cluster_json: string } | undefined;
    if (!row) return undefined;
    try {
      const parsed = JSON.parse(row.cluster_json) as VacancyCluster;
      return parsed && typeof parsed.id === 'string' ? parsed : undefined;
    } catch {
      return undefined;
    }
  }

  close(): void {
    this.matchReader?.close();
    if (this.snapshotReader !== this.matchReader) this.snapshotReader?.close();
    if (this.backgroundReader !== this.matchReader) this.backgroundReader?.close();
    try {
      this.database.close();
    } catch {
      // Идемпотентное закрытие базы
    }
  }

  /**
   * Блокировка записи берётся сразу: транзакция читает свои строки до записи
   * (сохранение дочитанного текста, B535), и отложенный BEGIN тогда поднимает
   * снимок чтения до записи — SQLite отвечает «database is locked» без ожидания,
   * если другой процесс успел закоммитить. IMMEDIATE ждёт по busy_timeout.
   */
  private inTransaction(operation: () => void): void {
    const startedAt = performance.now();
    this.database.exec('BEGIN IMMEDIATE');
    try {
      operation();
      this.database.exec('COMMIT');
    } catch (error) {
      this.database.exec('ROLLBACK');
      throw error;
    } finally {
      noteWriteBusy(Math.round(performance.now() - startedAt));
    }
  }
}

interface WriteTally {
  transactions: number;
  maxTransactionMs: number;
}

/** Id записей пула, которые держат кластер живым: основатель и все источники. */
function clusterMemberIds(clusterId: string, clusterJson: string): string[] | null {
  const ids = new Set<string>();
  if (clusterId.startsWith('cluster-')) ids.add(clusterId.slice('cluster-'.length));
  try {
    const cluster = JSON.parse(clusterJson) as { sources?: VacancyCluster['sources'] };
    for (const source of cluster.sources ?? []) {
      if (source.externalId) ids.add(`${source.sourceId}:${source.externalId}`);
      if (source.sourceUrl) ids.add(`${source.sourceId}:${source.sourceUrl}`);
    }
  } catch {
    // Нечитаемый кластер не доказывает, что членов нет: оставить его как есть.
    return null;
  }
  return [...ids];
}

function hasNoSources(clusterJson: string): boolean {
  // Сюда доходит только JSON, уже разобранный в `clusterMemberIds`.
  return (JSON.parse(clusterJson) as { sources?: unknown[] }).sources?.length === 0;
}

interface OrphanCursor {
  phase: 'clusters' | 'entries';
  rowid: number;
}

function isOrphanCursor(value: unknown): value is OrphanCursor {
  const cursor = value as Partial<OrphanCursor> | null;
  return (
    (cursor?.phase === 'clusters' || cursor?.phase === 'entries') && Number.isFinite(cursor.rowid)
  );
}

export interface HhTextCandidates {
  readonly ids: string[];
  readonly cursor?: string;
}

interface HhTextPosition {
  /** The public catalog, then the rest of the pool; candidates' roles have their own position (04.11). */
  readonly phase: 'catalog' | 'pool';
  readonly ms: number;
  readonly key: string;
}

const HH_TEXT_PAGE = 50;
/** B901: вызов кончается по времени, даже если нужных строк не набрано; дальше с той же позиции. */
const HH_TEXT_SCAN_BUDGET_MS = 100;
/** Пока первый проход не расставил отметки, вызову нужно вдвое больше, иначе очередь пустеет. */
const HH_TEXT_FIRST_PASS_BUDGET_MS = 200;
const HH_TEXT_SCAN_LIMIT = 2_000;
const HH_CATALOG_WINDOW = 500;
/** Конец, за которым в каталоге ничего нет. */
const HH_CATALOG_LAST = { ms: Number.MIN_SAFE_INTEGER, key: '\u{10FFFF}' };
/** Цели кампаний, чей подбор считался за последние 14 дней: активные кампании. */
const HH_TEXT_TARGET_TTL_MS = 14 * 24 * 60 * 60 * 1_000;
/** `checked` — строку в этот раз распаковывали; `sig` нужна, чтобы это запомнить. */
interface HhTextMarkRow {
  readonly id: string;
  readonly sig: string | null;
  readonly checked: number;
  readonly need: number;
}

interface HhTextRow extends HhTextMarkRow {
  readonly ms: number;
  readonly key: string;
}

type HhTextKey = Pick<HhTextRow, 'ms' | 'key'>;

/** `next` — докуда дошёл обход, если это дальше последней строки. */
interface HhTextScanPage {
  readonly rows: readonly HhTextRow[];
  readonly next?: HhTextKey;
}

const HH_TEXT_MAX_TARGETS = 50;
const HH_TEXT_TARGET_REFRESH_MS = 60 * 60 * 1_000;

const HH_TEXT_SQL = `coalesce(json_extract(${poolPayload('p')}, '$.fullDescription'), '')`;
const HH_TEXT_UNREAD = `coalesce(json_extract(p.payload, '$.descriptionShort'), 0) = 0`;
/**
 * Живая hh-запись, которой нужен текст: не снята, работодатель его не скрыл, текста нет
 * или он обрезан старым разбором и с тех пор не перечитан (B872). Условие над уже
 * вычисленными столбцами подзапроса. B901 21.12: текст строки распаковывался
 * заново в каждом из ~10 его вхождений (`HH_CUT_TEXT` повторяет его по числу заголовков), 7 мс на
 * строку и 97 с за 10 минут обхода. Здесь текст вычисляется один раз на строку страницы.
 */
function hhNeedsTextOn(text: string, expiredAt: string, short: string, hidden: string): string {
  return `${expiredAt} IS NULL AND
      (length(trim(${text})) = 0 OR (coalesce(${short}, 0) = 0 AND ${hhCutTextSql(text)})) AND
      coalesce(${hidden}, 0) = 0`;
}
/**
 * B794: строка подборки с обрывком текста читается ещё раз; общий обход коротких не трогает.
 * Перечитка обрезанных (B872) сюда не входит: тексты подборок идут раньше неё.
 */
const HH_NEEDS_PRIORITY_TEXT = `p.expired_at IS NULL AND
      ${HH_TEXT_UNREAD} AND
      length(trim(${HH_TEXT_SQL})) < ${HH_STUB_TEXT_CHARS} AND
      coalesce(json_extract(p.payload, '$.descriptionHidden'), 0) = 0`;
const HH_TEXT_PHASES = ['catalog', 'pool'] as const;

function nextHhTextPhase(at: HhTextPosition): HhTextPosition | undefined {
  const phase = HH_TEXT_PHASES[HH_TEXT_PHASES.indexOf(at.phase) + 1];
  return phase ? { phase, ms: Number.MAX_SAFE_INTEGER, key: '' } : undefined;
}

function parseHhTextCursor(cursor: string | undefined): HhTextPosition {
  const start: HhTextPosition = { phase: 'catalog', ms: Number.MAX_SAFE_INTEGER, key: '' };
  if (!cursor) return start;
  const [phase, ms, ...key] = cursor.split('|');
  const parsedMs = Number(ms);
  if (!HH_TEXT_PHASES.includes(phase as HhTextPosition['phase']) || !Number.isFinite(parsedMs)) {
    return start;
  }
  return { phase: phase as HhTextPosition['phase'], ms: parsedMs, key: key.join('|') };
}

function formatHhTextCursor(at: HhTextPosition): string {
  return `${at.phase}|${at.ms}|${at.key}`;
}

interface PreparedUpsertRow {
  readonly vacancy: UnifiedVacancy;
  readonly previous: UnifiedVacancy | undefined;
  readonly stored: UnifiedVacancy;
  readonly payload: string;
  readonly textPack: Uint8Array | null;
  readonly projection: UnifiedVacancy;
  /** Stored payload length when the snapshot was read; undefined for a new row. */
  readonly bytes: number | undefined;
}

/** Неизменившаяся запись не переписывается (B901): дата чтения новее — в индексе. */
function seenAtLeast(vacancy: UnifiedVacancy, observedMs?: number): UnifiedVacancy {
  if (!observedMs || !(observedMs > Date.parse(vacancy.provenance.observedAt))) return vacancy;
  const observedAt = new Date(observedMs).toISOString();
  return { ...vacancy, provenance: { ...vacancy.provenance, observedAt } };
}

function mergesStoredSnapshot(sourceId: string): boolean {
  return sourceId === HH_SEARCH_SOURCE_ID || isDetailTextSource(sourceId);
}

/** A repeated id in one chunk merges onto the row written just before it. */
function mergeUpsertRows(
  sourceId: string,
  chunk: readonly UnifiedVacancy[],
  existing: ReadonlyMap<string, UnifiedVacancy>,
  bytes: ReadonlyMap<string, number>,
): readonly PreparedUpsertRow[] {
  const latest = new Map(existing);
  return chunk.map((vacancy) => {
    const previous = latest.get(vacancy.id);
    const stored = withTextSalary(
      previous ? mergeStoredSnapshot(sourceId, previous, vacancy) : vacancy,
    );
    latest.set(vacancy.id, stored);
    return {
      vacancy,
      previous,
      stored,
      ...packPayload(JSON.stringify(stored)),
      projection: clusterProjectionOf(stored),
      bytes: bytes.get(vacancy.id),
    };
  });
}

/** Повторная запись площадки не стирает дочитанный текст (hh — B304, Workday и др. — B535). */
function mergeStoredSnapshot(
  sourceId: string,
  previous: UnifiedVacancy,
  incoming: UnifiedVacancy,
): UnifiedVacancy {
  if (sourceId === HH_SEARCH_SOURCE_ID) return mergeHhVacancySnapshot(previous, incoming);
  if (isDetailTextSource(sourceId)) return mergeWorkdaySnapshot(previous, incoming);
  return incoming;
}

/** Текст дочитан этой записью впервые: сведение должно поискать двойника (01.11). */
function gainedFullText(previous: UnifiedVacancy | undefined, stored: UnifiedVacancy): boolean {
  return Boolean(previous && !previous.fullDescription?.trim() && stored.fullDescription?.trim());
}

/** B886: карточка hh появилась в пуле этой записью, а поиск hh отдаёт её без текста. */
function isFreshHhWithoutText(sourceId: string, row: PreparedUpsertRow): boolean {
  return (
    sourceId === HH_SEARCH_SOURCE_ID &&
    row.bytes === undefined &&
    !row.stored.fullDescription?.trim()
  );
}

function sum(values: readonly number[]): number {
  return values.reduce((total, value) => total + value, 0);
}
