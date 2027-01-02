import type { ReadIntent } from './vacancyMatchReader';
import type { DatabaseSync } from 'node:sqlite';
import { hasFullText, openAgeApplies, openAgePortion, portionsFullReading } from './atsOpenAge';
import { withEditorText } from './editorJsonText';
import { silenceCaseTwin } from './caseTwinBoards';
import { LaneSeats } from './laneSeats';
import { closesOldList, OldListTwins, splitOldList } from './oldListTwins';
import type { ReadingCounts, ReadingDayLog } from './readingDay';
import { detachRecordByOwnKeys, replacePrimaryUrl } from './restoredAddress';
import type { CollectorWiring, PreparedReading } from './collectorIntake';
import type { StoredResult } from './collectorResult';
import { logGoneEvidence } from './goneEvidence';
import { isCompanySite } from './companySitePage';
import { withMissedLinks } from './missedLinks';
import {
  askByLevels,
  listedInLastReading,
  type Existence,
  type LevelAnswer,
} from './existenceCheck';
import { closesByPageOnly, pageRemovalEnabled, strictClosureProbe } from './pageConfirmedRemoval';
import { confirmsAlive, OPEN_PAGE_SAVE_EVERY_MS, type PageEvidence } from './pageGoneTrust';
import { mixRereads, needsReread, pickRereads } from './onceReread';
import { runStorePassSteps, type StorePassOptions } from './storePassSteps';
import { PLACE_ROW_LIMIT, type PlaceCountRow } from './conditionPlaceCounts';
import { collectTickReadings, type TickPlatform } from './tickPlatforms';
import { SliceRecounts } from './sliceRecounts';
import { atsRolloutAdmits } from './freehire/freehireFeeds';
import { failureMessage } from './requestTimeout';
import {
  emptyChannelTime,
  inStage,
  newSyncRecord,
  settleChannelTime,
  type ChannelTime,
  providerOfSource,
  runTracked,
  summarizeRunning,
  type RunningSummary,
  type SyncRecord,
} from './syncStages';
import type { HhTextRateController } from './hhTextRate';
/* eslint-disable max-lines -- source synchronization and membership lifecycle
   are intentionally kept together so replacement, expiry and reclustering share
   one transaction boundary. */
import { parseAtsBoardSourceId } from './atsBoardAdapters';
import type { ChipCounts } from './catalogChips';
import type { SourceStateStamp, CatalogChipQuery } from './vacancyPoolStore';
import type { SalaryStats } from './catalogSalaryStats';
import type { SectionFacts } from './catalogSectionFacts';
import { compareMatchedVacancies } from '../../shared/vacancyMatchOrder';
import type {
  UnifiedVacancy,
  VacancyCluster,
  VacancyMatchExplanation,
  VacancySourceConfig,
} from '../domain/unifiedVacancy';
import { confirmsLiveness, holdsByOwnWalk, isConfirmingPlatform, sourceKind } from './poolLiveness';
import {
  sharedEmptyBoardStore,
  sharedGoneStore,
  sharedUnansweredStore,
} from './platforms/goneStore';
import { guardWebFetch } from '../connectors/publicFetch';
import { sfLimit, sfMode, SuccessFactorsCheck, type SfReport } from './successFactorsCheck';
import { pendingClosed, SF_TABLES } from './successFactorsStore';
import {
  checkUnseenLinks,
  linkCheckSourceIds,
  UnseenLinkWalk,
  type UnseenLinkReport,
} from './unseenLinkCheck';
import {
  calculateSourceAuthenticity,
  clusterVacancies,
  clusterVacanciesAsync,
  clusterVacancySteps,
  IncrementalClusterBuilder,
  isDuplicatePrepared,
  memberKeysOf,
  prepareVacancy,
  sourceMemberKey,
  vacancyClusterLookup,
} from './vacancyDeduplicator';
import { clusterSeeds, withRuntimePlaces } from './clusterPlaces';
import type { ClusterSibling } from './clusterSiblingsQuery';
import { sameWorkMode } from './sameWork';
import { clusterOfRecord, clusterOfSavedRecord, showsSameAd } from './vacancyIdentity';
import { DEFAULT_VACANCY_SOURCES } from './defaultVacancySources';
import { mapWithConcurrency } from './boundedConcurrency';
import { hostResting } from './gohirePace';
import { pacedAdmission } from './pacedPlatforms';
import { ReadingStopped, STOP_READING_GRACE_MS, untilStopped } from './stopReading';
import {
  DEFAULT_LINK_SAMPLE,
  isPublicHttpUrl,
  judgeLinkOutcome,
  probeVacancyLinks,
  type LinkCheckCensus,
  type LinkProbe,
} from './linkLivenessProbe';
import type { RobotsPolicyLoader } from './robotsPolicyLoader';
import { readParts, type PartsRead, type ReadingParts } from './partsReading';
import {
  censusOfReading,
  type ReadingCensus,
  describeSourceHealth,
  emptySourceObservations,
  BOARD_CLOSED_AFTER_NOT_FOUND,
  isPausedByReadings,
  recordLinkCheck,
  recordReading,
  type SourceAddressRight,
  type SourceHealth,
  type SourceObservations,
} from './sourceHealthVerdict';
import { matchCandidateWithVacancy, type CandidateMatchProfile } from './vacancyMatcher';
import { MemoryVacancyPoolStore } from './memoryVacancyPoolStore';
import {
  MAX_VACANCY_AGE_DAYS,
  freshnessWindow,
  isWithin,
  parseMs,
  clusterProjectionOf,
} from './vacancyPoolQuery';
import type { LinkedinLivenessProbe } from './linkedinGuestLiveness';
import type { HostPace } from './hostPace';
import { runSitePageCheck, type SitePageCheckReport } from './sitePageCheck';
import { queueSitePageCheck } from './sitePageQueue';
import {
  LIVENESS_RECHECK_MS,
  LIVENESS_REFUSED_RETRY_MS,
  LONG_UNSEEN_MS,
  runSelectionLiveness,
  type LivenessVerdict,
  type SelectionLivenessReport,
  type SelectionPlaces,
} from './selectionLiveness';
import type { VacancyLink, VacancyPoolStore } from './vacancyPoolStore';
import {
  clusterBatchByKeys,
  detachVacanciesByKeys,
  type KeyedClusterStore,
} from './keyedClusterer';
import type {
  CatalogEntriesPage,
  CatalogEntriesQuery,
  CatalogEntryRow,
} from './vacancyCatalogProjection';
import type { CatalogListingSummary } from './vacancyCatalogFacets';

import { PoliteScheduler, type SourceScheduleInfo, warnLongRetryAfter } from './politeScheduler';
import {
  HH_TEXT_CONCURRENCY,
  HH_TEXT_PER_TICK,
  HH_TEXT_TICK_MS,
  HhCatalogTextBackfill,
  type HhCatalogTextReport,
} from './hhCatalogText';
import { createLoopGate } from './loopGate';
import { expireClusterSources } from './clusterExpiry';
import { HH_SEARCH_SOURCE_ID } from './hhSearchState';
import { syncSection } from '../observability/syncSections';
import { mapYielding } from './mapYielding';
import { runStepsYielding } from './yieldingSteps';
import type { CatalogTotals } from './matchedCatalogSummary';
import {
  COMPANY_LANE_ABORT_MS,
  COMPANY_LANE_CONCURRENCY,
  COMPANY_LANE_LIMIT,
  companyLanePerHost,
  COMPANY_LANE_SOURCE_TIMEOUT_MS,
  COMPANY_LANE_START_BUDGET_MS,
  asksHostToRest,
  HOST_RATE_LIMIT_PAUSE_MS,
  laneOrderMs,
  sortByLaneOrder,
  UNRESOLVABLE_AFTER_FAILURES,
  mapUntilDeadline,
  restsUnresolvable,
  pickCompanyLaneWithRetries,
  pickWave,
  type ChannelTier,
} from './syncWave';
import { capNewRecords, INDEED_SOURCE_ID } from './indeedIntake';
import { TIER_INTERVAL_FACTOR } from '../domain/readingOverdue';
import { minutesSinceRead, restsAfterWalk, SIDE_LANE_SOURCE_IDS, splitLanes } from './sideLane';
import { staleReading, type StalePlatform } from './platformStaleness';
import {
  AGED_BOARD_INTERVAL_MINUTES,
  AgedBoardPortion,
  isAgedBoard,
  type AgedBoardOptions,
  type AgedTally,
} from './agedBoards';
import { countsMayBeStale, emptyReading, noteEmptyReading } from './emptyReading';
import {
  EmptyBoardChecks,
  emptyBoardDue,
  markPagesGone,
  noPageAlive,
  pagesConfirmedGone,
} from './emptyBoard';
import { notePageAsked, takePagesRoom, takeRemovalRoom, emptyBoardsOff } from './emptyBoardBudget';
import { removalGroup, takeListRemovalRoom } from './listRemovalLimit';
import { adpRemovalsHeld, countAdpAbsent } from './adpMyJobsRemovals';
import { retireConfirmed } from './closeEmptiedCards';
import { addsOnly, isCareerSite } from './careerSites';
import { isCareerPlugSource } from './redirectEvidence';
import { logRemovalTally } from './removalTally';
import { createLoopSlices, type LoopSlices } from './loopSlices';
import { tallyStaleReasons, type StaleTally } from './staleReasons';
import {
  WorkdayDescriptionBackfill,
  type WorkdayDescriptionPool,
  type WorkdayDescriptionReport,
  type WorkdayDetailFetch,
} from './workdayDescriptions';
import { AbsentConfirm, absentConfirmPerTurn, confirmsAbsence, queueOldList } from './absentCards';
import { fetchWorkdayDetail } from './detailFetch';
import { walLimitMb } from '../maintenance/walPressure';
import { readDiskCapacity } from './diskCapacity';
import { buildJsonVacancy } from './jsonVacancyRecord';
import {
  oracleBoardsByHost,
  oracleRestoreItems,
  oracleRestoreProbe,
  restoreAskLimit,
} from './restoreOracle';
import { walPressureHigh } from '../maintenance/walPressure';
import {
  OracleSweep,
  sweepLimit,
  sweepMode,
  sweepShare,
  sweepUndoScope,
  type SweepReport,
} from './oracleSweep';
import { oracleSections, sweepLists } from './oracleSweepLists';
import { ORACLE_REMOVED } from './restoreOracleList';
import { RestoreRemoved, type RestoreItem, type RestoredFields } from './restoreRemoved';
import { listPageMode, takeRetiredListPages } from './listPageStore';
import type { TextFetchThread } from './textFetchInWorker';
import { hhTextNeedsRead } from './hhStubText';
import { withLoadedText } from './hhLoadedText';
import { isHhSource } from '../../shared/hhVacancySource';
import { hasDetailText } from './detailTextPriority';
import { recentEventLoopStallMs } from './freehire/atsFuse';
import { WithoutTextQueue, type WithoutTextReader } from './withoutTextQueue';

/**
 * Улов одного опроса. Простой список означает полное чтение: площадка показала
 * весь свой срез, и то, чего в нём нет, снято (B161).
 *
 * `partial: true` означает частичное чтение — источник показал только часть
 * своей выдачи и о судьбе остального ничего не сказал. Такое чтение обязано
 * дополнять срез, а не заменять его: быстрый проход по свежим суткам hh.ru
 * однажды заменил 36 376 собранных вакансий на 1 464 прочитанных (B214).
 */
const RESTORED_AGE_MS = 8 * 24 * 60 * 60_000;

export interface SourceReading {
  readonly vacancies: UnifiedVacancy[];
  readonly partial: boolean;
  /**
   * Итог растянутого на тики полного перечисления (B219): записи этого
   * источника, которых ни один тик не видел с этого момента, площадка больше
   * не показывает — они снимаются. Только вместе с `partial: true`.
   */
  readonly dropObservedBefore?: string;
  /** Улов записан: читатель порций может запомнить место (перезапуск не вернёт назад). */
  readonly commit?: () => void;
  /** Чтение пропустили мы сами (предохранитель): о площадке оно не говорит ничего. */
  readonly skipped?: boolean;
  /**
   * B911: полный список, которому площадка сама подтверждает пропажу: пустой и похудевший срез
   * заменяет прежний без проверки страниц. Суточные пределы снятия действуют. Только `partial: false`.
   */
  readonly authoritative?: boolean;
  /** B886: крупный список порциями вместо `vacancies`; пишется и снимает по своим правилам. */
  readonly parts?: ReadingParts;
}

export type SourceFetcher = (
  source: VacancySourceConfig,
  options?: { query?: string },
) => Promise<UnifiedVacancy[] | SourceReading>;

export interface VacancyDescriptionLoaded {
  readonly description?: string;
  readonly skills?: readonly string[];
  readonly archived?: boolean;
  /** Площадка отказала нам (`refused`) или загрузчик выжидает после отказа (`backoff`). */
  readonly blocked?: 'refused' | 'backoff';
  /** Работодатель ограничил доступ к карточке (02.11). */
  readonly restricted?: boolean;
}

/** Читает полный текст только когда кандидат дошёл до конкретной вакансии. */
export interface VacancyDescriptionLoader {
  load(url: string): Promise<VacancyDescriptionLoaded | string | undefined>;
  isLoaded?(url: string): boolean;
  /** B929: чем ответила страница, когда текста не вышло. */
  failureOf?(url: string): string | undefined;
  recheck?(url: string): Promise<VacancyDescriptionLoaded | string | undefined>;
  /** 03.11: адаптивный темп загрузчика; без него остаются фиксированные порция и конвейер. */
  rateControl?(): HhTextRateController | undefined;
}

export interface VacancyDescriptionLoadResult {
  readonly vacancy?: UnifiedVacancy;
  /** Площадка отказала или не дала разметку: UI не должен выдавать сниппет за полный текст. */
  readonly unavailable: boolean;
  readonly status: 'loaded' | 'cached' | 'skipped' | 'failed';
  /** Отказ — признак блокировки площадки, а не сбой одной карточки (B535). */
  readonly blocked?: 'refused' | 'backoff';
  /** Текст скрыт работодателем насовсем: строка ушла из очередей текста (02.11). */
  readonly restricted?: boolean;
  /** B929: причина неудачи для журнала такта дочитывания. */
  readonly reason?: string;
}

export interface VacancyDescriptionPreloadSummary {
  readonly requested: number;
  readonly loaded: number;
  readonly skipped: number;
  readonly failed: number;
}

const MAX_PERSISTED_DESCRIPTION_IDS = 2_000;
/** How long catalog listing counts are reused between maintenance passes. */
const LISTINGS_CACHE_MS = 5 * 60_000;

/**
 * What one sync actually did. `syncSource` used to return `void`, so an admin
 * route could only answer `success: true` — including for a run that failed
 * outright and for a source id that does not exist (B161 review §3).
 */
export interface SourceSyncOutcome {
  readonly sourceId: string;
  readonly status:
    | 'healthy'
    | 'error'
    | 'unknown_source'
    | 'disabled'
    | 'skipped_needs_query'
    /** B628: канал компании не ответил за отведённое полосе время; опрос идёт дальше в фоне. */
    | 'lane_timeout'
    | 'stopped'
    /** B911: общая пауза LinkedIn: запроса не было, источник не теряет место в очереди. */
    | 'paused';
  /** Прочитана только часть списка. */
  readonly partial?: boolean;
  /** How many records the source returned before the freshness filter. */
  readonly fetched: number;
  /** How many of them the pool now holds for this source. */
  readonly kept: number;
  readonly message?: string;
  /** A full reading that would have wiped most of the slice and was merged instead. */
  readonly replaceRefused?: ReplaceRefusal;
  /** Полоса площадок: минут с прошлого чтения, `null` — читается впервые. */
  readonly sinceMinutes?: number | null;
}

/** Что показала площадка и отказано ли в замене среза — для признака «чтение пустое». */
const emptyOf = (fetched: readonly unknown[], written: { readonly replaceRefused?: unknown }) => ({
  read: fetched.length,
  refused: written.replaceRefused !== undefined,
});

export interface ReplaceRefusal {
  readonly existing: number;
  readonly fetched: number;
}

/**
 * Охрана среза: «полное» чтение, после которого от большого среза осталось бы
 * меньше половины, не заменяет его, а дополняет. 27.10 одна синхронизация
 * Indeed из 534 записей так стёрла 169 577 вакансий: чтение окна веера было
 * объявлено полным. Настоящее опустение площадки заметит уборка по сроку и
 * проверка живости ссылок, а не одно чтение.
 */
export const REPLACE_GUARD_MIN_SLICE = 200;
export const REPLACE_GUARD_MAX_REMOVED_SHARE = 0.5;

export function refusesSliceReplace(existing: number, fetched: number): boolean {
  if (existing < REPLACE_GUARD_MIN_SLICE) return false;
  return existing - fetched > existing * REPLACE_GUARD_MAX_REMOVED_SHARE;
}

export interface RequestedSourceSync {
  readonly sourceId: string;
  readonly requestedAt: string;
  readonly startedAt?: string;
}

export interface ManualSourceSyncState {
  readonly status: 'ready' | 'queued' | 'running';
  readonly requestedAt?: string;
  readonly startedAt?: string;
}

export interface MatchedVacancyItem {
  cluster: VacancyCluster;
  explanation: VacancyMatchExplanation;
}

export interface VacancyQueryFilter {
  sourceId?: string;
  type?: string;
  query?: string;
  isRemote?: boolean;
  limit?: number;
  offset?: number;
}

/** Здоровье одной площадки вместе с её именем: админка печатает оба (B200). */
export interface SourceHealthReportItem extends SourceHealth {
  readonly sourceId: string;
  readonly sourceName: string;
  readonly schedule?: SourceScheduleInfo;
}

export interface VacancyQueryResult {
  total: number;
  items: UnifiedVacancy[];
  statsBySource: Array<{ sourceId: string; sourceName: string; count: number }>;
}

export interface SourceOwnershipAudit {
  readonly totalStoredRows: number;
  readonly activeRows: number;
  readonly registeredSourcesWithRows: number;
  readonly orphaned: readonly {
    sourceId: string;
    total: number;
    active: number;
  }[];
}

function isVacancyFresh(publishedAt: string, nowMs: number = Date.now()): boolean {
  return isWithin(parseMs(publishedAt), freshnessWindow(nowMs, MAX_VACANCY_AGE_DAYS));
}

/** Что из улова вообще принимается, с названием площадки и читаемым текстом. */
function keptReading(
  source: VacancySourceConfig,
  fetched: readonly UnifiedVacancy[],
  readingPartial: boolean,
): UnifiedVacancy[] {
  return fetched
    .filter((v) => keptOnIntake(v, source.id, readingPartial))
    .map((v) => asSourceEntry(v, source));
}

/** Название площадки едет вместе с записью, текст — читаемым. */
function asSourceEntry(vacancy: UnifiedVacancy, source: VacancySourceConfig): UnifiedVacancy {
  const v = withEditorText(vacancy);
  return v.provenance ? { ...v, provenance: { ...v.provenance, sourceName: source.name } } : v;
}

/**
 * B886: старые из открытого списка неполно прочитанной доски (`atsOpenAge`) и доски, которая
 * впервые читается целиком. Уже лежащие при полном чтении остаются всегда: иначе замена среза
 * сняла бы взятых, пока остальные ждут порции.
 */
function openAgeReading(
  pool: VacancyPoolStore,
  source: VacancySourceConfig,
  fetched: readonly UnifiedVacancy[],
  fresh: readonly UnifiedVacancy[],
  complete: boolean,
): UnifiedVacancy[] {
  const applies = openAgeApplies(source.id);
  if ((!applies && !complete) || !pool.admitOpenAge) return [];
  const freshIds = new Set(fresh.map(({ id }) => id));
  const old = fetched.filter(({ id }) => !freshIds.has(id)).map((v) => asSourceEntry(v, source));
  if (old.length === 0) return [];
  const withText = old.filter(hasFullText);
  const offered = complete ? old : withText;
  const { admitted, ...counts } = pool.admitOpenAge(
    offered.map(({ id }) => id),
    openAgePortion(),
    new Set(applies ? withText.map(({ id }) => id) : []),
  );
  console.info(
    JSON.stringify({
      event: 'ats_open_age',
      sourceId: source.id,
      noText: old.length - withText.length,
      ...counts,
    }),
  );
  return offered.filter(({ id }) => admitted.has(id));
}

/** Замер B642: сколько записей улова отсёк срок публикации. */
function logStaleIntake(
  source: VacancySourceConfig,
  fetched: number,
  fresh: number,
  partial: boolean,
): void {
  if (fetched <= fresh) return;
  console.info(
    JSON.stringify({
      event: 'pool_intake_stale',
      sourceId: source.id,
      type: source.type,
      partial,
      fetched,
      stale: fetched - fresh,
    }),
  );
}

/** B911: отмеченную виденной за сутки не пишем снова: срок «не видели» — дни. */
const SEEN_REMARK_MS = 24 * 60 * 60 * 1000;

/** B886: строк старого списка за одну транзакцию: каждая — три точечных обновления. */
const CONFIRM_WRITE_CHUNK = 100;

/** B974: сколько закрытых страницами-списками возвращает один такт `undo`. */
const LIST_PAGE_UNDO_BATCH = 100;

/**
 * B642: полное чтение доски работодателя подтверждает, что вакансия открыта, —
 * её дата публикации не важна. Остальным — 30 дней от публикации.
 */
function keptOnIntake(vacancy: UnifiedVacancy, sourceId: string, partial: boolean): boolean {
  if (isVacancyFresh(vacancy.publishedAt)) return true;
  // B886: вакансия видна в списке самого работодателя — открыта, даже если список прочитан не весь.
  return (
    confirmsLiveness(sourceId) &&
    (!partial ||
      isCompanySite(sourceId) ||
      isConfirmingPlatform(sourceId) ||
      holdsByOwnWalk(sourceId))
  );
}

function vacancyMembershipFields(vacancy: UnifiedVacancy): string {
  return JSON.stringify({
    title: vacancy.title,
    company: vacancy.company,
    description: vacancy.description,
    requiredSkills: vacancy.requiredSkills,
    url: vacancy.url,
    location: vacancy.location,
    salary: vacancy.salary,
  });
}

function hasChangedExistingMembership(
  pool: VacancyPoolStore,
  vacancies: readonly UnifiedVacancy[],
): boolean {
  return vacancies.some((vacancy) => {
    const previous = pool.getVacancy(vacancy.id);
    return (
      previous !== undefined &&
      vacancyMembershipFields(previous) !== vacancyMembershipFields(vacancy)
    );
  });
}

export interface TickChannelTime extends ChannelTime {
  readonly channels: number;
  readonly aborted: number;
}

function emptyTickTime(): TickChannelTime {
  return { channels: 0, aborted: 0, ...emptyChannelTime() };
}

function addChannelTime(total: TickChannelTime, record: SyncRecord): TickChannelTime {
  const time = settleChannelTime(record);
  return {
    channels: total.channels + 1,
    aborted: total.aborted + (record.abort.signal.aborted ? 1 : 0),
    networkMs: total.networkMs + time.networkMs,
    pauseMs: total.pauseMs + time.pauseMs,
    queueMs: total.queueMs + time.queueMs,
    writeMs: total.writeMs + time.writeMs,
    writeBusyMs: total.writeBusyMs + time.writeBusyMs,
    handoffMs: total.handoffMs + time.handoffMs,
    otherMs: total.otherMs + time.otherMs,
    stalledMs: total.stalledMs + time.stalledMs,
  };
}

/**
 * Сколько площадок плановый опрос берёт за один такт (такт — 5 минут,
 * `server/index.ts`). Доски работодателей исчисляются сотнями и после запуска
 * процесса все до одной «пора опросить»: залп из сотен одновременных запросов —
 * это и невежливо к чужим серверам, и мегабайты ответов в памяти одного
 * процесса. Партия берётся с самых давно не опрошенных, поэтому очередь
 * проходит целиком, а не по кругу первым двенадцати (B202).
 */
export const SYNC_BATCH_LIMIT = 12;

export interface SyncTickStats {
  readonly selected: number;
  readonly synced: number;
  readonly errors: number;
  readonly timedOut: number;
  readonly deferred: number;
  readonly durationMs: number;
  /** B911: то же по площадкам и конец последнего чтения каждой. */
  readonly platforms?: Readonly<Record<string, TickPlatform>>;
  /** B903: время каналов, закончивших опрос с прошлого такта. */
  readonly time: TickChannelTime;
  /** B886: сколько источников ещё ждут разового перечитывания; без него поля нет. */
  readonly rereadsLeft?: number;
  /** B911: почему давно не читанные источники не взяты в этот такт. */
  readonly stale?: StaleTally;
  /** B911: порция досок «всё старше 180 дней». */
  readonly aged?: AgedTally;
  /** B911: чтения компаний LinkedIn за такт. */
  readonly linkedin?: LinkedinTickTally;
}

export interface LinkedinTickTally {
  readonly paused: number;
  readonly full: number;
  readonly partial: number;
}

function linkedinTally(
  outcomes: readonly SourceSyncOutcome[],
  isLinkedin: (sourceId: string) => boolean,
): LinkedinTickTally {
  const mine = outcomes.filter((outcome) => isLinkedin(outcome.sourceId));
  const read = mine.filter((outcome) => outcome.status === 'healthy');
  const partial = read.filter((outcome) => outcome.partial).length;
  return {
    paused: mine.filter((outcome) => outcome.status === 'paused').length,
    full: read.length - partial,
    partial,
  };
}

/** Отказ площадки (общая пауза или 429) — не неисправность этого источника. */
function isLinkedinRefusal(source: VacancySourceConfig): boolean {
  return Boolean(source.linkedinOrgId) && /\b429\b/.test(source.lastErrorMessage ?? '');
}

function sourceHost(source: VacancySourceConfig): string {
  try {
    return new URL(source.targetUrl).hostname.toLowerCase();
  } catch {
    return source.id;
  }
}

function tierOf(source: VacancySourceConfig): 1 | 2 | 3 {
  return source.channelTier ?? 3;
}

/** Приостановленную площадку перепроверяют не чаще этого срока. */
export const DEAD_SOURCE_RECHECK_MS = 7 * 24 * 60 * 60 * 1000;

/** Столько приостановленных площадок идёт за такт: после старта они не уходят залпом. */
const DEAD_SOURCE_RECHECKS_PER_TICK = 1;

/**
 * Перепроверка ссылок идёт шире обычной выборки: улов уже записан, и вакансии
 * с нерабочими ссылками нужно снять до пересборки кластеров.
 */
const DEAD_SOURCE_LINK_SAMPLE = 100;

/**
 * Как движок пересобирает кластеры после волны опроса.
 *
 * `sync` — сразу и в этом же вызове: тесты и маленькие пулы. `background` —
 * асинхронно, уступая цикл событий, и не чаще раза в `minIntervalMs`; чтение
 * никогда не ждёт сборки и отдаёт текущие кластеры. На проде разбор 173 000
 * записей из базы стоит 1–2 минуты процессора: синхронная сборка на каждую
 * пятиминутную волну держала службу без ответа и была откачена
 * (2026-09-15, B221). Полная пересборка уходит со срезом 3.
 *
 * `off` — запрет полной пересборки (B230): пул и состояние площадок пишутся,
 * кластеры не трогаются ни синхронно, ни в фоне, а явный вызов бросает
 * ошибку. Это режим HTTP-процесса на проде, где весь пул в кучу не входит.
 *
 * `keyed` — сведение по ключам (B230): каждый улов сводится партиями с
 * кластерами, которые задели его ключи в `vacancy_cluster_keys`; ушедшие из
 * среза записи снимаются с кластеров точечно. Полная пересборка запрещена
 * так же, как в `off`. Это режим обслуживателя.
 */
export type ReclusterMode =
  | { mode: 'sync' }
  | { mode: 'background'; minIntervalMs: number }
  | { mode: 'off' }
  | { mode: 'keyed'; batchSize: number };

/**
 * Сколько записей одной партии сведения по ключам (B230). Партия идёт одним
 * куском, поэтому её размер задаёт стоянку очереди событий. Прод 05.11, 1000
 * вакансий hh: партия 500 дала 15,8 с за раз и 28 с всего, партия 10 дала 1,7 с
 * за раз и 31 с всего: 71 с из 75 в профиле уходит на чтение кандидатов.
 */
export const DEFAULT_KEYED_BATCH_SIZE = 10;

/** Режимы, в которых полная пересборка кластеров запрещена. */
function forbidsFullRecluster(mode: ReclusterMode): boolean {
  return mode.mode === 'off' || mode.mode === 'keyed';
}

/** HTTP `off` never contacts a source; the maintenance process owns fetches. */
function forbidsDirectSourceSync(mode: ReclusterMode): boolean {
  return mode.mode === 'off';
}

export class ReclusterDisabledError extends Error {
  constructor(message = 'recluster is off: full cluster rebuild is banned in this process') {
    super(message);
    this.name = 'ReclusterDisabledError';
  }
}

export const DEFAULT_RECLUSTER_MIN_INTERVAL_MS = 15 * 60 * 1000;

function lastSyncMs(source: VacancySourceConfig): number {
  if (!source.lastSyncAt) return 0;
  const parsed = Date.parse(source.lastSyncAt);
  return Number.isNaN(parsed) ? 0 : parsed;
}

function statusFromMessage(message: unknown): number | undefined {
  const match =
    typeof message === 'string' ? message.match(/vacancy_source_unreachable: (\d{3})\b/) : null;
  return match ? Number(match[1]) : undefined;
}

/** Polls in a row that must answer 404 before an ATS board counts as closed. */

function extractErrorHttpDetails(err: unknown): { statusCode?: number; retryAfterHeader?: string } {
  if (!err || typeof err !== 'object') return {};
  const obj = err as Record<string, unknown>;
  const statusCode =
    typeof obj.statusCode === 'number'
      ? obj.statusCode
      : typeof obj.status === 'number'
        ? obj.status
        : typeof (obj.response as Record<string, unknown> | undefined)?.status === 'number'
          ? ((obj.response as Record<string, unknown>).status as number)
          : statusFromMessage(obj.message);

  const headers =
    (obj.headers as { get?: (k: string) => string | null } | undefined) ??
    ((obj.response as Record<string, unknown> | undefined)?.headers as
      { get?: (k: string) => string | null } | undefined);

  let retryAfterHeader =
    typeof headers?.get === 'function' ? headers.get('retry-after') : undefined;

  const message = err instanceof Error ? err.message : String(err);
  let resolvedStatus = statusCode;
  if (!resolvedStatus) {
    if (message.includes('429')) resolvedStatus = 429;
    else if (message.includes('403')) resolvedStatus = 403;
    else if (message.includes('503')) resolvedStatus = 503;
  }
  if (!retryAfterHeader) {
    const match = message.match(/retry-after:\s*([^\s,]+)/iu);
    if (match) retryAfterHeader = match[1];
  }

  return { statusCode: resolvedStatus, retryAfterHeader: retryAfterHeader ?? undefined };
}

/** B903: опрос прерван по сроку: не 404 и не отказ сети. */
const LANE_ABORTED = 'vacancy_source_lane_aborted';

/** Что запись среза узнала о чтении: по этому переписываются состояние и счётчики. */
interface WrittenReading {
  readonly slice: { readonly total: number; readonly active: number };
  readonly known: ReturnType<NonNullable<VacancyPoolStore['countListed']>> | undefined;
  readonly freshFetched: UnifiedVacancy[];
  readonly refusedClosed: number;
  readonly partial: boolean;
  readonly closed: number;
  readonly replaceRefused: ReplaceRefusal | undefined;
  readonly held: number;
}

type SourceVerdict = 'aged' | 'paused' | 'live';

interface QueueOptions {
  readonly rereadSinceMs?: number;
  readonly sourceQueue?: boolean;
  readonly readingDay?: ReadingDayLog;
  readonly laneSeats?: LaneSeats;
  readonly agedBoards?: AgedBoardOptions;
}

function sitePagesOf(options?: {
  readonly linkProbe?: LinkProbe;
  readonly sitePages?: { readonly probe: LinkProbe; readonly pace?: HostPace };
}) {
  return options?.sitePages ?? (options?.linkProbe ? { probe: options.linkProbe } : undefined);
}

/** Выбор такта. `all` — список площадок на его начало: изменения посреди выбора ждут следующего. */
interface WavePick {
  readonly companyLane: VacancySourceConfig[];
  readonly live: VacancySourceConfig[];
  readonly rechecks: VacancySourceConfig[];
  readonly agedPortion: VacancySourceConfig[];
  readonly side: VacancySourceConfig[];
  readonly all: readonly VacancySourceConfig[];
  readonly dueIds: ReadonlySet<string>;
  readonly deadIds: ReadonlySet<string>;
  readonly rereadsLeft?: number;
}

/** B909: больше копий одной вакансии до отклика не спрашиваем. */
const CHECKED_COPIES = 5;

export class MultiSourceVacancyEngine {
  private readonly existenceRunning = new Map<string, Promise<Existence>>();
  private listingsCache: { at: number; value: CatalogListingSummary[] | undefined } | null = null;
  /** Whole-catalog total: the one count no listing summary covers. */
  private rootTotalCache: { at: number; total: number } | null = null;
  private readonly now: () => number = () => Date.now();

  private sources: Map<string, VacancySourceConfig> = new Map();
  private clusters: VacancyCluster[] = [];
  private clusterBuilder?: IncrementalClusterBuilder;
  private pendingVacancies: UnifiedVacancy[] = [];
  /** A complete source replacement invalidates the old cluster membership. */
  private requiresFullRecluster = false;
  /** Сколько уловов сведено по ключам (B230) — для журнала обслуживателя. */
  private keyedClusterings = 0;
  private fetcher?: SourceFetcher;
  private readonly holdSource: (source: VacancySourceConfig) => boolean;
  private readonly loadRequestedSource?: (sourceId: string) => VacancySourceConfig | undefined;
  private readonly companyLaneSourceTimeoutMs: number;
  private readonly laneStartBudgetMs: number;
  private rereadSinceMs?: number;
  private sourceQueue = false;
  private laneSeats = new LaneSeats();
  private readonly oldListTwins: OldListTwins;
  private readingDay?: ReadingDayLog;
  /** B903: хост, ответивший 429, отдыхает до этого момента. */
  private readonly hostPausedUntil = new Map<string, number>();
  private lastTickStats: SyncTickStats = {
    selected: 0,
    synced: 0,
    errors: 0,
    timedOut: 0,
    deferred: 0,
    durationMs: 0,
    time: emptyTickTime(),
  };
  private tickTime = emptyTickTime();
  /** Чтения боковой полосы, начатые последним тактом. */
  private sideStarted: Promise<SourceSyncOutcome[]> = Promise.resolve([]);
  /** Крупные записи полосы идут по одной. */
  private sideWrites: Promise<unknown> = Promise.resolve();
  private readonly skippedReadings = new Set<string>();
  private readonly emptyBoardChecks = new EmptyBoardChecks();
  private readonly laneAbortMs: number;
  private readonly signal?: AbortSignal;
  private readonly stopReadingGraceMs: number;
  /**
   * Где лежит пул. Движок не держит копию в куче: каждое чтение — вопрос к
   * хранилищу, и память следует за размером запроса, а не пула (B221). Без
   * базы (тесты) это пул в памяти с теми же ответами.
   */
  private readonly pool: VacancyPoolStore;
  /** In-flight syncs, so a slow source cannot be started twice at once. */
  private running: Map<string, Promise<SourceSyncOutcome>> = new Map();
  private readonly syncRecords = new Map<string, SyncRecord>();
  /** Что опросы установили про каждую площадку — вход живости и доверия (B200). */
  private observations: Map<string, SourceObservations> = new Map();
  /** Право читать площадку из реестра B199; без записи право не установлено. */
  private rights: Map<string, SourceAddressRight> = new Map();
  /** Когда обход ссылок последний раз доходил до площадки (B200 срез 2). */
  private linkCheckedAt: Map<string, number> = new Map();
  /** Вежливый диспетчер опроса: отступ, retry-after, бюджет и адаптация (B204). */
  private readonly scheduler: PoliteScheduler = new PoliteScheduler();
  /** Принесла ли волна что-то новое в пул с последней пересборки кластеров. */
  private poolChangedSinceRecluster = false;
  private reclusterCount = 0;
  private readonly reclusterMode: ReclusterMode;
  /** Идущая фоновая сборка; вторая параллельно не запускается. */
  private reclusterInFlight?: Promise<void>;
  /** Когда фоновая сборка закончилась в последний раз (мс). */
  private reclusterFinishedAt = 0;
  private lastReclusterMs = 0;
  private reclusterTimer?: ReturnType<typeof setTimeout>;

  /**
   * Кто спрашивает у площадки её `robots.txt`. Без него право берётся из
   * реестра — из замера, сделанного когда-то руками; с ним площадка называет
   * своё правило сама (B204).
   */
  private readonly robots?: RobotsPolicyLoader;

  /**
   * Кто ходит по ссылке объявления. Без него обход не делается вовсе: живость
   * ссылок — измерение, а не догадка, и выдумывать её нельзя (B200 срез 2).
   */
  private readonly linkProbe?: LinkProbe;
  private readonly sitePages?: { readonly probe: LinkProbe; readonly pace?: HostPace };
  private readonly linkedinProbe?: LinkedinLivenessProbe;
  private readonly unseenWalk = new UnseenLinkWalk(
    undefined,
    undefined,
    sharedGoneStore,
    undefined,
    sharedUnansweredStore,
  );
  private readonly descriptionLoader?: VacancyDescriptionLoader;
  private readonly descriptionLoads = new Map<string, Promise<VacancyDescriptionLoadResult>>();
  private readonly workdayDetailFetch?: WorkdayDetailFetch;
  private readonly textFetchThread?: TextFetchThread;
  private workdayDescriptions?: WorkdayDescriptionBackfill;
  private absentConfirm?: AbsentConfirm;
  private unparsedLogged = 0;
  private oracleSweep?: OracleSweep;
  private sweepStopped?: SweepReport['stopped'];
  /** B911: сбрасывается при любой смене набора источников. */
  private oracleBoards?: ReadonlyMap<string, readonly string[]>;
  private successFactors?: SuccessFactorsCheck;
  /** B970: растёт при каждом изменении состава реестра; по ней админка сбрасывает порядок. */
  public registryRevision = 0;
  private restoredCards?: RestoreRemoved;
  /** Список возврата (B911), приехавший с кодом; тест подставляет свой. */
  restoreList: string = ORACLE_REMOVED;
  private hhCatalogText?: HhCatalogTextBackfill;
  private lastHhSideStepAt = 0;
  private agedBoards = new AgedBoardPortion();
  private readonly tickVerdicts = new Map<string, SourceVerdict>();
  /** Successful fetches become cached only after the pool write also succeeds. */
  private readonly persistedDescriptionIds = new Set<string>();

  constructor(options?: {
    sources?: VacancySourceConfig[];
    fetcher?: SourceFetcher;
    pool?: VacancyPoolStore;
    robots?: RobotsPolicyLoader;
    linkProbe?: LinkProbe;
    /** B911: проба обхода страниц сайтов с темпом на хост; без неё — `linkProbe`. */
    sitePages?: { readonly probe: LinkProbe; readonly pace?: HostPace };
    descriptionLoader?: VacancyDescriptionLoader;
    /** Состояния площадок прочитает `restore`/`restoreAsync`, не конструктор. */
    deferSourceStates?: boolean;
    /** B797: гостевая проверка объявления LinkedIn; без неё его строки не сверяются. */
    linkedinProbe?: LinkedinLivenessProbe;
    recluster?: ReclusterMode;
    /** Роли кандидатов для очереди текста hh (02.11); без них очередь — каталог и пул. */
    workdayDetailFetch?: WorkdayDetailFetch;
    /** B886: запрос и разбор текста в отдельном потоке; без него — прежний путь. */
    textFetchThread?: TextFetchThread;
    /** Источник сейчас нельзя опрашивать (пауза бюджета LinkedIn): место в волне не занимает. */
    holdSource?: (source: VacancySourceConfig) => boolean;
    loadRequestedSource?: (sourceId: string) => VacancySourceConfig | undefined;
    /** B628: сколько полоса каналов компаний ждёт один источник, прежде чем освободить место. */
    companyLaneSourceTimeoutMs?: number;
    /** B903: сколько от начала такта полоса ещё начинает новые опросы. */
    laneStartBudgetMs?: number;
    /** B886: момент, после которого чтению можно верить: прочитанное раньше перечитывается раз. */
    rereadSinceMs?: number;
    /** B886: общая очередь по давности; выключено — прежний порядок опроса. */
    sourceQueue?: boolean;
    readingDay?: ReadingDayLog;
    laneSeats?: LaneSeats;
    /** B911: порция досок, остановленных по возрасту; без неё они перепроверяются по одной. */
    agedBoards?: AgedBoardOptions;
    /** B759: после отмены площадки не опрашиваются, начатые чтения получают короткий срок. */
    signal?: AbortSignal;
    laneAbortMs?: number;
    stopReadingGraceMs?: number;
    /** B934: буфер прочитанного; без него волна пишет в пул сама. */
  }) {
    this.signal = options?.signal;
    this.laneAbortMs = options?.laneAbortMs ?? COMPANY_LANE_ABORT_MS;
    this.stopReadingGraceMs = options?.stopReadingGraceMs ?? STOP_READING_GRACE_MS;
    this.holdSource = options?.holdSource ?? (() => false);
    this.loadRequestedSource = options?.loadRequestedSource;
    this.laneStartBudgetMs = options?.laneStartBudgetMs ?? COMPANY_LANE_START_BUDGET_MS;
    this.configureQueue(options);
    this.companyLaneSourceTimeoutMs =
      options?.companyLaneSourceTimeoutMs ?? COMPANY_LANE_SOURCE_TIMEOUT_MS;
    this.reclusterMode = options?.recluster ?? { mode: 'sync' };
    this.registerInitial(options?.sources ?? DEFAULT_VACANCY_SOURCES);
    this.oldListTwins = new OldListTwins(this.sources.keys());
    this.fetcher = options?.fetcher;
    this.pool = options?.pool ?? new MemoryVacancyPoolStore();
    this.robots = options?.robots;
    [this.linkProbe, this.sitePages] = [options?.linkProbe, sitePagesOf(options)];
    this.linkedinProbe = options?.linkedinProbe;
    this.descriptionLoader = options?.descriptionLoader;
    this.workdayDetailFetch = options?.workdayDetailFetch;
    this.textFetchThread = options?.textFetchThread;
    // Source state is a small bounded registry, unlike the vacancy/cluster
    // pool. Load it immediately so the HTTP admin surface can show a durable
    // manual-sync request without hydrating any pool rows (B231).
    // B901: обслуживание читает их в restoreAsync; второе чтение 248 тыс. строк стоило 11 с на старт.
    if (!options?.deferSourceStates) this.restoreSourceStates();
  }

  private sliceRecounts: SliceRecounts | undefined;
  private collector: CollectorWiring | undefined;
  /** Снимается на каждый отбор волны: запрос буфера на каждую площадку был бы дорог. */
  private bufferHolds: (source: VacancySourceConfig) => boolean = () => false;
  /** Опросы прошлой волны на начало выбора: закончившийся посреди выбора второй раз не берётся. */
  private runningAtPick: ReadonlySet<string> = new Set();

  /** B761: в потоке чтения, если хранилище это умеет; хранилище в памяти считает сразу. */
  private recountSlice(source: VacancySourceConfig): void {
    const count = this.pool.countSourceSliceAsync?.bind(this.pool);
    if (!count) {
      const slice = this.pool.countSourceSlice(source.id);
      source.itemsFoundTotal = slice.total;
      source.itemsActiveTotal = slice.active;
      return;
    }
    this.sliceRecounts ??= new SliceRecounts(count, (id) => this.sources.get(id));
    this.sliceRecounts.request(source);
  }

  private configureSourcePoliteness(source: VacancySourceConfig): void {
    this.scheduler.setRobotsPolicy(source.id, { verdict: 'allowed' });
    if (source.lastSyncAt) {
      const parsed = Date.parse(source.lastSyncAt);
      if (!Number.isNaN(parsed)) {
        this.scheduler.recordAttempt(source.id, { success: true, nowMs: parsed });
      }
    }
  }

  /**
   * B641 10.11: with ~3 000 sources the full state read (observations JSON,
   * slice counts) took up to 8.5 s on every 5 s poll. Only request columns.
   */
  private refreshRequestedSyncs(): void {
    const load = this.pool.loadRequestedSourceSyncs?.bind(this.pool);
    if (!load) {
      this.restoreSourceStates();
      return;
    }
    const pending = new Map(load().map((row) => [row.sourceId, row]));
    if (this.loadRequestedSource) {
      for (const id of pending.keys()) {
        if (this.sources.has(id)) continue;
        const source = this.loadRequestedSource(id);
        if (source?.id === id && source.enabled) this.addOrUpdateSource(source);
      }
    }
    for (const source of this.sources.values()) {
      const row = pending.get(source.id);
      source.syncRequestedAt = row?.syncRequestedAt;
      source.syncStartedAt = row?.syncStartedAt;
    }
  }

  private restoreSourceStates(sourceIds?: readonly string[]): void {
    for (const state of this.pool.loadSourceStates(sourceIds)) {
      const source = this.sources.get(state.sourceId);
      if (!source) continue;
      source.lastSyncAt = state.lastSyncAt;
      source.lastStatus = state.lastStatus;
      // A disabled source is not failing: its registry reason says why it is
      // off, so an error stored before it was switched off is stale (03.11).
      source.lastErrorMessage = source.enabled ? state.lastErrorMessage : undefined;
      source.itemsFoundTotal = state.itemsFoundTotal;
      source.itemsActiveTotal = state.itemsActiveTotal;
      // The snapshot is written by the last successful sync. A source that is
      // not healthy (disabled, failing) never refreshes it while its rows
      // expire, so the admin kept showing 41 271 for an empty slice
      // (2026-11-03). One indexed point count per such source, not per start.
      delete source.countsPending;
      // B886: пустых чтений бывают сотни, а запусков 2–3 в час: их числа уже посчитаны.
      if (countsMayBeStale(state) && state.itemsFoundTotal > 0) this.recountSlice(source);
      source.syncRequestedAt = state.syncRequestedAt;
      source.syncStartedAt = state.syncStartedAt;
      if (state.observations) {
        // Расписание живёт только в планировщике: вторая копия в наблюдениях на 157 000
        // площадок занимала кучу, а при записи всё равно заменяется на расписание планировщика.
        const { schedule, ...observed } = state.observations;
        this.observations.set(state.sourceId, observed);
        if (schedule) this.scheduler.importState({ [state.sourceId]: schedule });
      }
    }
  }

  /**
   * Loads what an earlier process synced. Without it a restart — and therefore
   * every deploy — served an empty «Возможности» until the scheduler's next
   * run, and every source claimed it had never been read (B164).
   *
   * Since B221 nothing is lifted into the heap: the store is pruned, source
   * states are read back, and the pool is served from the store as it is.
   */
  public restore(nowMs: number = Date.now()): { restored: number } {
    this.pruneStore();
    // Синхронный вариант дочитывает базу до конца: он для тестов и для
    // процесса, которому некому уступать цикл событий.
    while ((this.pool.backfillStep?.() ?? 0) > 0) {
      /* следующий шаг */
    }
    return this.finishRestore(nowMs);
  }

  /**
   * Async variant that yields to the event loop between backfill steps,
   * keeping HTTP response latency low while a pool written before B221 is
   * being read through once (B218, B221).
   */
  public async restoreAsync(
    nowMs: number = Date.now(),
    // 250 строк — около 0,6 с на VM прода (0,2 мс на строку локально, прод
    // медленнее в ~12 раз): дольше держать цикл событий на старте нельзя.
    chunkSize = 250,
    options: { prune?: boolean; backfill?: boolean } = {},
  ): Promise<{ restored: number }> {
    // A large SQLite pool may need a write-side maintenance pass. Production
    // readiness must not wait for that pass; callers can keep the historical
    // pruning behavior for small/test stores with the default.
    if (options.prune !== false) this.pruneStore();
    if (options.backfill !== false) {
      while ((this.pool.backfillStep?.(chunkSize) ?? 0) > 0) {
        await new Promise((resolve) => setImmediate(resolve));
      }
    }
    // B901: счёт свежих строк (18 с на проде) читается в своём потоке, а не держит цикл на старте.
    this.finishRestore(nowMs, false);
    return { restored: await this.poolSizeInWorker() };
  }

  /**
   * Чистка и дочитывание после готовности (B649-2): старт на проде ждал их
   * 266 с. Здесь каждая транзакция и каждое окно — отдельный шаг, между ними
   * цикл событий свободен; `shouldStop` прерывает проход при остановке.
   * Чистка неизвестных источников — та же, с защитой неполного реестра.
   */
  public async maintainStoreAsync(
    _nowMs: number = Date.now(),
    shouldStop: () => boolean = () => false,
    options: StorePassOptions = {},
  ): Promise<{ backfillWindows: number }> {
    // B759: в фоне между транзакциями пауза, остановка прерывает проход, шаги продолжаются.
    return runStorePassSteps({
      pool: this.pool,
      knownSourceIds: Array.from(this.sources.keys()),
      shouldStop,
      pruneClustersSync: () => this.pruneClusters(),
      options,
    });
  }

  private pruneStore(): void {
    this.pool.prune(Array.from(this.sources.keys()));
    this.pruneClusters();
  }

  private pruneClusters(): void {
    if (typeof this.pool.pruneClusterKeys === 'function') {
      this.pool.pruneClusterKeys();
      // SQLite-backed production reads remain page-sized after a restart. The
      // in-memory snapshot is intentionally empty until an explicit rebuild or
      // point lookup asks for more data.
      this.clusters = [];
      this.clusterBuilder = new IncrementalClusterBuilder([]);
      return;
    }
    if (this.clusters.length === 0 && this.poolHasClusters()) {
      this.clusters = typeof this.pool.loadClusters === 'function' ? this.pool.loadClusters() : [];
      this.clusterBuilder = new IncrementalClusterBuilder(this.clusters);
    }
    this.clusterBuilder ??= new IncrementalClusterBuilder(this.clusters);
  }

  private poolHasClusters(): boolean {
    if (typeof this.pool.hasClusters === 'function') return this.pool.hasClusters();
    return typeof this.pool.countClusters === 'function' && this.pool.countClusters() > 0;
  }

  private finishRestore(nowMs: number, countRestored = true): { restored: number } {
    this.restoreSourceStates();
    // B901: нужен только ответ «есть ли кластеры»; count(*) по 460 тыс. строк стоил 8 с на старте.
    const persistedClusters = this.poolHasClusters();
    if (typeof this.pool.loadClustersPage === 'function') {
      // A disk-backed store already has the durable snapshot. Do not hydrate
      // every cluster just to answer the next public request; that was the
      // production OOM path. Public routes use loadClustersPage instead.
      this.clusters = [];
      this.clusterBuilder = new IncrementalClusterBuilder([]);
      this.poolChangedSinceRecluster = !persistedClusters;
    } else if (persistedClusters) {
      this.clusters = typeof this.pool.loadClusters === 'function' ? this.pool.loadClusters() : [];
      this.clusterBuilder = new IncrementalClusterBuilder(this.clusters);
      this.poolChangedSinceRecluster = false;
    } else {
      this.poolChangedSinceRecluster = true;
    }
    return { restored: countRestored ? this.pool.countVacancies(freshnessWindow(nowMs)) : 0 };
  }

  /**
   * Размеры долгоживущих коллекций для строки `maintenance-memory` (B761): какая из них
   * растёт между опросами. Только `size` и счётчики — обходов записей здесь нет.
   */
  public memoryStats(): Record<string, number> {
    const robots = this.robots?.stats();
    return {
      sources: this.sources.size,
      observations: this.observations.size,
      schedulerStates: this.scheduler.stateCount,
      linkCheckedAt: this.linkCheckedAt.size,
      unseenAsked: this.unseenWalk.askedAt.size,
      descriptionLoads: this.descriptionLoads.size,
      persistedDescriptionIds: this.persistedDescriptionIds.size,
      pendingVacancies: this.pendingVacancies.length,
      clusters: this.clusters.length,
      running: this.running.size,
      robotsOrigins: robots?.origins ?? 0,
      robotsChars: robots?.chars ?? 0,
    };
  }

  /** B761: где стоят опросы в работе — числами, для журнала обслуживания. */
  public runningSummary(nowMs: number = Date.now()): RunningSummary {
    return summarizeRunning(this.syncRecords.values(), nowMs);
  }

  public getSources(): VacancySourceConfig[] {
    return Array.from(this.sources.values());
  }

  public getSource(id: string): VacancySourceConfig | undefined {
    return this.sources.get(id);
  }

  /**
   * Админский маршрут пишет только durable намерение. Сам fetcher вызывается
   * обслуживателем, иначе HTTP-процесс снова начнёт писать пул в режиме off.
   */
  public requestSourceSync(
    sourceId: string,
    requestedAt: string = new Date().toISOString(),
  ): RequestedSourceSync {
    const source = this.sources.get(sourceId);
    if (!source) throw new Error(`Источник вакансий ${sourceId} не найден`);
    if (!source.syncRequestedAt || source.syncRequestedAt < requestedAt) {
      source.syncRequestedAt = requestedAt;
      if (this.pool.requestSourceSync) {
        this.pool.requestSourceSync(sourceId, requestedAt);
      } else {
        this.persistSourceState(source);
      }
    }
    return {
      sourceId,
      requestedAt: source.syncRequestedAt,
      ...(source.syncStartedAt ? { startedAt: source.syncStartedAt } : {}),
    };
  }

  public requestAllSourceSyncs(
    requestedAt: string = new Date().toISOString(),
  ): RequestedSourceSync[] {
    return Array.from(this.sources.values())
      .filter((source) => source.enabled)
      .map((source) => this.requestSourceSync(source.id, requestedAt));
  }

  public getRequestedSourceSyncs(): RequestedSourceSync[] {
    // The HTTP process can enqueue a request after the worker was started.
    // Source state is tiny and bounded by the registry, so refresh it before
    // every worker tick instead of keeping a stale in-memory queue (B231).
    this.refreshRequestedSyncs();
    return Array.from(this.sources.values())
      .filter(
        (source): source is VacancySourceConfig & { syncRequestedAt: string } =>
          typeof source.syncRequestedAt === 'string',
      )
      .map((source) => ({
        sourceId: source.id,
        requestedAt: source.syncRequestedAt,
        ...(source.syncStartedAt ? { startedAt: source.syncStartedAt } : {}),
      }));
  }

  public markSourceSyncStarted(
    request: RequestedSourceSync,
    startedAt = new Date().toISOString(),
  ): boolean {
    const source = this.sources.get(request.sourceId);
    if (!source || source.syncRequestedAt !== request.requestedAt) return false;
    const marked = this.pool.markSourceSyncStarted?.(
      request.sourceId,
      request.requestedAt,
      startedAt,
    );
    if (marked === false) return false;
    source.syncStartedAt = startedAt;
    if (marked === undefined) this.persistSourceState(source);
    return true;
  }

  public clearSourceSyncRequest(request: RequestedSourceSync): boolean {
    const source = this.sources.get(request.sourceId);
    if (!source || source.syncRequestedAt !== request.requestedAt) return false;
    const cleared =
      this.pool.clearSourceSyncRequest?.(request.sourceId, request.requestedAt) ?? false;
    if (!cleared && this.pool.requestSourceSync === undefined) {
      source.syncRequestedAt = undefined;
      source.syncStartedAt = undefined;
      return true;
    }
    if (!cleared) return false;
    source.syncRequestedAt = undefined;
    source.syncStartedAt = undefined;
    return true;
  }

  public getManualSourceSyncState(sourceId: string): ManualSourceSyncState {
    const source = this.sources.get(sourceId);
    if (!source?.syncRequestedAt) return { status: 'ready' };
    return {
      status: source.syncStartedAt ? 'running' : 'queued',
      requestedAt: source.syncRequestedAt,
      ...(source.syncStartedAt ? { startedAt: source.syncStartedAt } : {}),
    };
  }

  /** An account is gone: its campaign target no longer steers the hh text queue. */
  public forgetHhTextRoleTarget(candidateId: string): void {
    this.pool.forgetHhTextRoleTarget?.(candidateId);
  }

  /**
   * Refreshes only the bounded source-state registry; it never hydrates pool rows.
   * With ids only those sources are re-read (B736: the admin page, not 76 000 rows).
   */
  public refreshPersistedSourceState(sourceIds?: readonly string[]): void {
    this.restoreSourceStates(sourceIds);
  }

  public isSourcePaused(sourceId: string, nowMs: number = Date.now()): boolean {
    return this.isPaused(sourceId, nowMs);
  }

  public loadSourceStateStamps(afterId: string, limit: number): readonly SourceStateStamp[] {
    return this.pool.loadSourceStateStamps?.(afterId, limit) ?? [];
  }

  public addOrUpdateSource(source: VacancySourceConfig): void {
    this.registryRevision += 1;
    this.sources.set(source.id, { ...source });
    this.oracleBoards = undefined;
    silenceCaseTwin(this.sources, source.id);
    this.oldListTwins.add(source.id);
    this.rememberRight(source);
    this.configureSourcePoliteness(source);
  }

  private configureQueue(options?: QueueOptions): void {
    this.rereadSinceMs = options?.rereadSinceMs;
    this.sourceQueue = options?.sourceQueue ?? false;
    this.readingDay = options?.readingDay;
    this.laneSeats = options?.laneSeats ?? new LaneSeats();
    this.agedBoards = new AgedBoardPortion(options?.agedBoards);
  }

  private registerInitial(initial: readonly VacancySourceConfig[]): void {
    for (const src of initial) {
      this.sources.set(src.id, { ...src });
      this.oracleBoards = undefined;
      this.rememberRight(src);
      this.configureSourcePoliteness(src);
    }
    for (const id of this.sources.keys()) silenceCaseTwin(this.sources, id);
  }

  /**
   * Право берётся только из реестра B199. Источник, пришедший без него,
   * остаётся fail-closed: «право не установлено» — это не разрешение.
   */
  private rememberRight(source: VacancySourceConfig): void {
    const right = (source as { addressStatus?: SourceAddressRight }).addressStatus;
    if (right) this.rights.set(source.id, right);
  }

  /** Здоровье каждой площадки: живость и доверие считаются раздельно (B200). */
  public getSourceHealth(
    sourceId: string,
    nowMs: number = Date.now(),
  ): SourceHealthReportItem | undefined {
    const source = this.sources.get(sourceId);
    if (!source) return undefined;
    return {
      sourceId: source.id,
      sourceName: source.name,
      ...this.healthOf(source.id, nowMs),
      schedule: this.scheduler.getScheduleInfo(source.id, nowMs, source.refreshIntervalMinutes),
    };
  }

  public getSourceHealthReport(nowMs: number = Date.now()): SourceHealthReportItem[] {
    return Array.from(this.sources.keys()).flatMap((sourceId) => {
      const measured = this.getSourceHealth(sourceId, nowMs);
      return measured ? [measured] : [];
    });
  }

  private healthOf(sourceId: string, nowMs: number): SourceHealth {
    const rawObs = this.observations.get(sourceId) ?? emptySourceObservations();
    // Health is called by the scheduler for every source. A disk-backed pool
    // must not hydrate the complete cluster snapshot just to render a verdict;
    // the observation ledger is the durable signal until an explicit matching
    // or rebuild operation asks for the full in-memory view.
    this.ensureClusters({ hydrateDisk: false });
    const authenticity =
      this.clusters.length > 0
        ? calculateSourceAuthenticity(sourceId, this.clusters)
        : rawObs.authenticity;
    const health = describeSourceHealth(
      { ...rawObs, authenticity },
      { addressStatus: this.rights.get(sourceId) ?? 'not_established' },
      nowMs,
      this.sourceQueue ? 'known_dates' : 'any_date',
    );
    return SIDE_LANE_SOURCE_IDS.has(sourceId)
      ? { ...health, liveness: { ...health.liveness, pausedBecause: null } }
      : health;
  }

  /** B886: новые Indeed под суточным пределом, известные проходят все. */
  private withinDailyNew(
    sourceId: string,
    fetched: readonly UnifiedVacancy[],
  ): { kept: readonly UnifiedVacancy[]; held: number } {
    if (sourceId !== INDEED_SOURCE_ID) return { kept: fetched, held: 0 };
    const seen = this.observations.get(sourceId) ?? emptySourceObservations();
    const known = (id: string): boolean => this.pool.hasVacancy(id);
    const { kept, newToday, held } = capNewRecords(fetched, known, seen.newToday, Date.now());
    this.observations.set(sourceId, { ...seen, newToday });
    return { kept, held };
  }

  /** Провал чтения: сбой сети и 5xx отличаются от 404 самой доски (B878). */
  private observeFailure(sourceId: string, atMs: number, statusCode: number | undefined): void {
    this.observe(sourceId, {
      succeeded: false,
      atMs,
      notFound: statusCode === 404,
      outage: statusCode === undefined || statusCode >= 500,
    });
  }

  private observe(sourceId: string, reading: Parameters<typeof recordReading>[1]): void {
    this.observations.set(
      sourceId,
      recordReading(this.observations.get(sourceId) ?? emptySourceObservations(), reading),
    );
  }

  public toggleSource(sourceId: string, enabled: boolean): VacancySourceConfig {
    const source = this.sources.get(sourceId);
    if (!source) throw new Error(`Источник ${sourceId} не найден`);
    source.enabled = enabled;
    this.rolloutWaiting?.delete(sourceId);
    return { ...source };
  }

  public removeSource(id: string): boolean {
    this.registryRevision += 1;
    this.oracleBoards = undefined;
    return this.sources.delete(id);
  }

  public getActiveClusters(): VacancyCluster[] {
    this.ensureClusters();
    return this.clusters.filter((c) => c.status === 'active');
  }

  /**
   * Public catalog reads must stay bounded. Hydrating every persisted cluster
   * for an SEO request defeated B221's disk-backed pool and eventually OOMed
   * the production Node process. Internal matching keeps its full path; only
   * public HTML gets this deliberate freshness-bounded page.
   */
  /**
   * Вакансии компании вне подборки (экран компании из «Хочу»): точечное чтение
   * по ключам работодателя, без загрузки всех кластеров в HTTP-путь.
   */
  /** One stored cluster by id (company screen: a wanted company's pool vacancy). */
  public getStoredCluster(clusterId: string): VacancyCluster | undefined {
    return this.pool.getCluster?.(clusterId);
  }

  public getCompanyClusters(companyName: string, limit = 20): VacancyCluster[] {
    return this.pool.loadClustersByCompany?.(companyName, limit) ?? [];
  }

  public getPublicCatalogClusters(limit = 24): VacancyCluster[] {
    if (typeof this.pool.loadClustersPage === 'function') {
      return this.pool
        .loadClustersPage(limit)
        .filter(
          (cluster) => cluster.status === 'active' && !this.pool.isClosedCluster?.(cluster.id),
        );
    }
    return this.getActiveClusters().slice(0, limit);
  }

  /**
   * Read the materialized public catalog when its bounded backfill is complete.
   * Memory stores first build their tiny in-process snapshot; SQLite stores do
   * not hydrate any cluster JSON here.
   */
  public getPublicCatalogEntriesPage(query: CatalogEntriesQuery): CatalogEntriesPage | undefined {
    if (typeof this.pool.loadCatalogEntriesPage !== 'function') return undefined;
    if (
      typeof this.pool.catalogProjectionReady === 'function' &&
      !this.pool.catalogProjectionReady()
    ) {
      return undefined;
    }
    if (typeof this.pool.loadClustersPage !== 'function') this.ensureClusters();
    const known = this.knownCatalogTotal(query);
    const page = this.pool.loadCatalogEntriesPage(
      known === undefined ? query : { ...query, knownTotal: known },
    );
    if (
      !query.place &&
      !query.role &&
      !query.format &&
      !query.company &&
      !query.title &&
      query.salaryFrom === undefined &&
      known === undefined
    ) {
      this.rootTotalCache = { at: this.now(), total: page.total };
    }
    return page;
  }

  /**
   * A total without the table scan: listed groups (>= 3) come from the cached
   * summaries, the whole catalog from the stored row (a TTL copy before it exists). Unlisted groups have < 3
   * entries and are counted exactly through an index. Stale by LISTINGS_CACHE_MS.
   */
  private knownCatalogTotal(query: CatalogEntriesQuery): number | undefined {
    if (query.knownTotal !== undefined) return query.knownTotal;
    const now = this.now();
    if (!query.place) {
      if (query.role) return undefined;
      // B776: maintenance stores the total; the count in the request is the fallback before it.
      const stored = this.pool.readCatalogEntriesTotal?.();
      if (stored !== undefined) return stored;
      const root = this.rootTotalCache;
      return root && now - root.at < LISTINGS_CACHE_MS ? root.total : undefined;
    }
    const listings = this.getPublicCatalogListings();
    return listings?.find((l) => l.place === query.place && l.role === query.role)?.count;
  }

  /** HTTP (B485): одна строка итогов по ключу; ошибка чтения — сводки нет. */
  public getCatalogTotals(): CatalogTotals | undefined {
    try {
      return this.pool.readCatalogTotals?.();
    } catch {
      return undefined;
    }
  }

  /** B996: какие из карточек заведены из-за закрытия другой. */
  public movedCards(clusterIds: readonly string[]): ReadonlySet<string> {
    return this.pool.movedCards?.(clusterIds) ?? new Set();
  }

  /** Обслуживание (B485): пересчёт итогов после сведения пула. */
  public refreshCatalogTotals(
    observedAt: string,
  ): CatalogTotals | undefined | Promise<CatalogTotals> {
    if (typeof this.pool.recomputeCatalogTotalsInSlices === 'function') {
      return this.pool.recomputeCatalogTotalsInSlices(observedAt);
    }
    return this.pool.recomputeCatalogTotals?.(observedAt);
  }

  public getPublicCatalogListings(): CatalogListingSummary[] | undefined {
    if (typeof this.pool.loadCatalogListings !== 'function') return undefined;
    if (
      typeof this.pool.catalogProjectionReady === 'function' &&
      !this.pool.catalogProjectionReady()
    ) {
      return undefined;
    }
    if (typeof this.pool.loadClustersPage !== 'function') this.ensureClusters();
    // The GROUP BY over the whole projection took ~1.8 s on prod and ran on
    // the event loop for every listing page; counts move only with
    // maintenance, so a short-lived copy is enough (B535).
    const now = this.now();
    if (this.listingsCache && now - this.listingsCache.at < LISTINGS_CACHE_MS) {
      return this.listingsCache.value;
    }
    const value = this.pool.loadCatalogListings();
    this.listingsCache = { at: now, value };
    return value;
  }

  /** B569: one row by primary key; maintenance computes it, the request never scans. */
  public getPublicCatalogSalaryStats(query: {
    place: string;
    role?: string;
  }): SalaryStats | undefined {
    return this.pool.getCatalogSalaryStats?.(query);
  }

  /** B889: top employers and format shares of one list; a primary-key read, never a scan. */
  public getPublicCatalogSectionFacts(query: {
    place: string;
    role?: string;
  }): SectionFacts | undefined {
    return this.pool.getCatalogSectionFacts?.(query);
  }

  /** B574: chip counts of one list; maintenance writes them, the request reads one row. */
  public getPublicCatalogChipCounts(listKey: string): ChipCounts {
    if (typeof this.pool.getCatalogChipCounts !== 'function') return {};
    if (typeof this.pool.loadClustersPage !== 'function') this.ensureClusters();
    return this.pool.getCatalogChipCounts(listKey);
  }

  /** B574: one page of a chip list; undefined while the projection is not ready. */
  public getPublicCatalogChipPage(query: CatalogChipQuery): CatalogEntriesPage | undefined {
    if (typeof this.pool.loadCatalogChipPage !== 'function') return undefined;
    if (
      typeof this.pool.catalogProjectionReady === 'function' &&
      !this.pool.catalogProjectionReady()
    ) {
      return undefined;
    }
    if (typeof this.pool.loadClustersPage !== 'function') this.ensureClusters();
    return this.pool.loadCatalogChipPage(query);
  }

  public getPublicCatalogEntry(key: string): CatalogEntryRow | undefined {
    if (typeof this.pool.getCatalogEntry !== 'function') return undefined;
    if (
      typeof this.pool.catalogProjectionReady === 'function' &&
      !this.pool.catalogProjectionReady()
    ) {
      return undefined;
    }
    if (typeof this.pool.loadClustersPage !== 'function') this.ensureClusters();
    return this.pool.getCatalogEntry(key);
  }

  public getPublicCatalogCluster(clusterId: string): VacancyCluster | undefined {
    if (typeof this.pool.getCluster === 'function') return this.pool.getCluster(clusterId);
    this.ensureClusters();
    return this.clusters.find((cluster) => cluster.id === clusterId);
  }

  /**
   * Один активный кластер по идентификатору для действий над одной вакансией
   * (отклик, контакты). `getActiveClusters().find(...)` на проде поднимал все
   * кластеры с диска и держал цикл событий минуты — сервер переставал
   * отвечать после одного нажатия (PRB-041).
   */
  public getActiveCluster(
    clusterId: string,
    choose: typeof clusterOfRecord = clusterOfRecord,
  ): VacancyCluster | undefined {
    const cluster = this.resolveClusterForId(clusterId);
    if (cluster?.status !== 'active' || this.pool.isClosedCluster?.(cluster.id)) return undefined;
    const prefix = 'cluster-';
    return clusterId.startsWith(prefix)
      ? this.clusterOfRecordId(cluster, clusterId.slice(prefix.length), choose)
      : cluster;
  }

  /** B992: то же для сохранённой: без записи в базе карточка с другими работами не показывается. */
  public getActiveClusterOfSaved(clusterId: string): VacancyCluster | undefined {
    return this.getActiveCluster(clusterId, clusterOfSavedRecord);
  }

  /** Кластер по id не подменяет запись чужой вакансией (24.11, склейки до B752). */
  private clusterOfRecordId(
    cluster: VacancyCluster,
    recordId: string,
    choose: typeof clusterOfRecord,
  ): VacancyCluster | undefined {
    const read = (id: string) => this.pool.getVacancy(id);
    return choose(
      cluster,
      recordId,
      read,
      (id) => this.pool.getVacancyIncludingExpired?.(id) ?? read(id),
    );
  }

  /**
   * B550: активный кластер каталога по ключу участника (URL вакансии) — один
   * индексированный запрос к `vacancy_cluster_keys`, без подъёма пула. С `savedId` карточка нужна
   * сохранённой: общий адрес нескольких работ её не доказывает (B992).
   */
  public getActiveClusterByMemberKey(key: string, savedId?: string): VacancyCluster | undefined {
    if (!key || typeof this.pool.clusterIdForMemberKey !== 'function') return undefined;
    const clusterId = this.pool.clusterIdForMemberKey(key);
    const cluster = clusterId ? this.getPublicCatalogCluster(clusterId) : undefined;
    if (cluster?.status !== 'active' || this.pool.isClosedCluster?.(cluster.id)) return undefined;
    const source = cluster.sources.find(
      (item) =>
        (item.sourceUrl === key || sourceMemberKey(item) === key) &&
        (savedId === undefined || showsSameAd(item, savedId, key)),
    );
    if (!source && savedId !== undefined) return undefined;
    const recordId = source ? sourceMemberKey(source) : undefined;
    return recordId ? this.clusterOfRecordId(cluster, recordId, clusterOfSavedRecord) : cluster;
  }

  /**
   * True когда `clusterId` был известной вакансией — нашлась запись
   * (возможно, снятая) или прямое совпадение кластера, — но живого активного
   * кластера для неё сейчас нет: снята или заменилась при пересборке. Клик
   * должен получить 410 с понятной причиной, а не молчаливый 404 (B247 S5).
   */
  /** B909: запись в пуле есть, а живой больше нет. */
  public isRecordRemoved(id: string): boolean {
    return this.recordGone(id);
  }

  public isKnownVacancyGone(clusterId: string): boolean {
    if (this.getActiveCluster(clusterId)) return false;
    const inHeap = this.clusters.find((cluster) => cluster.id === clusterId);
    const direct = inHeap ?? this.getPublicCatalogCluster(clusterId);
    if (direct) return true;
    return this.memberRecordExists(clusterId);
  }

  /** C5: когда сняли запись, давшую строке `cluster-<id>` её номер. */
  public goneSince(clusterId: string): string | undefined {
    return this.pool.expiredAtOf?.(clusterId.replace(/^cluster-/u, ''));
  }

  private memberRecordExists(clusterId: string): boolean {
    const prefix = 'cluster-';
    if (!clusterId.startsWith(prefix)) return false;
    const memberId = clusterId.slice(prefix.length);
    if (!memberId) return false;
    const member = this.pool.getVacancyIncludingExpired
      ? this.pool.getVacancyIncludingExpired(memberId)
      : this.pool.getVacancy(memberId);
    return member !== undefined;
  }

  /**
   * Строка подбора получает id `cluster-<первая запись>` кластера, собранного
   * **на запросе** (`vacancyDeduplicator.ts` вокруг строки 204), а сохранённый
   * кластер может быть склеен вокруг другого основателя — прямое совпадение id
   * находит только первого члена (B247 S5). Промах по id → id записи из
   * `cluster-<id>` → её `externalId`/`sourceUrl` → ключ `member` в
   * `vacancy_cluster_keys` (точечный индексный запрос, не полный пул).
   */
  private resolveClusterForId(clusterId: string): VacancyCluster | undefined {
    const inHeap = this.clusters.find((cluster) => cluster.id === clusterId);
    const direct = inHeap ?? this.getPublicCatalogCluster(clusterId);
    if (direct) return direct;
    return this.resolveClusterByMember(clusterId);
  }

  private resolveClusterByMember(clusterId: string): VacancyCluster | undefined {
    const prefix = 'cluster-';
    if (!clusterId.startsWith(prefix)) return undefined;
    const memberId = clusterId.slice(prefix.length);
    if (!memberId) return undefined;
    const member = this.pool.getVacancyIncludingExpired
      ? this.pool.getVacancyIncludingExpired(memberId)
      : this.pool.getVacancy(memberId);
    if (!member) return undefined;
    if (typeof this.pool.clusterIdForMemberKey !== 'function') return undefined;
    for (const key of memberKeysOf(member)) {
      const savedClusterId = this.pool.clusterIdForMemberKey(key);
      if (!savedClusterId) continue;
      const saved = this.getPublicCatalogCluster(savedClusterId);
      if (saved) return saved;
    }
    return undefined;
  }

  /** One event-loop-sized materialization tick for B229. */
  /**
   * Один шаг заполнения `vacancy_cluster_keys` по кластерам, записанным до
   * B230; ноль — заполнять нечего. Хранилище без ключей — сразу готово.
   */
  public runClusterKeysBackfillStep(chunk?: number): number {
    return this.pool.backfillClusterKeysStep?.(chunk) ?? 0;
  }

  public get clusterKeysReady(): boolean {
    return this.pool.clusterKeysReady?.() ?? true;
  }

  public runCatalogMaintenanceStep(
    chunk?: number,
  ): { processed: number; pending: number } | undefined {
    if (typeof this.pool.backfillCatalogEntriesStep !== 'function') return undefined;
    const processed = this.pool.backfillCatalogEntriesStep(chunk);
    return {
      processed,
      pending: processed === 0 ? 0 : (this.pool.pendingCatalogEntries?.() ?? 0),
    };
  }

  /**
   * Один шаг обогащения вакансий пула управленческими навыками (B307).
   */
  public runDescriptionSkillsStep(chunk?: number): {
    inspected: number;
    updated: number;
    passFinished: boolean;
  } {
    return (
      this.pool.backfillDescriptionSkillsStep?.(chunk) ?? {
        inspected: 0,
        updated: 0,
        passFinished: true,
      }
    );
  }

  /** Один шаг очистки кластеров и карточек каталога без записей пула (B535). */
  public runOrphanClusterStep(chunk?: number): {
    inspected: number;
    removed: number;
    passFinished: boolean;
  } {
    return (
      this.pool.removeOrphanClustersStep?.(chunk) ?? {
        inspected: 0,
        removed: 0,
        passFinished: true,
      }
    );
  }

  /**
   * Один такт фонового дочитывания текста hh для каталога (B535): тем же
   * загрузчиком, что карточка кабинета, без обхода в HTTP-процессе.
   */
  public runHhCatalogTextStep(): Promise<HhCatalogTextReport> {
    const pool = this.pool;
    this.hhCatalogText ??= new HhCatalogTextBackfill({
      perTick: () => this.rate()?.portionFor(HH_TEXT_TICK_MS) ?? HH_TEXT_PER_TICK,
      concurrency: () => this.rate()?.maxInFlight() ?? HH_TEXT_CONCURRENCY,
      // B901: занятый цикл пропускает через раз: при пропуске шести тактов подряд очередь пустеет.
      refillAllowed: createLoopGate({ maxDeferrals: 1 }),
      engine: {
        hhTextReady: () => {
          const source = this.sources.get(HH_SEARCH_SOURCE_ID);
          return (
            Boolean(this.descriptionLoader) &&
            typeof pool.loadHhTextCandidates === 'function' &&
            Boolean(source?.enabled) &&
            this.rights.get(HH_SEARCH_SOURCE_ID) === 'live'
          );
        },
        // 04.11: rows of candidates' roles have their own position, first on every tick.
        loadRoleCandidates: (limit) => {
          const position = pool.loadHhRoleTextPosition?.();
          return (
            pool.loadHhRoleTextCandidates?.(position, limit) ?? {
              ids: [],
              position: position ?? '',
            }
          );
        },
        saveRolePosition: (position) => pool.saveHhRoleTextPosition?.(position),
        loadHhTextCandidates: (cursor, limit) => pool.loadHhTextCandidates!(cursor, limit),
        loadSavedCursor: () => pool.loadHhTextCursor?.(),
        saveCursor: (cursor) => pool.saveHhTextCursor?.(cursor),
        peekPriority: (limit) => pool.peekHhTextPriority?.(limit) ?? [],
        dropPriority: (ids) => pool.dropHhTextPriority?.(ids),
        loadVacancyDescription: (id) => this.loadVacancyDescription(id),
      },
    });
    // 03.11: тик текста идёт каждые 3 с; побочные шаги сведения не чаще раза в 12 с, как раньше.
    const nowMs = Date.now();
    const sideStepDue = nowMs - this.lastHhSideStepAt >= 12_000;
    if (sideStepDue) this.lastHhSideStepAt = nowMs;
    // B641: побочные шаги и чтение текста — в разных оборотах цикла событий.
    const backfill = this.hhCatalogText;
    return yieldTurn()
      .then(() => (sideStepDue ? this.runHhSideSteps() : undefined))
      .then(() => yieldTurn())
      .then(() => backfill.step())
      .then((report) => {
        const rateWindow = this.rate()?.takeClosedWindow();
        return rateWindow ? { ...report, rateWindow } : report;
      });
  }

  /** Сведение дочитанных текстов и снятие кластеров снятых строк — каждое в своём обороте. */
  private async runHhSideSteps(): Promise<void> {
    this.runClusterTextStep();
    await yieldTurn();
    this.pool.archiveExpiredHhClusters?.(EXPIRED_CLUSTER_BATCH);
  }

  private rate(): HhTextRateController | undefined {
    return this.descriptionLoader?.rateControl?.();
  }

  /**
   * Сводит записи, у которых дочитан полный текст, с двойниками по тексту
   * (01.11): одна партия соседей по ключам, без чтения всех кластеров. Только
   * в режиме `keyed` — это процесс обслуживания.
   */
  public runClusterTextStep(limit = 200): number {
    if (this.reclusterMode.mode !== 'keyed' || !this.pool.nextClusterTextBatch) return 0;
    const batch = this.pool.nextClusterTextBatch(limit);
    if (batch.length === 0) return 0;
    clusterBatchByKeys(this.keyedStore(), batch.map(clusterProjectionOf), { textArrived: true });
    return batch.length;
  }

  /**
   * Один такт дочитывания текста вакансий Workday (B535): только включённые
   * площадки с подтверждённым правом. Зовёт только воркер обслуживания.
   */
  public runWorkdayDescriptionStep(stopped?: () => boolean): Promise<WorkdayDescriptionReport> {
    const pool = this.pool;
    if (typeof pool.loadVacanciesWithoutFullText !== 'function') {
      return Promise.resolve({ requested: 0, loaded: 0, gone: 0, failed: 0, throttled: 0 });
    }
    this.workdayDescriptions ??= this.createTextBackfill(pool);
    this.confirmAbsentCards(pool);
    this.restoreRemovedCards(pool);
    this.sweepOldLists(pool);
    this.restoreListPages(pool);
    return this.workdayDescriptions.step(stopped);
  }

  /** B911: проверка пропавших из списка идёт своим ходом и такт текстов не держит. */
  private confirmAbsentCards(pool: VacancyPoolStore): void {
    const database = pool.transactionDatabase?.();
    if (!database) return;
    this.absentConfirm ??= new AbsentConfirm({
      database,
      expire: async (links, atIso) => {
        pool.markExpired(
          links.map((link) => link.id),
          atIso,
        );
        // Запись и отцепление — разными ходами: вместе они держат поток дольше 50 мс.
        await new Promise((resolve) => setImmediate(resolve));
        this.detachExpired(links);
      },
      fetchDetail: this.workdayDetailFetch ?? fetchWorkdayDetail,
      perTurn: absentConfirmPerTurn(process.env.OPENQAREER_ABSENT_CONFIRM_PER_TURN),
    });
    const confirm = this.absentConfirm;
    void confirm
      .step()
      .then((report) => {
        const unparsed = confirm.unparsed();
        // Неразобранные называются, как только их число меняется, и с каждым ходом проверки.
        if (report.asked === 0 && unparsed.count === this.unparsedLogged) return;
        this.unparsedLogged = unparsed.count;
        console.info(JSON.stringify({ msg: 'absent-confirm', ...report, unparsed }));
      })
      .catch((error: unknown) => {
        console.warn(JSON.stringify({ msg: 'absent-confirm-failed', error: String(error) }));
      });
  }

  /** B974: `OPENQAREER_LIST_PAGE=undo` возвращает закрытое правилом страниц-списков, порциями. */
  private restoreListPages(pool: VacancyPoolStore): void {
    const database = pool.transactionDatabase?.();
    if (!database || listPageMode(process.env.OPENQAREER_LIST_PAGE) !== 'undo') return;
    this.reinstateVacancies(takeRetiredListPages(database, LIST_PAGE_UNDO_BATCH));
  }

  /** B911: возврат удалённых по списку; выключен, пока `OPENQAREER_RESTORE_LIMIT` пуст или 0. */
  private restoreRemovedCards(pool: VacancyPoolStore): void {
    const database = pool.transactionDatabase?.();
    const askLimit = restoreAskLimit(process.env.OPENQAREER_RESTORE_LIMIT);
    const databaseFile = database?.location();
    if (!database || !databaseFile || askLimit === 0 || this.reclusterMode.mode !== 'keyed') return;
    this.restoredCards ??= new RestoreRemoved({
      database,
      items: () => oracleRestoreItems(this.restoreList),
      askLimit,
      paused: () => {
        const limit = walLimitMb(process.env.OPENQAREER_WAL_LIMIT_MB);
        return limit > 0 && (readDiskCapacity(databaseFile)?.walSizeMb ?? 0) > limit;
      },
      probe: oracleRestoreProbe(database, this.workdayDetailFetch ?? fetchWorkdayDetail),
      target: {
        taken: (item) => this.restoreTaken(pool, item),
        write: (sourceId, restored) => this.writeRestored(sourceId, restored),
      },
    });
    void this.restoredCards
      .step()
      .then((report) => {
        if (!report) return;
        const totals = this.restoredCards!.totals();
        console.info(JSON.stringify({ msg: 'restore-removed', ...report, totals }));
      })
      .catch((error: unknown) => {
        console.warn(JSON.stringify({ msg: 'restore-removed-failed', error: String(error) }));
      });
  }

  /** B911: обход старых списков Oracle; выключен, пока `OPENQAREER_OLD_LIST_CHECK` пуст или off. */
  private sweepOldLists(pool: VacancyPoolStore): void {
    const database = pool.transactionDatabase?.();
    const mode = () => sweepMode(process.env.OPENQAREER_OLD_LIST_CHECK);
    const databaseFile = database?.location();
    if (!database || !databaseFile || mode() === 'off') return;
    this.oracleSweep ??= new OracleSweep({
      database,
      mode,
      limit: () => sweepLimit(process.env.OPENQAREER_OLD_LIST_LIMIT),
      undoScope: () => sweepUndoScope(process.env.OPENQAREER_OLD_LIST_CHECK),
      sections: (node) => oracleSections(this.sources.values(), node),
      company: (id) => pool.getVacancyIncludingExpired?.(id)?.company,
      expiredAt: (id) => pool.expiredAtOf?.(id),
      share: () => sweepShare(process.env.OPENQAREER_OLD_LIST_SHARE),
      lists: () => sweepLists(this.sources.values()),
      expire: (ids, atIso) => void pool.markExpired(ids, atIso),
      detach: (links) => this.detachExpired(links),
      reinstate: (ids) => this.reinstateVacancies(ids),
      walMb: () => readDiskCapacity(databaseFile)?.walSizeMb ?? 0,
      busy: walPressureHigh,
      fetchDetail: this.workdayDetailFetch ?? fetchWorkdayDetail,
    });
    void this.oracleSweep
      .step()
      .then((report) => {
        if (!report) return;
        const done =
          report.closed +
          report.open +
          report.unclear +
          report.removed +
          report.detached +
          report.restored;
        // Стоянка называется раз, а не каждым тактом.
        if (done === 0 && report.stopped === this.sweepStopped) return;
        this.sweepStopped = report.stopped;
        console.info(JSON.stringify({ msg: 'oracle-sweep', ...report }));
      })
      .catch((error: unknown) => {
        console.warn(JSON.stringify({ msg: 'oracle-sweep-failed', error: String(error) }));
      });
  }

  /** Есть в пуле под этим id или тот же номер у другой доски той же площадки. */
  private restoreTaken(pool: VacancyPoolStore, item: RestoreItem): boolean {
    const number = item.id.slice(item.sourceId.length + 1);
    // Адрес из списка возврата собран нами: `https://площадка/…`, разбирать его заново незачем.
    const host = item.url.split('/')[2]!;
    this.oracleBoards ??= oracleBoardsByHost(this.sources.values());
    const twins = (this.oracleBoards.get(host) ?? []).map((id) => `${id}:${number}`);
    const known = pool.countListed?.([item.id, ...twins]);
    // Открытая, закрытая и уже вычищенная закрытая — все означают, что заводить нечего.
    return known !== undefined && known.open + known.buried + known.returned > 0;
  }

  /** Обычный приём частичного улова: объединение с остальными площадками, ничего не снимая. */
  private async writeRestored(
    sourceId: string,
    restored: readonly (RestoreItem & RestoredFields)[],
  ): Promise<boolean> {
    const source = this.sources.get(sourceId);
    if (!source?.enabled) return false;
    // Восемь суток назад: возвращённая не попадает ни в «новое», ни в недельную подборку.
    const observedAt = new Date(Date.now() - RESTORED_AGE_MS).toISOString();
    const vacancies = restored.map((item) =>
      buildJsonVacancy({
        sourceId,
        context: { observedAt, sourceName: source.name },
        externalId: item.id.slice(sourceId.length + 1),
        title: item.title,
        company: source.name,
        location: item.location,
        isRemote: item.remote,
        description: item.description,
        fullDescription: item.description,
        skills: [],
        url: item.url,
        publishedAt: item.publishedAt,
      }),
    );
    await this.acceptReadingKeyed(source, vacancies, true);
    return true;
  }

  private liveSourceIds(): string[] {
    return [...this.sources.values()]
      .filter((source) => source.enabled && this.rights.get(source.id) === 'live')
      .map((source) => source.id);
  }

  /** Первыми идут карточки, которые открыл человек, за ними очередь площадки. */
  private textCardReader(
    pool: VacancyPoolStore,
  ): WorkdayDescriptionPool['loadVacanciesWithoutFullText'] {
    const load: WithoutTextReader['load'] = (sourceId, limit, excludeIds) =>
      pool.loadVacanciesWithoutFullText!(sourceId, limit, excludeIds);
    const queue = pool.reloadVacanciesWithoutFullText
      ? new WithoutTextQueue({
          load,
          reload: (sourceId, ids) => pool.reloadVacanciesWithoutFullText!(sourceId, ids),
        })
      : undefined;
    return async (sourceId, limit, excludeIds) => {
      const ids = pool.peekDetailTextPriority?.(sourceId, limit, excludeIds) ?? [];
      const head = ids.length ? (pool.reloadVacanciesWithoutFullText?.(sourceId, ids) ?? []) : [];
      if (head.length >= limit) return head;
      const exclude = [...excludeIds, ...head.map((vacancy) => vacancy.id)];
      const rest = limit - head.length;
      return [
        ...head,
        ...(await (queue ? queue.take(sourceId, rest, exclude) : load(sourceId, rest, exclude))),
      ];
    };
  }

  private createTextBackfill(pool: VacancyPoolStore): WorkdayDescriptionBackfill {
    return new WorkdayDescriptionBackfill({
      pool: {
        loadVacanciesWithoutFullText: this.textCardReader(pool),
        mergeSourceSlice: (sourceId, vacancies) => pool.mergeSourceSlice(sourceId, vacancies),
        markExpired: (ids, atIso) => retireConfirmed(pool, ids, atIso),
        sourcesWithPriority: (sinceMs) => pool.sourcesWithDetailTextPriority?.(sinceMs) ?? [],
        prioritySettled: pool.settleDetailTextPriority?.bind(pool),
        textArrived: (id) => pool.textArrived?.(id),
        textAbsent: pool.markTextAbsent?.bind(pool),
        listPage: pool.noteListPage?.bind(pool),
        ...(this.textFetchThread && pool.sourcesNeedingText
          ? {
              sourcesNeedingText: () => pool.sourcesNeedingText!(),
              hasTextNeed: (sourceId: string) => pool.hasTextNeed?.(sourceId) ?? false,
            }
          : {}),
        textFillGateState: () =>
          pool.textFillGateState?.() ?? { open: true, wal: true, room: true, walMb: 0 },
      },
      sourceIds: () => this.liveSourceIds(),
      boardUrl: (sourceId) => this.sources.get(sourceId)?.targetUrl,
      ...(pool.hostChallengePauses ? { hostPauses: pool.hostChallengePauses() } : {}),
      // Такт воркера — 10 с; источник без своего темпа спрашивается раз в 20 с.
      defaultIntervalMs: 20_000,
      hasRoom: () => pool.hasRoomForTextBackfill?.() ?? true,
      ...textFetchOptions(this.textFetchThread),
      // B891: массовый проход ats-oracle включает владелец (`OPENQAREER_TEXT_FILL=on`); темп — число досок за такт.
      massFill: () => process.env.OPENQAREER_TEXT_FILL === 'on',
      evidence: this.pageEvidence,
      ...textFillPerTick(process.env.OPENQAREER_TEXT_FILL_PER_TICK),
      // B891: списочные запросы Oracle включаются отдельно: сначала малая пачка, потом до 50.
      ...textBulkSize(process.env.OPENQAREER_TEXT_BULK),
      ...textConfirmPerTurn(process.env.OPENQAREER_TEXT_CONFIRM_PER_TURN),
      ...(this.workdayDetailFetch ? { fetchDetail: this.workdayDetailFetch } : {}),
    });
  }

  /**
   * Собирает кластеры, если пул менялся с прошлой сборки — только в режиме
   * `sync`. В фоновом режиме чтение отдаёт то, что есть: одно «медленное
   * чтение» на проде — это минуты без ответа для всех (B221).
   */
  private ensureClusters(options: { hydrateDisk?: boolean } = {}): void {
    // B641 10.11: без этой проверки здоровье каждого источника считало все кластеры
    // (20 мс тёплым) — 52 с синхронно на волну из ~2 500 источников. Вне режима `sync`
    // итог тот же: ветка ниже ничего не делает.
    if (
      options.hydrateDisk === false &&
      this.clusters.length === 0 &&
      this.reclusterMode.mode !== 'sync' &&
      typeof this.pool.loadClustersPage === 'function'
    ) {
      return;
    }
    if (this.clusters.length === 0 && this.poolHasClusters()) {
      if (options.hydrateDisk === false && typeof this.pool.loadClustersPage === 'function') {
        return;
      }
      this.clusters = typeof this.pool.loadClusters === 'function' ? this.pool.loadClusters() : [];
      this.clusterBuilder = new IncrementalClusterBuilder(this.clusters);
      this.poolChangedSinceRecluster = false;
      return;
    }
    if (this.reclusterMode.mode !== 'sync') return;
    if (this.poolChangedSinceRecluster) this.recluster();
  }

  /**
   * Одна запись целиком: список отдаётся кратким видом внутри байтового бюджета
   * маршрута (INC-032), а полный текст поста читает карточка.
   */
  /** Сколько свежих записей в пуле — счёт по хранилищу, не по куче (B220, B221). */
  public get poolSize(): number {
    return this.pool.countVacancies(freshnessWindow());
  }

  /** B649-4: счёт пула в своём потоке; у хранилища без потока — как poolSize. */
  public poolSizeInWorker(): Promise<number> {
    const window = freshnessWindow();
    return this.pool.countVacanciesInWorker
      ? this.pool.countVacanciesInWorker(window)
      : Promise.resolve(this.pool.countVacancies(window));
  }

  public getVacancy(id: string): UnifiedVacancy | undefined {
    return this.pool.getVacancy(id);
  }

  /**
   * B891: из какой записи читать текст: из самой вакансии, а когда основную вакансию склейки сняли —
   * из заменившей её.
   */
  public textRecordIdFor(recordId: string): string {
    if (this.pool.getVacancy(recordId)) return recordId;
    const clusterId = `cluster-${recordId}`;
    const cluster =
      this.clusters.find((item) => item.id === clusterId) ??
      this.getPublicCatalogCluster(clusterId);
    return cluster?.textRecordId ?? recordId;
  }

  /**
   * Дочитывает одну hh-карточку по явному действию кандидата и кладёт текст в
   * ту же запись пула. Никакого фонового обхода: один id — один запрос.
   */
  public loadVacancyDescription(requested: string): Promise<VacancyDescriptionLoadResult> {
    const id = this.textRecordIdFor(requested);
    const existing = this.pool.getVacancy(id);
    if (!existing || existing.provenance.sourceId !== 'src-hh-search' || !this.descriptionLoader) {
      return Promise.resolve({
        ...(existing ? { vacancy: existing } : {}),
        unavailable: false,
        status: 'skipped',
      });
    }
    const source = this.sources.get(existing.provenance.sourceId);
    if (!source?.enabled || this.rights.get(source.id) !== 'live') {
      return Promise.resolve({ vacancy: existing, unavailable: false, status: 'skipped' });
    }
    if (
      this.persistedDescriptionIds.has(id) ||
      // 01.11: дочитанный текст без навыков — тоже готов; иначе он запрашивался каждый раз.
      // B794, B872: обрывок («Обязанности:») читается ещё раз, один раз на вакансию.
      !hhTextNeedsRead(existing)
    ) {
      return Promise.resolve({ vacancy: existing, unavailable: false, status: 'cached' });
    }
    if (existing.descriptionHidden) {
      return Promise.resolve({
        vacancy: existing,
        unavailable: true,
        status: 'skipped',
        restricted: true,
      });
    }
    const pending = this.descriptionLoads.get(id);
    if (pending) return pending;
    const load = this.loadAndStoreVacancyDescription(existing);
    this.descriptionLoads.set(id, load);
    // B756 22.11: голый `finally` давал второе обещание без обработчика, и любая
    // ошибка загрузки роняла процесс обслуживания (exit 1); ошибку видит вызывающий.
    load.finally(() => this.descriptionLoads.delete(id)).catch(() => undefined);
    return load;
  }

  /** B891: из карточек каталога (id кластеров) те, у которых нет текста; без хранилища с признаком — никакие. */
  public catalogClustersWithoutText(clusterIds: readonly string[]): ReadonlySet<string> {
    return this.pool.catalogClustersWithoutText?.(clusterIds) ?? new Set<string>();
  }

  /**
   * 01.11: строки подборки в голову очереди текста hh воркера обслуживания; сеть здесь
   * не трогается. Ошибку записи видит вызывающий.
   */
  public requestHhTextPriority(ids: readonly string[], baseRank = 0): void {
    this.pool.requestHhTextPriority?.(ids, baseRank);
    // B791: площадки без текста в списке (LinkedIn, Workday…) — своя очередь, тот же вызов.
    const detail = ids.filter(hasDetailText);
    if (detail.length > 0) this.pool.requestDetailTextPriority?.(detail, baseRank);
  }

  /** B797: верх подборки — в очередь сверки живости; сеть здесь не трогается. */
  public requestSelectionLiveness(request: readonly string[] | SelectionPlaces): void {
    this.pool.requestSelectionLiveness?.(request);
  }

  /** B797: записи верха подборок, которые сверка застала снятыми. */
  public closedSelection(): ReadonlySet<string> {
    return this.pool.closedSelection?.() ?? new Set();
  }

  /** B702: снятые для сборки списка — без синхронного чтения на веб-потоке. */
  public closedSelectionAsync(): Promise<ReadonlySet<string>> {
    if (this.pool.closedSelectionAsync) return this.pool.closedSelectionAsync();
    return Promise.resolve(this.closedSelection());
  }

  /**
   * B797: снята ли открытая карточка. Запись hh, которую сутки не сверяли, читается с площадки;
   * B941: так же проверяется страница любой записи, не виденной больше 30 дней. Нет ответа —
   * карточка открывается как обычно.
   * Склейка закрыта, только когда сняты все её записи. Список снимает запись индексом; кластер
   * сведёт воркер, как у `retireArchivedVacancy`.
   */
  public async openedVacancyGone(cluster: VacancyCluster, dayOld = false): Promise<boolean> {
    const id = cluster.id.replace(/^cluster-/u, '');
    if (dayOld) await this.checkCopies(id, cluster);
    else {
      const vacancy = this.pool.getVacancy(id);
      if (vacancy && this.pool.selectionRecentlyChecked?.(id) === false) {
        await this.checkBeforeShow(vacancy);
      }
    }
    const sources = cluster.sources;
    if (sources.length === 0) return this.recordGone(id);
    return sources.every((source) => {
      const key = sourceMemberKey(source);
      const known = key !== undefined && this.memberRecordExists(`cluster-${key}`);
      if (known) return this.recordGone(key);
      // Источник hh без внешнего id и единственный источник — запись самой карточки.
      return (isHhSource(source) || sources.length === 1) && this.recordGone(id);
    });
  }

  /**
   * B797: кластера у снятой записи нет — такт убрал её ключ из склейки с другой площадкой. Строка
   * закрыта, если по правилам склейки у неё не осталось живой записи на другой площадке.
   */
  public detachedRowGone(rowId: string): boolean {
    const id = rowId.replace(/^cluster-/u, '');
    const record = this.pool.getVacancyIncludingExpired?.(id);
    const load = this.pool.loadClusterRepresentatives?.bind(this.pool);
    if (!record || !load) return true;
    const prepared = prepareVacancy(record);
    return !load([vacancyClusterLookup(record)]).some((candidate) => {
      if (!isDuplicatePrepared(prepared, candidate.prepared)) return false;
      const cluster = this.getPublicCatalogCluster(candidate.clusterId);
      return cluster?.status === 'active' && this.hasOtherLiveSource(cluster, id);
    });
  }

  private hasOtherLiveSource(cluster: VacancyCluster, ownId: string): boolean {
    return cluster.sources.some((source) => {
      const key = sourceMemberKey(source);
      return key !== undefined && key !== ownId && this.pool.getVacancy(key)?.status === 'active';
    });
  }

  /** Запись в пуле была, а живой её больше нет. */
  private recordGone(id: string): boolean {
    return this.pool.getVacancy(id) === undefined && this.memberRecordExists(`cluster-${id}`);
  }

  /**
   * B909: записи склейки по очереди, главная первой, до первой открытой. Снятая главная не закрывает
   * вакансию, пока открыта копия.
   */
  private async checkCopies(mainId: string, cluster: VacancyCluster): Promise<void> {
    const keys = cluster.sources.flatMap((source) => sourceMemberKey(source) ?? []);
    for (const id of [...new Set([mainId, ...keys])].slice(0, CHECKED_COPIES)) {
      const vacancy = this.pool.getVacancy(id);
      if (vacancy && (await this.existenceOf(vacancy)) === 'open') return;
    }
  }

  /** B909: одновременные запросы одной записи ждут одну проверку. */
  private existenceOf(vacancy: UnifiedVacancy): Promise<Existence> {
    const known = this.existenceRunning.get(vacancy.id);
    if (known) return known;
    const answer = this.askExistence(vacancy).finally(() =>
      this.existenceRunning.delete(vacancy.id),
    );
    this.existenceRunning.set(vacancy.id, answer);
    return answer;
  }

  /**
   * Проверка до отклика: страница раньше списка, чтобы не откликнуться на снятую вчера. Площадку
   * без ответа за последний срок не переспрашивает.
   */
  private async askExistence(vacancy: UnifiedVacancy): Promise<Existence> {
    if (this.seenWithinDay(vacancy)) return 'open';
    if (this.pool.selectionRecentlyTried?.(vacancy.id)) return 'unanswered';
    const answer = await askByLevels(vacancy, [
      (record) => this.pageAnswer(record),
      (record) =>
        listedInLastReading(record, this.observations.get(record.provenance.sourceId), Date.now()),
    ]);
    this.settleExistence(vacancy, answer);
    return answer;
  }

  private seenWithinDay(vacancy: UnifiedVacancy): boolean {
    if (this.pool.selectionRecentlyChecked?.(vacancy.id) === true) return true;
    const seen = parseMs(vacancy.provenance.observedAt);
    return seen !== undefined && seen >= Date.now() - LIVENESS_RECHECK_MS;
  }

  private async pageAnswer(vacancy: UnifiedVacancy): Promise<LevelAnswer> {
    const isHh = vacancy.id.startsWith(HH_ID_PREFIX);
    if (isHh && !this.descriptionLoader?.recheck) return undefined;
    const verdict = isHh
      ? await this.checkHhLiveness(vacancy)
      : await this.checkLiveness(vacancy.id);
    return verdict === 'open' || verdict === 'gone' ? verdict : undefined;
  }

  private settleExistence(vacancy: UnifiedVacancy, answer: Existence): void {
    if (answer === 'unanswered') {
      const sourceId = vacancy.provenance.sourceId;
      console.info(
        JSON.stringify({
          event: 'vacancy_existence_unanswered',
          platform: sourceKind(sourceId).kind,
          sourceId,
          id: vacancy.id,
        }),
      );
      this.pool.markSelectionLivenessTried?.(vacancy.id, Date.now(), LIVENESS_REFUSED_RETRY_MS);
      return;
    }
    if (answer === 'gone') retireConfirmed(this.pool, [vacancy.id], new Date().toISOString());
    this.pool.markSelectionLivenessChecked?.(vacancy.id);
  }

  private async checkBeforeShow(vacancy: UnifiedVacancy): Promise<void> {
    if (vacancy.id.startsWith(HH_ID_PREFIX)) {
      if (this.descriptionLoader?.recheck) await this.settleOpenedCheck(vacancy);
      return;
    }
    const seen = parseMs(vacancy.provenance.observedAt);
    if (seen !== undefined && seen < Date.now() - LONG_UNSEEN_MS) {
      await this.settleOpenedCheck(vacancy);
    }
  }

  private async settleOpenedCheck(vacancy: UnifiedVacancy): Promise<void> {
    const verdict = vacancy.id.startsWith(HH_ID_PREFIX)
      ? await this.checkHhLiveness(vacancy)
      : await this.checkLiveness(vacancy.id);
    // Нет ответа о вакансии — карточка не сверена: следующее открытие спросит снова.
    if (verdict !== 'open' && verdict !== 'gone') return;
    if (verdict === 'gone') retireConfirmed(this.pool, [vacancy.id], new Date().toISOString());
    this.pool.markSelectionLivenessChecked?.(vacancy.id);
  }

  /** B797: один такт сверки живости верха подборок. Зовёт только воркер обслуживания. */
  public runSelectionLivenessStep(stopped: () => boolean): Promise<SelectionLivenessReport> {
    const pool = this.pool;
    return runSelectionLiveness({
      due: (limit) => pool.dueSelectionLiveness?.(limit) ?? [],
      check: (id) => this.checkLiveness(id),
      retire: (id) => this.retireGone(id),
      markChecked: (id) => pool.markSelectionLivenessChecked?.(id),
      markTried: (id) => pool.markSelectionLivenessTried?.(id),
      markRefused: (id) =>
        pool.markSelectionLivenessTried?.(id, Date.now(), LIVENESS_REFUSED_RETRY_MS),
      stopped,
    });
  }

  private async checkLiveness(id: string): Promise<LivenessVerdict> {
    const vacancy = this.pool.getVacancy(id);
    if (!vacancy) return 'unknown';
    const sourceId = vacancy.provenance.sourceId;
    const source = this.sources.get(sourceId);
    const { kind } = sourceKind(sourceId);
    if (!source?.enabled || adpRemovalsHeld(sourceId)) return 'unknown';
    // hh отвечает явным признаком архива, а не страницей: сбой чтения ему не помеха.
    if (kind === 'hh') return this.checkHhLiveness(vacancy);
    if (kind === 'linkedin') {
      const verdict = (await this.linkedinProbe?.(vacancy.url)) ?? 'unknown';
      return this.weighPageVerdict(sourceId, id, verdict);
    }
    if (!this.linkProbe || !isPublicHttpUrl(vacancy.url)) return 'unknown';
    // B911: у сайтов компаний переход на список не означает «закрыта».
    const probe = closesByPageOnly(sourceId) ? strictClosureProbe(this.linkProbe) : this.linkProbe;
    const outcome = await probe(vacancy.url);
    const judgement = judgeLinkOutcome(outcome, vacancy.url);
    const verdict = this.weighPageVerdict(sourceId, id, judgement.verdict);
    if (verdict === 'gone') {
      logGoneEvidence('opened_check', {
        id,
        url: vacancy.url,
        status: outcome.status,
        ...judgement,
      });
    }
    return verdict;
  }

  /** Открытая страница запоминается; «снята» без свежего подтверждения — «неизвестно» (B878). */
  private weighPageVerdict(
    sourceId: string,
    id: string,
    verdict: LivenessVerdict,
  ): LivenessVerdict {
    if (verdict === 'open') this.pageEvidence.opened(sourceId, id, Date.now());
    if (verdict !== 'gone') return verdict;
    return this.pageEvidence.mayRetire(sourceId, id, Date.now()) ? 'gone' : 'unknown';
  }

  private readonly pageEvidence: PageEvidence = {
    opened: (sourceId, vacancyId, nowMs) => this.notePageOpened(sourceId, vacancyId, nowMs),
    // Выборка, сверка подборок и дочитывание сайт компании не снимают: это делает обход.
    mayRetire: (sourceId, vacancyId, nowMs) => {
      if (isCompanySite(sourceId)) {
        this.queueForSiteWalk(sourceId, vacancyId, nowMs);
        return false;
      }
      // Карьерный сайт так же: его снимают два «нет» проверки давно не виденных.
      if (isCareerSite(sourceId)) return false;
      return confirmsAlive(this.observations.get(sourceId), vacancyId, nowMs);
    },
  };

  /** Проверка давно не виденных: второе «нет» она ждёт сама (`unseenLinkCheck.ts`). */
  private readonly unseenEvidence: PageEvidence = {
    opened: this.pageEvidence.opened,
    mayRetire: (sourceId, vacancyId, nowMs) =>
      confirmsAlive(this.observations.get(sourceId), vacancyId, nowMs),
  };

  private queueForSiteWalk(sourceId: string, vacancyId: string, nowMs: number): void {
    const pool = this.pool as { transactionDatabase?: () => DatabaseSync };
    if (!pool.transactionDatabase) return;
    try {
      queueSitePageCheck(pool.transactionDatabase(), vacancyId, nowMs);
    } catch (error: unknown) {
      // База занята: карточка остаётся открытой, и следующее «нет» поставит её снова.
      const reason = error instanceof Error ? error.message : String(error);
      console.warn(JSON.stringify({ event: 'site_page_queue_failed', sourceId, reason }));
    }
  }

  private readonly openPageSavedAt = new Map<string, number>();

  private sourceEvidence(sourceId: string, nowMs: number) {
    return {
      opened: (ids: readonly string[]) =>
        ids.forEach((id) => this.pageEvidence.opened(sourceId, id, nowMs)),
      mayRetire: (id: string) => this.pageEvidence.mayRetire(sourceId, id, nowMs),
    };
  }

  /** Время открытой страницы лежит с наблюдениями источника: выкатка его не сбрасывает. */
  private notePageOpened(sourceId: string, vacancyId: string, nowMs: number): void {
    const source = this.sources.get(sourceId);
    if (!source) return;
    const openPage = { at: new Date(nowMs).toISOString(), vacancyId };
    const observed = this.observations.get(sourceId) ?? emptySourceObservations();
    this.observations.set(sourceId, { ...observed, openPage });
    const savedAt = this.openPageSavedAt.get(sourceId);
    if (savedAt !== undefined && nowMs - savedAt < OPEN_PAGE_SAVE_EVERY_MS) return;
    try {
      this.persistSourceState(source);
      this.openPageSavedAt.set(sourceId, nowMs);
    } catch (error: unknown) {
      // База занята: время останется в памяти и запишется со следующей открытой страницей.
      const reason = error instanceof Error ? error.message : 'unknown';
      console.warn(JSON.stringify({ event: 'open_page_save_failed', sourceId, reason }));
    }
  }

  private async checkHhLiveness(vacancy: UnifiedVacancy): Promise<LivenessVerdict> {
    const loader = this.descriptionLoader;
    if (!loader?.recheck || this.rights.get(vacancy.provenance.sourceId) !== 'live') {
      return 'unknown';
    }
    const details = await loader.recheck(vacancy.url);
    if (!details || typeof details === 'string') return details ? 'open' : 'unknown';
    if (details.blocked) return details.blocked === 'refused' ? 'refused' : 'blocked';
    if (details.restricted) return 'unknown';
    return details.archived ? 'gone' : 'open';
  }

  /**
   * B817: вакансии выключенной ссылки или скрытой компании уходят из списков и
   * кластеров — тем же путём, что снятые ссылки. Отклики кандидатов не затронуты.
   */
  public retireVacancies(refs: readonly { id: string; url: string }[]): number {
    if (refs.length === 0) return 0;
    const buried = this.pool.markExpired(
      refs.map((ref) => ref.id),
      new Date().toISOString(),
    );
    if (this.reclusterMode.mode === 'keyed') {
      detachVacanciesByKeys(this.keyedStore(), refs);
    } else {
      this.handleExpiredVacancies(refs.map((ref) => ref.id));
      this.poolChangedSinceRecluster = true;
    }
    return buried;
  }

  /** B817: новое название компании у источников движка — иначе следующее чтение вернёт старое. */
  public renameSourceCompany(sourceIds: readonly string[], name: string): void {
    for (const id of sourceIds) {
      const source = this.sources.get(id);
      if (source) source.name = name;
    }
  }

  /** B817: обратное действие — записи возвращаются в пул и кластеры. */
  public reinstateVacancies(ids: readonly string[]): number {
    const restore = this.pool.reinstateExpired?.bind(this.pool);
    if (!restore || ids.length === 0) return 0;
    const restored = restore(ids);
    if (this.reclusterMode.mode === 'keyed') {
      const back = ids.flatMap((id) => this.pool.getVacancy(id) ?? []);
      clusterBatchByKeys(this.keyedStore(), back.map(clusterProjectionOf));
    } else {
      this.poolChangedSinceRecluster = true;
    }
    return restored;
  }

  /** B878: id из полного чтения доски без записи в пул; `undefined` — прочесть нечем. */
  public async readBoardIds(sourceId: string): Promise<ReadonlySet<string> | undefined> {
    const source = this.sources.get(sourceId);
    if (!source?.enabled || !this.fetcher) return undefined;
    const reading = await this.fetcher(source);
    if (!Array.isArray(reading) && reading.partial) return undefined;
    const vacancies = Array.isArray(reading) ? reading : reading.vacancies;
    return new Set(vacancies.map((vacancy) => vacancy.id));
  }

  /** B878: ошибочно снятые возвращаются и считаются виденными, иначе их уберёт «не видели». */
  public reopenFalselyGone(ids: readonly string[]): void {
    this.reinstateVacancies(ids);
    this.pool.markSeen?.(ids, Date.now());
  }

  /**
   * B878: снятая по адресу без доски возвращается уже с адресом, который открывается.
   * Порядок важен: сначала прежняя группа отпускает запись (она держит старый адрес и
   * сама на новый его не меняет), потом пишется адрес, и только затем возврат и сведение.
   */
  public restoreWithUrl(id: string, url: string): void {
    const buried = this.pool.getVacancyIncludingExpired?.(id);
    if (!buried) return;
    const keyed = this.reclusterMode.mode === 'keyed';
    if (keyed) detachRecordByOwnKeys(this.keyedStore(), buried);
    const provenance = { ...buried.provenance, sourceUrl: url };
    this.pool.mergeSourceSlice(buried.provenance.sourceId, [{ ...buried, url, provenance }]);
    this.reopenFalselyGone([id]);
    if (keyed) replacePrimaryUrl(this.keyedStore(), id, buried.url, url);
  }

  private retireGone(id: string): void {
    const vacancy = this.pool.getVacancy(id);
    if (!vacancy) return;
    this.pool.markExpired([id], new Date().toISOString());
    if (this.reclusterMode.mode === 'keyed') {
      detachVacanciesByKeys(this.keyedStore(), [{ id, url: vacancy.url }]);
    } else {
      this.handleExpiredVacancies([id]);
      this.poolChangedSinceRecluster = true;
    }
  }

  /** Первые карточки подбора греются последовательно, не создавая веер запросов. */
  public async preloadVacancyDescriptions(
    ids: readonly string[],
    limit = 20,
  ): Promise<VacancyDescriptionPreloadSummary> {
    const selected = Array.from(new Set(ids)).slice(0, limit);
    const counts = { loaded: 0, skipped: 0, failed: 0 };
    for (let index = 0; index < selected.length; index += 1) {
      const id = selected[index]!;
      const result = await this.loadVacancyDescription(id);
      if (result.status === 'loaded') counts.loaded += 1;
      else if (result.status === 'failed') {
        counts.failed += 1;
        // 28.10: one unreadable page used to stop every later warm-up for good; only a refusal
        // or backoff from the platform stops the batch.
        if (!result.blocked) continue;
        counts.skipped += selected.length - index - 1;
        break;
      } else counts.skipped += 1;
    }
    return { requested: selected.length, ...counts };
  }

  /**
   * Работодатель снял вакансию на площадке: запись уходит из выдачи так же, как
   * после проверки живости ссылки (B200). Это не отказ площадки — пакет
   * дочитывания идёт дальше (B304).
   */
  private retireArchivedVacancy(vacancy: UnifiedVacancy): VacancyDescriptionLoadResult {
    // Не handleExpiredVacancies: он грузит все кластеры и в HTTP-процессе выбивал память
    // (heap OOM на проде 29.09). Общий путь читает только свою карточку.
    try {
      retireConfirmed(this.pool, [vacancy.id], new Date().toISOString());
    } catch {
      // B756: база занята дольше busy_timeout — снять запись на следующем такте, как запись текста.
      return { vacancy, unavailable: true, status: 'failed', reason: 'write_failed' };
    }
    return { vacancy, unavailable: true, status: 'skipped' };
  }

  /**
   * 02.11: hh answered «работодатель ограничил доступ». The first answer may be a passing state
   * and is retried after the backfill's delay; the second marks the text hidden for good.
   */
  private noteHiddenText(vacancy: UnifiedVacancy): VacancyDescriptionLoadResult {
    const seen = (vacancy.descriptionHiddenSeen ?? 0) + 1;
    const hidden = seen >= HIDDEN_TEXT_ANSWERS;
    const updated: UnifiedVacancy = {
      ...vacancy,
      descriptionHiddenSeen: seen,
      ...(hidden ? { descriptionHidden: true } : {}),
    };
    try {
      this.pool.mergeSourceSlice(vacancy.provenance.sourceId, [updated]);
    } catch {
      return { vacancy, unavailable: true, status: 'failed', reason: 'write_failed' };
    }
    return hidden
      ? { vacancy: updated, unavailable: true, status: 'skipped', restricted: true }
      : {
          vacancy: updated,
          unavailable: true,
          status: 'failed',
          restricted: true,
          reason: 'hidden_by_employer',
        };
  }

  private async loadAndStoreVacancyDescription(
    vacancy: UnifiedVacancy,
  ): Promise<VacancyDescriptionLoadResult> {
    let loaded: VacancyDescriptionLoaded | string | undefined;
    try {
      loaded = await this.descriptionLoader!.load(vacancy.url);
    } catch {
      return { vacancy, unavailable: true, status: 'failed', reason: 'loader_error' };
    }
    if (!loaded) {
      const reason = this.descriptionLoader!.failureOf?.(vacancy.url) ?? 'no_answer';
      return { vacancy, unavailable: true, status: 'failed', reason };
    }
    if (typeof loaded === 'object' && loaded.blocked) {
      const { blocked } = loaded;
      return { vacancy, unavailable: true, status: 'failed', blocked, reason: blocked };
    }
    if (typeof loaded === 'object' && loaded.archived) return this.retireArchivedVacancy(vacancy);
    if (typeof loaded === 'object' && loaded.restricted) return this.noteHiddenText(vacancy);

    const fullDescription = typeof loaded === 'string' ? loaded : loaded.description;
    const loadedSkills =
      typeof loaded === 'object' && Array.isArray(loaded.skills) ? loaded.skills : [];
    if (!fullDescription && loadedSkills.length === 0) {
      return { vacancy, unavailable: true, status: 'failed', reason: 'empty_text' };
    }

    const updated = withLoadedText(vacancy, fullDescription, loadedSkills);
    try {
      this.pool.mergeSourceSlice(vacancy.provenance.sourceId, [updated]);
    } catch {
      return { vacancy, unavailable: true, status: 'failed', reason: 'write_failed' };
    }
    this.persistedDescriptionIds.delete(vacancy.id);
    this.persistedDescriptionIds.add(vacancy.id);
    if (this.persistedDescriptionIds.size > MAX_PERSISTED_DESCRIPTION_IDS) {
      const oldest = this.persistedDescriptionIds.values().next();
      if (!oldest.done) this.persistedDescriptionIds.delete(oldest.value);
    }
    return { vacancy: updated, unavailable: false, status: 'loaded' };
  }

  /** Есть ли запись в пуле — по индексу, без чтения текста (быстрый проход hh, B219). */
  public hasVacancy(id: string): boolean {
    return this.pool.hasVacancy(id);
  }

  /** Свежие записи обхода hh по подстроке (29.10); хранилище без такого чтения даёт пустой срез. */
  public async storedHhSample(text: string, limit: number): Promise<UnifiedVacancy[]> {
    return (await this.pool.queryStoredHhSampleAsync?.(text, limit)) ?? [];
  }

  public getVacancies(filter: VacancyQueryFilter = {}): VacancyQueryResult {
    const window = freshnessWindow();
    const counts = this.pool.countBySource(window);
    const statsBySource = Array.from(this.sources.values()).map((s) => ({
      sourceId: s.id,
      sourceName: s.name,
      count: counts.get(s.id) ?? 0,
    }));

    // Тип площадки хранилище не знает — это свойство реестра, а не записи.
    // Фильтр по типу переводится в список площадок этого типа.
    let sourceIds: string[] | undefined;
    if (filter.type !== undefined) {
      sourceIds = Array.from(this.sources.values())
        .filter((s) => s.type === filter.type)
        .map((s) => s.id);
    }
    if (filter.sourceId !== undefined) {
      sourceIds = (sourceIds ?? [filter.sourceId]).filter((id) => id === filter.sourceId);
    }

    const page = this.pool.queryVacancies({
      window,
      ...(sourceIds === undefined ? {} : { sourceIds }),
      ...(filter.isRemote === undefined ? {} : { isRemote: filter.isRemote }),
      ...(filter.query === undefined ? {} : { query: filter.query }),
      offset: filter.offset ?? 0,
      limit: filter.limit ?? 20,
    });

    return { total: page.total, items: page.items, statsBySource };
  }

  /**
   * Compares persisted source ownership with the bounded registry without
   * loading vacancy payloads. This is the B235 orphan audit and is intentionally
   * a summary, so an admin request cannot dump the production pool.
   */
  public auditSourceOwnership(): SourceOwnershipAudit {
    const counts = this.pool.countAllSourceSlices?.() ?? new Map();
    let totalStoredRows = 0;
    let activeRows = 0;
    let registeredSourcesWithRows = 0;
    const orphaned: Array<{ sourceId: string; total: number; active: number }> = [];
    for (const [sourceId, count] of counts) {
      totalStoredRows += count.total;
      activeRows += count.active;
      if (this.sources.has(sourceId)) {
        if (count.active > 0) registeredSourcesWithRows += 1;
      } else {
        orphaned.push({ sourceId, total: count.total, active: count.active });
      }
    }
    orphaned.sort((left, right) => left.sourceId.localeCompare(right.sourceId));
    return { totalStoredRows, activeRows, registeredSourcesWithRows, orphaned };
  }

  public async syncSource(
    sourceId: string,
    query?: string,
    nowMs: number = Date.now(),
  ): Promise<SourceSyncOutcome> {
    if (forbidsDirectSourceSync(this.reclusterMode)) {
      throw new ReclusterDisabledError('source sync is owned by the maintenance process');
    }
    const started = this.syncOne(sourceId, query, nowMs).then((outcome) => {
      // Одиночный опрос сам оставляет пул пересобранным: волна делает это один
      // раз за всю партию (прод 2026-09-06).
      this.reclusterIfChanged();
      return outcome;
    });
    return started;
  }

  /** Один опрос без пересборки пула — шаг волны. */
  private syncOne(
    sourceId: string,
    query: string | undefined,
    nowMs: number,
    viaBuffer = false,
  ): Promise<SourceSyncOutcome> {
    const inFlight = this.running.get(sourceId);
    if (inFlight) return inFlight;
    const source = this.sources.get(sourceId);
    const record = newSyncRecord(providerOfSource(sourceId, source?.type ?? 'unknown'), sourceId);
    this.syncRecords.set(sourceId, record);
    const started = runTracked(record, () =>
      this.runSync(sourceId, query, nowMs, viaBuffer),
    ).finally(() => {
      this.tickTime = addChannelTime(this.tickTime, record);
      this.running.delete(sourceId);
      this.syncRecords.delete(sourceId);
    });
    this.running.set(sourceId, started);
    return started;
  }

  /** Один успешный опрос: улов, перепись и запись в пул. */
  private async readSource(
    source: VacancySourceConfig,
    query: string | undefined,
    nowMs: number,
    viaBuffer: boolean,
  ): Promise<SourceSyncOutcome> {
    const reading = await this.fetchUnlessAborted(source, query);
    if (!Array.isArray(reading) && reading.parts) {
      return this.readInParts(source, reading.parts, nowMs);
    }
    const fetched: UnifiedVacancy[] = Array.isArray(reading) ? reading : reading.vacancies;
    const partial = Array.isArray(reading) ? false : reading.partial;
    const dropObservedBefore = Array.isArray(reading) ? undefined : reading.dropObservedBefore;
    const commit = Array.isArray(reading) ? undefined : reading.commit;
    const authoritative = !Array.isArray(reading) && reading.authoritative === true;
    if (!Array.isArray(reading) && reading.skipped) this.skippedReadings.add(source.id);
    else this.skippedReadings.delete(source.id);
    // B934: запись в буфер короткая, поэтому идёт и при остановке — прочитанное не теряется.
    // Пропущенное нами чтение в буфер не идёт: при записи из него признак пропуска потерян.
    const buffered =
      viaBuffer && !authoritative && !dropObservedBefore && !this.skippedReadings.has(source.id);
    if (buffered && this.queueReading(source, fetched, partial, nowMs)) {
      commit?.();
      return {
        sourceId: source.id,
        status: 'healthy',
        fetched: fetched.length,
        kept: fetched.length,
        ...(partial ? { partial } : {}),
      };
    }
    // B759: полное чтение площадки повторит следующий старт, а его запись и сведение держали
    // остановку десятки секунд. Частичное (обход hh) уже сдвинуло курсор — его записываем.
    if (this.signal?.aborted && !partial) throw new ReadingStopped();

    this.noteReading(source, fetched, nowMs, this.countNew(fetched));
    this.collector?.queue?.markRead(source.id, nowMs, partial ? 'partial' : 'full');

    const record = this.syncRecords.get(source.id);
    if (record) record.writing = true;
    const write = () =>
      inStage('write', () =>
        this.acceptReading(source, fetched, nowMs, partial, dropObservedBefore, authoritative),
      );
    const { kept, replaceRefused } = await this.oneSideWriteAtATime(source.id, write);
    commit?.();
    if (kept > 0) this.workdayDescriptions?.wake(source.id);
    return {
      sourceId: source.id,
      status: 'healthy',
      fetched: fetched.length,
      kept,
      ...(partial ? { partial } : {}),
      ...(replaceRefused ? { replaceRefused } : {}),
    };
  }

  /**
   * B886: каждая порция пишется частичным путём и никого не снимает. Пометки «не увидели» ставит
   * только чтение, дошедшее до конца; снимает вакансию потом её карточка.
   */
  private async readInParts(
    source: VacancySourceConfig,
    parts: ReadingParts,
    nowMs: number,
  ): Promise<SourceSyncOutcome> {
    this.skippedReadings.delete(source.id);
    const before = (await this.sourceSlice(source.id)).total;
    const record = this.syncRecords.get(source.id);
    const tally = { open: 0, buried: 0, returned: 0, added: 0, fresh: 0, refused: 0, new: 0 };
    const write = async (part: UnifiedVacancy[]): Promise<void> => {
      if (this.signal?.aborted) throw new ReadingStopped();
      if (record) record.writing = true;
      tally.new += this.countNew(part);
      const written = await this.oneSideWriteAtATime(source.id, () =>
        inStage('write', () => this.writeReading(source, part, true)),
      );
      await this.finishReading(source, part, written, nowMs);
      const { open = 0, buried = 0, returned = 0 } = written.known ?? {};
      tally.open += open;
      tally.buried += buried;
      tally.returned += returned;
      tally.fresh += written.freshFetched.length;
      tally.refused += written.refusedClosed;
    };
    const read = await readParts(parts, nowMs, write, (next) =>
      untilStopped(next, this.signal, this.stopReadingGraceMs),
    );
    // Срок ленты идёт от конца обхода: он длится часами, и отсчёт от начала читал бы её без пауз.
    const endMs = Math.max(nowMs, Date.now());
    this.noteCensus(source, read.census, endMs, tally.new);
    this.collector?.queue?.markRead(source.id, endMs, read.complete ? 'full' : 'partial');
    this.recordReading(source, endMs, {
      confirmed: tally.open,
      added: Math.max(0, tally.fresh - tally.open - tally.buried - tally.returned),
      returned: tally.returned,
      closed: 0,
      shownClosed: tally.buried + tally.refused,
    });
    const slice = await this.sourceSlice(source.id);
    const unread = { read: read.seen.size, refused: false };
    this.settleReading(source, slice, endMs, read.complete, unread);
    await this.markMissed(source.id, read, before);
    if (tally.fresh > 0) this.workdayDescriptions?.wake(source.id);
    return { sourceId: source.id, status: 'healthy', fetched: read.seen.size, kept: tally.fresh };
  }

  /** Обвал списка, обрыв и расхождение с числом площадки пометок не ставят и не снимают. */
  private async markMissed(sourceId: string, read: PartsRead, before: number): Promise<void> {
    const listed = read.seen.size;
    const trusted = read.complete && !refusesSliceReplace(before, listed);
    const marks = trusted
      ? await withMissedLinks(this.pool, sourceId, read.seen, (missed) =>
          this.unseenWalk.missed.finishWalk(read.startedMs, missed, read.seen),
        )
      : undefined;
    console.info(
      JSON.stringify({ event: 'feed_walk', sourceId, listed, before, trusted, ...marks }),
    );
  }

  private oneSideWriteAtATime<T>(sourceId: string, write: () => Promise<T>): Promise<T> {
    if (!SIDE_LANE_SOURCE_IDS.has(sourceId)) return write();
    const next = this.sideWrites.then(write, write);
    this.sideWrites = next.catch(() => undefined);
    return next;
  }

  private countNew(fetched: readonly UnifiedVacancy[]): number {
    return fetched.filter((v) => !this.pool.hasVacancy(v.id)).length;
  }

  /** Перепись улова и расписание опроса. */
  private noteReading(
    source: VacancySourceConfig,
    fetched: readonly UnifiedVacancy[],
    nowMs: number,
    newItemsCount: number,
  ): void {
    // Перепись улова считается по тому, что площадка отдала, — до фильтра
    // свежести. Пул хранит только 30 дней, поэтому по нему доля «свежее 180
    // дней» всегда была бы 100 %: тавтология вместо меры (B200).
    this.noteCensus(source, censusOfReading([...fetched], nowMs), nowMs, newItemsCount);
  }

  private noteCensus(
    source: VacancySourceConfig,
    census: ReadingCensus,
    nowMs: number,
    newItemsCount: number,
  ): void {
    this.observe(source.id, { succeeded: true, census, atMs: nowMs });
    this.scheduler.recordAttempt(source.id, {
      success: true,
      statusCode: 200,
      newItemsCount,
      nowMs,
    });
  }

  /** B934: удачный список — в буфер. hh идёт напрямую: его курсор двигается внутри чтения. */
  private queueReading(
    source: VacancySourceConfig,
    fetched: readonly UnifiedVacancy[],
    partial: boolean,
    nowMs: number,
  ): boolean {
    const queue = this.collector?.queue;
    if (!queue || source.type === 'hh_search') return false;
    return queue.append({
      sourceId: source.id,
      readAtMs: nowMs,
      kind: partial ? 'partial' : 'full',
      vacancies: fetched,
      newItems: this.countNew(fetched),
    });
  }

  /** B911: при счёте пропавшие остаются виденными, иначе их сняла бы уборка «не видели неделю». */
  private keepAdpAbsent(
    sourceId: string,
    listed: readonly UnifiedVacancy[],
    complete: boolean,
    nowMs: number,
  ): boolean {
    if (!adpRemovalsHeld(sourceId)) return false;
    const known = this.pool.loadSourceLinks(sourceId);
    const absent = countAdpAbsent({ sourceId, listed, known, complete });
    this.pool.markSeen?.(absent, nowMs);
    return true;
  }

  /** B934: буфер прочитанного; без него волна пишет в пул сама. */
  public attachCollector(wiring: CollectorWiring): void {
    this.collector = wiring;
  }

  get stopping(): boolean {
    return this.signal?.aborted ?? false;
  }

  /**
   * B934: приём отложил результат. Без неудачной попытки источник остался бы «пора»
   * и опрашивался по кругу. Это не 404: вакансии не закрываются.
   */
  public noteParked(sourceId: string, nowMs: number): void {
    const source = this.sources.get(sourceId);
    if (!source) return;
    this.scheduler.recordAttempt(sourceId, { success: false, nowMs });
    source.lastSyncAt = new Date(nowMs).toISOString();
    source.lastStatus = 'error';
    source.lastErrorMessage = 'collector_result_parked';
    this.persistSourceState(source);
  }

  /**
   * B934: запись лежавшего в буфере среза. `commit` — в транзакции с номером
   * результата, `finish` — после неё. `undefined` — источника больше нет или он выключен.
   */
  public async prepareBuffered(result: StoredResult): Promise<PreparedReading | undefined> {
    const source = this.sources.get(result.sourceId);
    if (!source?.enabled || this.collector?.switchedOff?.(source.id)) return undefined;
    const { vacancies: fetched, readAtMs } = result;
    const partial = result.kind === 'partial';
    const written = await this.writeReading(source, fetched, partial, undefined, readAtMs);
    return {
      commit: () => {
        this.noteReading(source, fetched, readAtMs, result.newItems ?? 0);
        const unread = emptyOf(fetched, written);
        this.settleReading(source, written.slice, readAtMs, !written.partial, unread);
      },
      finish: async () => {
        this.countReading(source, readAtMs, written);
        await this.finishReading(source, fetched, written, readAtMs);
        if (written.freshFetched.length > 0) this.workdayDescriptions?.wake(source.id);
        this.reclusterIfChanged();
      },
    };
  }

  /** Чтение площадки; прерванный по сроку опрос — ошибка площадки, а не остановка службы. */
  private async fetchUnlessAborted(source: VacancySourceConfig, query: string | undefined) {
    const lane = this.syncRecords.get(source.id)?.abort.signal;
    const fetching = untilStopped(
      this.fetcher!(source, query ? { query } : undefined),
      this.signal,
      this.stopReadingGraceMs,
    );
    try {
      const reading = await untilStopped(fetching, lane, 0);
      // Адаптер мог проглотить отмену и отдать обрубок — он не заменяет срез.
      if (lane?.aborted) throw new Error(LANE_ABORTED);
      return reading;
    } catch (error) {
      if (lane?.aborted && !this.signal?.aborted) throw new Error(LANE_ABORTED);
      throw error;
    }
  }

  /**
   * B911: пауза LinkedIn — не попытка: источник остаётся самым давним и идёт первым после неё.
   * Собственный 429 уводит источник в конец очереди, но в серию неудач не идёт.
   */
  private settleLinkedinRefusal(
    source: VacancySourceConfig,
    statusCode: number | undefined,
    message: string,
    nowMs: number,
  ): SourceSyncOutcome | undefined {
    if (!source.linkedinOrgId || statusCode !== 429) return undefined;
    const empty = { sourceId: source.id, fetched: 0, kept: 0, message };
    if (message.includes('linkedin_paused')) return { ...empty, status: 'paused' };
    source.lastSyncAt = new Date(nowMs).toISOString();
    source.lastStatus = 'error';
    source.lastErrorMessage = message;
    this.persistSourceState(source);
    return { ...empty, status: 'error' };
  }

  private async runSync(
    sourceId: string,
    query: string | undefined,
    nowMs: number,
    viaBuffer: boolean,
  ): Promise<SourceSyncOutcome> {
    const source = this.sources.get(sourceId);
    if (!source) return { sourceId, status: 'unknown_source', fetched: 0, kept: 0 };
    if (!source.enabled) return { sourceId, status: 'disabled', fetched: 0, kept: 0 };
    if (this.signal?.aborted) return { sourceId, status: 'stopped', fetched: 0, kept: 0 };
    // An endpoint that answers nothing usable without a search term must be
    // skipped rather than recorded as an empty success (B164).
    if (source.requiresQuery && !query?.trim()) {
      return { sourceId, status: 'skipped_needs_query', fetched: 0, kept: 0 };
    }

    try {
      // No transport means the source was never contacted. Reporting that as a
      // healthy empty result would be a measurement we never took (B161).
      if (!this.fetcher) {
        throw new Error('vacancy_source_transport_unavailable');
      }
      await untilStopped(this.applyRobotsManners(source, nowMs), this.signal, 0);
      if (this.signal?.aborted) return { sourceId, status: 'stopped', fetched: 0, kept: 0 };
      return await this.readSource(source, query, nowMs, viaBuffer);
    } catch (err) {
      if (err instanceof ReadingStopped)
        return { sourceId, status: 'stopped', fetched: 0, kept: 0 };
      const message = failureMessage(err);
      if (message.startsWith('source_not_configured')) {
        // The tool this source needs is not installed here: say so once, do not
        // log an error or a failed reading on every poll.
        source.lastSyncAt = new Date(nowMs).toISOString();
        source.lastStatus = 'degraded';
        source.lastErrorMessage = message;
        this.persistSourceState(source);
        return { sourceId, status: 'disabled', fetched: 0, kept: 0, message };
      }
      // Провал транспорта — не пустой улов: про содержимое площадки он не
      // говорит ничего, поэтому серию пустых уловов он не удлиняет (B200).
      const { statusCode, retryAfterHeader } = extractErrorHttpDetails(err);
      const refused = this.settleLinkedinRefusal(source, statusCode, message, nowMs);
      if (refused) return refused;
      this.observeFailure(source.id, nowMs, statusCode);
      source.lastSyncAt = new Date(nowMs).toISOString();
      source.lastStatus = 'error';
      source.lastErrorMessage = message;
      const boardClosed = this.withdrawClosedBoard(source);
      this.scheduler.recordAttempt(source.id, {
        success: false,
        statusCode,
        retryAfterHeader,
        nowMs,
      });
      warnLongRetryAfter(sourceId, retryAfterHeader, nowMs);

      this.persistSourceState(source);
      // A failed reading is not evidence that the source went empty, so the
      // slice it delivered last time stays until a successful run replaces it.
      return { sourceId, status: 'error', fetched: 0, kept: 0, message: boardClosed ?? message };
    }
  }

  /**
   * Доска ATS, которая несколько опросов подряд отвечает 404, похожа на закрытую (03.11: greenhouse
   * amplitude/postman, recruitee google). B985: и тогда её вакансии снимают только их страницы:
   * API доски отвечает 404 и при живых вакансиях (Ashby SKELAR, 27.12: 102). У CareerPlug
   * переезд доски придержан: там снимает только проверка отдельной вакансии.
   */
  private withdrawClosedBoard(source: VacancySourceConfig): string | undefined {
    if (!this.answersNotFound(source) || isCareerPlugSource(source.id)) return undefined;
    const links = this.pool.loadSourceLinks(source.id);
    if (links.length === 0) return this.markBoardClosed(source, 0);
    const probe = this.sitePages?.probe;
    if (!probe || emptyBoardsOff(source.id, links.length)) return undefined;
    this.emptyBoardChecks.order(source.id, () => this.checkClosedBoard(source, probe));
    return undefined;
  }

  private answersNotFound(source: VacancySourceConfig): boolean {
    const count = this.observations.get(source.id)?.consecutiveNotFound ?? 0;
    return count >= BOARD_CLOSED_AFTER_NOT_FOUND && Boolean(parseAtsBoardSourceId(source.id));
  }

  private async checkClosedBoard(source: VacancySourceConfig, probe: LinkProbe): Promise<void> {
    const links = await this.boardWithoutPages(source, probe, 'closed_board');
    // Пока спрашивали страницы, доска могла снова прочитаться.
    if (!links || this.running.has(source.id) || !this.answersNotFound(source)) return;
    if (!takeRemovalRoom(sharedEmptyBoardStore, source.id, links.length, Date.now())) return;
    this.pool.markExpired(
      links.map(({ id }) => id),
      new Date().toISOString(),
    );
    this.detachExpired(links);
    const removed = links.length;
    logRemovalTally({ path: 'closed_board', removed, kept: 0, sourceId: source.id });
    this.markBoardClosed(source, removed);
  }

  private markBoardClosed(source: VacancySourceConfig, closed: number): string {
    if (closed > 0) {
      const counts = { confirmed: 0, added: 0, returned: 0, closed, shownClosed: 0 };
      this.recordReading(source, Date.now(), counts);
    }
    const count = this.observations.get(source.id)?.consecutiveNotFound ?? 0;
    source.itemsActiveTotal = 0;
    source.itemsFoundTotal = 0;
    source.lastErrorMessage = `board_closed: ${count} consecutive 404`;
    this.persistSourceState(source);
    return source.lastErrorMessage;
  }

  /**
   * Принимает удачный улов: свежая часть заменяет прежний срез площадки, и
   * состояние источника переписывается по этому же чтению. Возвращает, сколько
   * записей пул оставил.
   */
  private async acceptReading(
    source: VacancySourceConfig,
    fetched: readonly UnifiedVacancy[],
    nowMs: number,
    readingPartial = false,
    dropObservedBefore?: string,
    authoritative = false,
  ): Promise<{ kept: number; replaceRefused?: ReplaceRefusal }> {
    const written = await this.writeReading(
      source,
      fetched,
      readingPartial,
      dropObservedBefore,
      undefined,
      nowMs,
      authoritative,
    );
    // The clock of the run, so the next due check measures the same instant
    // the scheduler used rather than drifting against wall time.
    const unread = this.skippedReadings.has(source.id) ? undefined : emptyOf(fetched, written);
    this.settleReading(source, written.slice, nowMs, !written.partial, unread);
    this.countReading(source, nowMs, written);
    await this.finishReading(source, fetched, written, nowMs);
    const { freshFetched, replaceRefused } = written;
    return { kept: freshFetched.length, ...(replaceRefused ? { replaceRefused } : {}) };
  }

  /** Запись среза в пул; состояние источника и счётчики — отдельно. */
  private async writeReading(
    source: VacancySourceConfig,
    fetched: readonly UnifiedVacancy[],
    partial: boolean,
    dropObservedBefore?: string,
    readAtMs?: number,
    nowMs?: number,
    authoritative = false,
  ): Promise<WrittenReading> {
    const { kept, held } = this.withinDailyNew(source.id, fetched);
    const written = await this.writeAdmitted(
      source,
      kept,
      partial,
      dropObservedBefore,
      readAtMs,
      nowMs,
      authoritative,
    );
    return { ...written, held };
  }

  private async writeAdmitted(
    source: VacancySourceConfig,
    fetched: readonly UnifiedVacancy[],
    readingPartial: boolean,
    dropObservedBefore?: string,
    readAtMs?: number,
    nowMs: number = readAtMs ?? Date.now(),
    authoritative = false,
  ): Promise<Omit<WrittenReading, 'held'>> {
    // Название площадки едет вместе с записью: на экране кандидат читает
    // источник, а не тип адаптера (PRB-017).
    const kept = await this.relistedReading(source, fetched, readingPartial);
    const {
      listed,
      freshFetched: intake,
      refusedClosed,
      holders,
      aged,
    } = this.intakeWithAged(source.id, kept);
    const freshFetched = this.pool.holdWorkFormats?.(intake) ?? intake;
    const known = this.pool.countListed?.(listed.map(({ id }) => id));
    logStaleIntake(source, fetched.length, listed.length, readingPartial);
    const adpHeld = this.keepAdpAbsent(source.id, fetched, !readingPartial, nowMs);
    const replaceRefused =
      authoritative || adpHeld
        ? undefined
        : await this.replaceRefusal(source, listed, fetched, readingPartial, nowMs);
    // B911: замены среза, а с ней DELETE без следа, у этих источников нет: снимает только страница.
    const partial =
      readingPartial ||
      adpHeld ||
      replaceRefused !== undefined ||
      addsOnly(source.id) ||
      this.removalsHeld(source.id, freshFetched, aged.mark !== undefined, nowMs);
    const changedExistingMembership =
      partial && hasChangedExistingMembership(this.pool, freshFetched);

    // A successful sync replaces this source's slice. Merging instead meant a
    // vacancy the employer took down an hour after one reading stayed
    // matchable — and openable — for thirty days (B161 review §1).
    //
    // Частичное чтение — исключение, и только оно: источник показал часть
    // выдачи и про остальное ничего не сказал, поэтому «нет в улове» здесь не
    // значит «снято». Срез дополняется, а устаревшее убирает тридцатидневная
    // уборка и проверка живости ссылок (B214).
    const closed = await this.storeSlice(
      source,
      freshFetched,
      partial,
      dropObservedBefore,
      readAtMs,
    );
    if (this.reclusterMode.mode !== 'keyed') {
      if (dropObservedBefore) this.requiresFullRecluster = true;
      if (changedExistingMembership) this.requiresFullRecluster = true;
    }
    if (aged.mark) this.rememberAged(source.id, aged.mark, aged.known);
    await this.markHolders(source.id, holders, readAtMs ?? nowMs);
    const slice = await this.sourceSlice(source.id);
    return { slice, known, freshFetched, refusedClosed, partial, closed, replaceRefused };
  }

  /** Запись среза тем путём, что положен режиму сведения и полноте чтения. */
  private async storeSlice(
    source: VacancySourceConfig,
    freshFetched: readonly UnifiedVacancy[],
    partial: boolean,
    dropObservedBefore?: string,
    readAtMs?: number,
  ): Promise<number> {
    const dated = readAtMs === undefined ? {} : { readAtMs };
    let closed = 0;
    if (this.reclusterMode.mode === 'keyed') {
      closed = await this.acceptReadingKeyed(
        source,
        freshFetched,
        partial,
        dropObservedBefore,
        readAtMs,
      );
    } else if (partial) {
      if (this.pool.mergeSourceSliceAsync) {
        await this.pool.mergeSourceSliceAsync(source.id, freshFetched, dropObservedBefore, dated);
      } else {
        this.pool.mergeSourceSlice(source.id, freshFetched, dropObservedBefore);
      }
    } else {
      if (this.pool.replaceSourceSliceAsync) {
        await this.pool.replaceSourceSliceAsync(source.id, freshFetched, dated);
      } else {
        this.pool.replaceSourceSlice(source.id, freshFetched);
      }
      this.requiresFullRecluster = true;
    }
    return closed;
  }

  /** B911: пропавших больше, чем осталось на сутки, — срез только пополняется. */
  private removalsHeld(
    sourceId: string,
    written: readonly UnifiedVacancy[],
    fromPortion: boolean,
    nowMs: number,
  ): boolean {
    const group = removalGroup(sourceId, fromPortion);
    if (!group) return false;
    const listed = new Set(written.map(({ id }) => id));
    const missing = [...this.poolIds(sourceId)].filter((id) => !listed.has(id)).length;
    return !takeListRemovalRoom(sharedEmptyBoardStore, group, { sourceId, missing, nowMs });
  }

  private poolIds(sourceId: string): ReadonlySet<string> {
    return new Set(this.pool.loadSourceLinks(sourceId).map(({ id }) => id));
  }

  private rememberAged(
    sourceId: string,
    agedBoard: 'done' | 'deferred',
    known: ReadonlySet<string>,
  ): void {
    const removed = [...known].filter((id) => !this.pool.getVacancy(id)).length;
    const observed = this.observations.get(sourceId) ?? emptySourceObservations();
    this.observations.set(sourceId, { ...observed, agedBoard });
    this.agedBoards.countRemoved(removed);
  }

  private intakeWithAged(sourceId: string, kept: UnifiedVacancy[]) {
    const intake = this.intakeOf(kept);
    const aged = this.agedBoards.admit(sourceId, intake.freshFetched, () => this.poolIds(sourceId));
    return { ...intake, freshFetched: aged.kept, aged };
  }

  private countReading(source: VacancySourceConfig, nowMs: number, written: WrittenReading): void {
    const { known, freshFetched, refusedClosed, closed } = written;
    const held = written.held > 0 ? { held: written.held } : {};
    if (!known && !written.held) return;
    const { open: confirmed, buried, returned } = known ?? { open: 0, buried: 0, returned: 0 };
    const added = Math.max(0, freshFetched.length - confirmed - buried - returned);
    const shownClosed = buried + refusedClosed;
    this.recordReading(source, nowMs, {
      confirmed,
      added,
      returned,
      closed,
      shownClosed,
      ...held,
    });
  }

  private async finishReading(
    source: VacancySourceConfig,
    fetched: readonly UnifiedVacancy[],
    { partial, freshFetched }: WrittenReading,
    nowMs: number,
  ): Promise<void> {
    await this.confirmOldLists(source, fetched, partial, nowMs);
    // B985: снова видна в списке — прежние молчания страницы не в счёт.
    freshFetched.forEach(({ id }) => this.unseenWalk.unanswered.delete(id));

    // В режимах `off` и `keyed` очередь на сведение не копится: `off` её не
    // разберёт, `keyed` уже свёл партию, а на проде за сутки волн она
    // перевесила бы кучу обслуживателя (B230).
    if (freshFetched.length > 0 && !forbidsFullRecluster(this.reclusterMode)) {
      this.pendingVacancies.push(...freshFetched);
    }
    this.poolChangedSinceRecluster = true;
  }

  private settleReading(
    source: VacancySourceConfig,
    slice: { readonly total: number; readonly active: number },
    nowMs: number,
    complete: boolean,
    unread?: { readonly read: number; readonly refused: boolean },
  ): void {
    const empty = unread ? emptyReading({ ...unread, open: slice.active }) : false;
    source.lastSyncAt = new Date(nowMs).toISOString();
    source.lastStatus = empty ? 'degraded' : 'healthy';
    source.lastErrorMessage = empty
      ? noteEmptyReading(
          source.id,
          source.lastErrorMessage,
          slice.active,
          unread?.read === 0 && unread.refused ? nowMs : undefined,
        )
      : undefined;
    // Счётчик называет размер среза, а не размер одного чтения: после
    // частичного прохода «найдено 1 464» при 36 376 в пуле было бы неправдой.
    source.itemsFoundTotal = slice.total;
    source.itemsActiveTotal = slice.active;
    this.persistSourceState(source, complete && !empty);
  }

  private recordReading(source: VacancySourceConfig, nowMs: number, counts: ReadingCounts): void {
    this.readingDay?.record(providerOfSource(source.id, source.type), counts, nowMs);
  }

  /**
   * B886: чтение доски подтверждает и закрывает записи старого списка той же компании. Сверяется
   * всё, что доска показала, до отбора по дате. Пустое, частичное и вдвое похудевшее чтение
   * никого не закрывает.
   */
  private async confirmOldLists(
    board: VacancySourceConfig,
    fetched: readonly UnifiedVacancy[],
    partial: boolean,
    nowMs: number,
  ): Promise<void> {
    if (!this.sourceQueue || fetched.length === 0) return;
    for (const oldId of this.oldListTwins.oldListsOf(board.id)) {
      const old = this.sources.get(oldId);
      const links = old?.enabled ? this.pool.loadSourceLinks(oldId) : [];
      if (!old || links.length === 0) continue;
      const listedIds = fetched.map(({ id }) => id);
      const { seen, gone } = splitOldList(oldId, links, board.id, listedIds);
      const closes = !partial && closesOldList(board.id, seen.length, gone.length);
      const markSeen = (chunk: readonly VacancyLink[]) =>
        this.pool.markSeen?.(
          chunk.map(({ id }) => id),
          nowMs,
        );
      await this.inWriteChunks(seen, markSeen);
      // B911: у спрашиваемых площадок пропажа из списка доски сама ничего не снимает.
      const asks = confirmsAbsence(oldId);
      const database = this.pool.transactionDatabase?.();
      await this.inWriteChunks(closes ? gone : [], (chunk) => {
        if (!asks) this.retireVacancies(chunk);
        else if (database) {
          queueOldList(database, oldId, chunk, board.id, new Date(nowMs).toISOString());
        }
      });
      this.settleReading(old, await this.sourceSlice(oldId), nowMs, closes);
      this.recordReading(old, nowMs, {
        confirmed: seen.length,
        added: 0,
        returned: 0,
        closed: closes && !asks ? gone.length : 0,
        shownClosed: 0,
      });
    }
  }

  /** Короткими транзакциями с уступкой циклу событий; остановка службы обрывает между порциями. */
  private async inWriteChunks<Item>(
    links: readonly Item[],
    write: (chunk: readonly Item[]) => unknown,
  ): Promise<void> {
    for (let offset = 0; offset < links.length; offset += CONFIRM_WRITE_CHUNK) {
      if (this.signal?.aborted) throw new ReadingStopped();
      write(links.slice(offset, offset + CONFIRM_WRITE_CHUNK));
      await new Promise<void>((resolve) => setImmediate(resolve));
    }
  }

  /** B973: вакансию держит другая доска узла, а показала эта: её запись не должна стареть. */
  private async markHolders(
    sourceId: string,
    holders: readonly string[],
    seenMs: number,
  ): Promise<void> {
    if (holders.length === 0 || !this.pool.markHoldersSeen) return;
    let marked = 0;
    await this.inWriteChunks(holders, (chunk) => {
      marked += this.pool.markHoldersSeen!(chunk, seenMs);
    });
    console.info(JSON.stringify({ event: 'oracle_holders_seen', sourceId, marked }));
  }

  /**
   * `listed` — что площадка показывает: по нему решается, заменять ли срез.
   * `freshFetched` — что пишется. B878: вычищенная снятая не возвращается; на
   * полном диске новые не пишутся, но закрытия у источника идут как обычно. B910: так же
   * не пишется вакансия Oracle, уже открытая под другой доской того же узла.
   */
  private intakeOf(kept: UnifiedVacancy[]): {
    listed: UnifiedVacancy[];
    freshFetched: UnifiedVacancy[];
    refusedClosed: number;
    holders: readonly string[];
  } {
    const refused = this.pool.refusedIntake?.(kept);
    const listed = refused?.closed.size ? kept.filter((v) => !refused.closed.has(v.id)) : kept;
    const freshFetched =
      refused?.noRoom.size || refused?.elsewhere.size
        ? listed.filter((v) => !refused.noRoom.has(v.id) && !refused.elsewhere.has(v.id))
        : listed;
    return {
      listed,
      freshFetched,
      refusedClosed: refused?.closed.size ?? 0,
      holders: refused?.holders ?? [],
    };
  }

  /** B891: улов площадки; показанное официальной лентой открывается до отказа вычищенным. */
  private async relistedReading(
    source: VacancySourceConfig,
    fetched: readonly UnifiedVacancy[],
    readingPartial: boolean,
  ): Promise<UnifiedVacancy[]> {
    const portioned = portionsFullReading(source.id) && this.pool.admitOpenAge !== undefined;
    const held = readingPartial || portioned;
    const fresh = keptReading(source, fetched, held);
    const complete = portioned && !readingPartial;
    const kept = held
      ? [...fresh, ...openAgeReading(this.pool, source, fetched, fresh, complete)]
      : fresh;
    if (held) await this.markUnkeptSeen(source.id, fetched, kept);
    await this.relistOpened(source.id, kept);
    return kept;
  }

  /**
   * B911: неполное чтение не принимает старше 30 дней, но площадка их называет — открытые у нас
   * отмечаются виденными. Карточка не переписывается, снятая не возвращается.
   */
  private async markUnkeptSeen(
    sourceId: string,
    fetched: readonly UnifiedVacancy[],
    kept: readonly UnifiedVacancy[],
  ): Promise<void> {
    if (!confirmsLiveness(sourceId) || !this.pool.markSeen) return;
    const keptIds = new Set(kept.map(({ id }) => id));
    const unkept = fetched.filter(({ id }) => !keptIds.has(id));
    if (unkept.length === 0) return;
    const startedAt = Date.now();
    let marked = 0;
    await this.inWriteChunks(unkept, (chunk) => {
      const ids = chunk.map(({ id }) => id);
      marked += this.pool.markSeen!(ids, startedAt, startedAt - SEEN_REMARK_MS);
    });
    console.info(
      JSON.stringify({
        event: 'pool_seen_unkept',
        sourceId,
        listed: unkept.length,
        marked,
        totalMs: Date.now() - startedAt,
      }),
    );
  }

  /** B891: снятую, которую лента показывает, возвращаем, когда открывается её страница. */
  private async relistOpened(sourceId: string, kept: readonly UnifiedVacancy[]): Promise<void> {
    const probe = this.linkProbe;
    if (!probe || this.signal?.aborted) return;
    const candidates = this.pool.relistCandidates?.(kept) ?? [];
    if (candidates.length === 0) return;
    // Остановка обслуживания не ждёт остальных ссылок; не спрошенные не считаются закрытыми.
    const skipped = new Set<string>();
    const { openVacancyIds, goneVacancyIds } = await probeVacancyLinks(
      candidates,
      async (url) => {
        if (!this.signal?.aborted) return probe(url);
        skipped.add(url);
        return { error: 'остановка обслуживания' };
      },
      { sample: candidates.length, check: 'relist' },
    );
    const open = new Set(openVacancyIds);
    const closedIds = candidates
      .filter((vacancy) => !open.has(vacancy.id) && !skipped.has(vacancy.url.trim()))
      .map((vacancy) => vacancy.id);
    this.pool.settleRelisting?.({
      open: openVacancyIds,
      closed: closedIds,
      gone: goneVacancyIds,
    });
    console.info(
      JSON.stringify({
        event: 'feed-relist',
        sourceId,
        returned: openVacancyIds.length,
        notOpened: closedIds.length,
        saidNo: goneVacancyIds.length,
      }),
    );
  }

  /** B761: срез площадки считается в потоке чтения, если хранилище это умеет. */
  private async sourceSlice(sourceId: string): Promise<{ total: number; active: number }> {
    return this.pool.countSourceSliceAsync
      ? this.pool.countSourceSliceAsync(sourceId)
      : this.pool.countSourceSlice(sourceId);
  }

  /** B911: разовое снятие по списку отцепляет записи тем же путём; без `keyed` оно не идёт. */
  public get keyedReclustering(): boolean {
    return this.reclusterMode.mode === 'keyed';
  }

  public detachExpired(links: readonly VacancyLink[]): void {
    if (this.reclusterMode.mode === 'keyed') detachVacanciesByKeys(this.keyedStore(), links);
    else {
      this.handleExpiredVacancies(links.map((link) => link.id));
      this.poolChangedSinceRecluster = true;
    }
  }

  private async replaceRefusal(
    source: VacancySourceConfig,
    kept: readonly UnifiedVacancy[],
    read: readonly UnifiedVacancy[],
    readingPartial: boolean,
    nowMs: number,
  ): Promise<ReplaceRefusal | undefined> {
    if (readingPartial) return undefined;
    const { total: existing, active } = await this.sourceSlice(source.id);
    // B886, B985: площадка, которая не открылась, читается как пустая (25.12: 1 775 вакансий с 355
    // досок, часть открыта). Пустому списку верим только после проверки.
    // Площадки, где пропавших спрашивает карточка (B911), идут прежним путём: там снимает она,
    // а в очередь к ней пропавших ставит только замена среза.
    const emptied = read.length === 0 && active > 0 && !confirmsAbsence(source.id);
    const closedBoard =
      emptied &&
      this.emptyBoardClosed(source, existing, nowMs) &&
      takeRemovalRoom(sharedEmptyBoardStore, source.id, active, nowMs);
    if (closedBoard) {
      logRemovalTally({ path: 'empty_board', removed: active, kept: 0, sourceId: source.id });
    }
    const unconfirmed = emptied && !closedBoard;
    const fetched = kept.length;
    return unconfirmed || refusesSliceReplace(existing, fetched)
      ? { existing, fetched }
      : undefined;
  }

  /**
   * B985: второе полное пустое чтение через сутки заказывает проверку страниц; снимает чтение,
   * пришедшее после того, как все они ответили, что вакансии нет.
   */
  private emptyBoardClosed(source: VacancySourceConfig, existing: number, nowMs: number): boolean {
    const probe = this.sitePages?.probe;
    if (!probe || addsOnly(source.id) || refusesSliceReplace(existing, 0)) return false;
    if (!emptyBoardDue(source.lastErrorMessage, nowMs)) return false;
    if (emptyBoardsOff(source.id, existing)) return false;
    if (pagesConfirmedGone(source.lastErrorMessage, nowMs)) return true;
    // Временем проверки записывается чтение, которое её заказало: не позже самой проверки.
    this.emptyBoardChecks.order(source.id, () => this.checkEmptyBoard(source, probe, nowMs));
    return false;
  }

  private async checkEmptyBoard(
    source: VacancySourceConfig,
    probe: LinkProbe,
    orderedAtMs: number,
  ): Promise<void> {
    if (!(await this.boardWithoutPages(source, probe, 'empty_board'))) return;
    const marked = markPagesGone(source.lastErrorMessage, orderedAtMs);
    if (!marked || marked === source.lastErrorMessage) return;
    source.lastErrorMessage = marked;
    this.persistSourceState(source);
  }

  /** Вакансии доски, если каждая её страница ответила, что вакансии нет; иначе `undefined`. */
  private async boardWithoutPages(
    source: VacancySourceConfig,
    probe: LinkProbe,
    path: 'empty_board' | 'closed_board',
  ): Promise<readonly VacancyLink[] | undefined> {
    // При остановке службы страницы не спрашиваются: «не ответила» оставляет доску.
    const stoppable: LinkProbe = async (url) =>
      this.signal?.aborted ? { error: 'stopping' } : probe(url);
    const links = this.pool.loadSourceLinks(source.id);
    if (!takePagesRoom(sharedEmptyBoardStore, source.id, links.length, Date.now()))
      return undefined;
    const asking = () => notePageAsked(sharedEmptyBoardStore, Date.now());
    if (await noPageAlive(links, stoppable, asking)) return links;
    // Прерванная остановкой службы проверка доску не «оставила»: она не окончена.
    if (!this.signal?.aborted) {
      logRemovalTally({ path, removed: 0, kept: links.length, sourceId: source.id });
    }
    return undefined;
  }

  /** Заказанные проверки пустых досок закончены. */
  public emptyBoardChecksIdle(): Promise<void> {
    return this.emptyBoardChecks.idle();
  }

  /**
   * Приём улова в режиме `keyed` (B230): срез пишется как обычно, ушедшие
   * записи снимаются с кластеров точечно, новые сводятся партиями с соседями
   * по ключам. В куче — партия и её соседи, а не пул.
   */
  private async acceptReadingKeyed(
    source: VacancySourceConfig,
    freshFetched: readonly UnifiedVacancy[],
    partial: boolean,
    dropObservedBefore?: string,
    readAtMs?: number,
  ): Promise<number> {
    const store = this.keyedStore();
    const dated = readAtMs === undefined ? {} : { readAtMs };
    // B763: каждая записанная порция сводится сразу. Раньше сведение шло после
    // записи всего среза, и остановка посреди записи (выкат) оставляла уже
    // записанные строки без кластера навсегда.
    const clustered = new Set<string>();
    const clusterChunk = async (
      chunk: readonly UnifiedVacancy[],
      unchanged: readonly UnifiedVacancy[] = [],
    ) => {
      await this.clusterInBatches(store, chunk);
      for (const vacancy of [...chunk, ...unchanged]) clustered.add(vacancy.id);
      // Записанная порция сведена; остальное чтение повторит следующий старт (B759). Дописывается
      // только обход hh: его курсор уже сдвинут. Остальные частичные чтения не укладывали
      // остановку в 60 с (прод 30.11).
      const cursorMoved = partial && source.id === HH_SEARCH_SOURCE_ID;
      if (this.signal?.aborted && !cursorMoved) throw new ReadingStopped();
    };
    let gone: readonly VacancyLink[];
    if (partial) {
      const result = this.pool.mergeSourceSliceAsync
        ? await this.pool.mergeSourceSliceAsync(source.id, freshFetched, dropObservedBefore, {
            onChunkWritten: clusterChunk,
            ...dated,
          })
        : this.pool.mergeSourceSlice(source.id, freshFetched, dropObservedBefore);
      gone = result.dropped;
    } else {
      const fetchedIds = new Set(freshFetched.map((vacancy) => vacancy.id));
      // B911: пропавшие карточки спрашиваемых площадок остаются в пуле и в своих кластерах.
      gone = confirmsAbsence(source.id)
        ? []
        : this.pool.loadSourceLinks(source.id).filter((link) => !fetchedIds.has(link.id));
      if (this.pool.replaceSourceSliceAsync) {
        await this.pool.replaceSourceSliceAsync(source.id, freshFetched, {
          onChunkWritten: clusterChunk,
          ...dated,
        });
      } else {
        this.pool.replaceSourceSlice(source.id, freshFetched);
      }
    }
    if (gone.length > 0) detachVacanciesByKeys(store, gone);
    // Хранилище без порций (синхронная запись) — сведение после записи, как раньше.
    await this.clusterInBatches(
      store,
      freshFetched.filter((vacancy) => !clustered.has(vacancy.id)),
    );
    this.keyedClusterings += 1;
    return gone.length;
  }

  /** B891: снятую запись площадка может показать снова — карточку по ней сведение не открывает. */
  private notRetired(batch: readonly UnifiedVacancy[]): readonly UnifiedVacancy[] {
    const retired = this.pool.expiredAmong?.(batch.map((vacancy) => vacancy.id));
    return retired?.size ? batch.filter((vacancy) => !retired.has(vacancy.id)) : batch;
  }

  /** Партиями `batchSize`, с уступкой циклу событий между партиями (B230). */
  private async clusterInBatches(
    store: KeyedClusterStore,
    vacancies: readonly UnifiedVacancy[],
  ): Promise<number> {
    const batchSize =
      this.reclusterMode.mode === 'keyed' ? this.reclusterMode.batchSize : DEFAULT_KEYED_BATCH_SIZE;
    for (let offset = 0; offset < vacancies.length; offset += batchSize) {
      if (offset > 0) await new Promise<void>((resolve) => setImmediate(resolve));
      clusterBatchByKeys(store, this.notRetired(vacancies.slice(offset, offset + batchSize)));
    }
    return vacancies.length;
  }

  /**
   * B763: один шаг догона — окно пула, записи без кластера сводятся по ключам.
   * Только в режиме `keyed`; в остальных пересборка и так видит весь пул.
   */
  public async runUnclusteredCatchUpStep(
    chunk?: number,
    maxClustered?: number,
  ): Promise<{
    inspected: number;
    clustered: number;
    passFinished: boolean;
  }> {
    if (this.reclusterMode.mode !== 'keyed' || !this.pool.readUnclusteredPoolPage) {
      return { inspected: 0, clustered: 0, passFinished: true };
    }
    const page = this.pool.readUnclusteredPoolPage(chunk, maxClustered);
    const clustered = await this.clusterInBatches(this.keyedStore(), page.unclustered);
    return { inspected: page.inspected, clustered, passFinished: page.passFinished };
  }

  private keyedStore(): KeyedClusterStore {
    const pool = this.pool;
    const loadClustersByKeys = pool.loadClustersByKeys?.bind(pool);
    const loadClusterRepresentatives = pool.loadClusterRepresentatives?.bind(pool);
    const getCluster = pool.getCluster?.bind(pool);
    if (!loadClustersByKeys || !loadClusterRepresentatives || !getCluster) {
      throw new Error('recluster mode keyed needs a store with vacancy_cluster_keys');
    }
    const mode = sameWorkMode(process.env.OPENQAREER_SAME_WORK);
    return {
      loadClustersByKeys,
      loadClusterRepresentatives,
      getCluster,
      saveClusters: (clusters) => pool.saveClusters(clusters),
      mergeClusters: (merges) => pool.mergeClusters(merges),
      deleteCluster: (id) => pool.deleteCluster(id),
      forIntake: (batch) => pool.forIntake?.(batch) ?? batch,
      ...(mode === 'off' ? {} : { sameWork: { mode, record: (id) => this.recordWithText(id) } }),
    };
  }

  /** Снятая запись держит текст ещё неделю: карточка сверяется и по нему. */
  private recordWithText(id: string): UnifiedVacancy | undefined {
    return this.pool.getVacancyIncludingExpired?.(id) ?? this.pool.getVacancy(id);
  }

  private ensureLoadedClusters(): void {
    if (this.clusters.length === 0 && this.poolHasClusters()) {
      this.clusters = typeof this.pool.loadClusters === 'function' ? this.pool.loadClusters() : [];
      this.clusterBuilder = new IncrementalClusterBuilder(this.clusters);
    }
  }

  /** B861: валюты зарплаты у выбранных кластеров; без поддержки пулом — пусто. */
  salaryCurrenciesOfClusters(clusterIds: readonly string[]): Record<string, number> {
    return this.pool.salaryCurrenciesByClusterIds?.(clusterIds) ?? {};
  }

  /**
   * B752: шаг разбиения переписал строки кластеров в базе. Копия в памяти
   * (старые пути `loadClusters`) устарела и больше не пишется назад;
   * следующее чтение берёт кластеры из базы.
   */
  dropClusterSnapshot(): void {
    this.clusters = [];
    this.clusterBuilder = new IncrementalClusterBuilder([]);
  }

  private getOrCreateClusterBuilder(): IncrementalClusterBuilder {
    if (!this.clusterBuilder) {
      this.clusterBuilder = new IncrementalClusterBuilder(this.clusters);
    }
    return this.clusterBuilder;
  }

  private applyPendingVacancies(): void {
    if (this.pendingVacancies.length === 0) return;
    const pending = this.pendingVacancies;
    this.pendingVacancies = [];
    const builder = this.getOrCreateClusterBuilder();
    const { updatedClusters, newClusters } = builder.addVacancies(pending);
    this.clusters = builder.getClusters();
    const affected = [...updatedClusters, ...newClusters];
    if (affected.length > 0 && typeof this.pool.saveClusters === 'function') {
      this.pool.saveClusters(affected);
    }
  }

  /** Проверку ссылок остановка не ждёт: записи ей не нужны, следующий такт проверит снова (B759). */
  private async unlessStopped<T>(work: Promise<T>): Promise<T | undefined> {
    try {
      return await untilStopped(work, this.signal, 0);
    } catch (error: unknown) {
      if (error instanceof ReadingStopped) return undefined;
      throw error;
    }
  }

  /**
   * Обходит выборку ссылок площадки. Улов может исправно приходить свежим у
   * объявлений, которых на сайте уже нет; единственное доказательство — сходить
   * по адресу. Снятое объявление уходит из пула и остаётся в базе с датой
   * смерти (B200 срез 2).
   *
   * Возвращает `undefined`, когда обход не делался: без пробы и без записей
   * измерения нет, а показывать неизмеренное числом нельзя.
   */
  public async probeSourceLinks(
    sourceId: string,
    nowMs: number = Date.now(),
    sample: number = DEFAULT_LINK_SAMPLE,
  ): Promise<LinkCheckCensus | undefined> {
    if (!this.linkProbe) return undefined;
    const source = this.sources.get(sourceId);
    if (!source || !source.enabled || adpRemovalsHeld(sourceId)) return undefined;

    // Обходу нужны только адреса: срез hh.ru в сотни тысяч записей целиком в
    // куче ради выборки из десятка ссылок — это то, от чего уходит B221.
    const links = this.pool.loadSourceLinks(sourceId);
    if (links.length === 0) return undefined;

    // B911: у сайта компании переход на список не закрывает вакансию.
    const byPage = closesByPageOnly(sourceId);
    const probed = await this.unlessStopped(
      probeVacancyLinks(links, byPage ? strictClosureProbe(this.linkProbe) : this.linkProbe, {
        sample,
        nowMs,
        ...this.sourceEvidence(sourceId, nowMs),
        ...(byPage && !pageRemovalEnabled() ? { mayRetire: () => false } : {}),
      }),
    );
    if (!probed) return undefined;
    const { census, goneVacancyIds } = probed;

    this.observations.set(
      sourceId,
      recordLinkCheck(this.observations.get(sourceId) ?? emptySourceObservations(), census),
    );
    this.linkCheckedAt.set(sourceId, nowMs);

    if (goneVacancyIds.length > 0) {
      this.pool.markExpired(goneVacancyIds, census.checkedAt);
      if (this.reclusterMode.mode === 'keyed') {
        // Снятая ссылка уходит из своего кластера по ключу члена, без чтения
        // всех кластеров в кучу (B230). Ссылки уже в руках — из выборки обхода.
        const goneSet = new Set(goneVacancyIds);
        detachVacanciesByKeys(
          this.keyedStore(),
          links.filter((link) => goneSet.has(link.id)),
        );
      } else {
        this.handleExpiredVacancies(goneVacancyIds);
        this.poolChangedSinceRecluster = true;
        this.reclusterIfChanged();
      }
    }
    this.persistSourceState(source);
    return census;
  }

  /** B642: проверка ссылок записей работодателей, невиденных в последнем чтении. */
  public async probeUnseenEmployerLinks(nowMs: number = Date.now()): Promise<UnseenLinkReport> {
    const empty = { checked: 0, gone: 0, open: 0, unknown: 0 };
    if (!this.linkProbe || this.signal?.aborted) return empty;
    const sourceIds = linkCheckSourceIds(this.sources.values());
    const checked = await this.unlessStopped(
      checkUnseenLinks(
        this.pool,
        this.linkProbe,
        sourceIds,
        this.unseenWalk,
        nowMs,
        this.unseenEvidence,
        undefined,
        this.awaitingSecondClosed(),
      ),
    );
    if (!checked) return empty;
    const { goneLinks, ...report } = checked;
    if (goneLinks.length > 0) this.detachExpired(goneLinks);
    return report;
  }

  /** B911: такт обхода страниц сайтов компаний, включая источники вне реестра. */
  public async runSitePageChecks(
    stopped: () => boolean = () => false,
  ): Promise<SitePageCheckReport | undefined> {
    const database = (this.pool as { transactionDatabase?: () => DatabaseSync })
      .transactionDatabase;
    if (!this.sitePages || !database) return undefined;
    return runSitePageCheck({
      database: database.call(this.pool),
      ...this.sitePages,
      ...(this.robots ? { robots: this.robots } : {}),
      markSeen: (ids, nowMs) => this.pool.markSeen?.(ids, nowMs),
      retire: (links, nowMs) => {
        this.pool.markExpired(
          links.map((link) => link.id),
          new Date(nowMs).toISOString(),
        );
        this.detachExpired(links);
      },
      stopped: () => stopped() || Boolean(this.signal?.aborted),
    });
  }

  /** B911: такт проверки страниц SuccessFactors; ключ `OPENQAREER_SF_CLOSED`, по умолчанию off. */
  public async runSuccessFactorsCheck(
    stopped: () => boolean = () => false,
  ): Promise<SfReport | undefined> {
    const database = this.pool.transactionDatabase?.();
    const paced = this.sitePages?.pace?.fetch;
    if (!database || !paced || sfMode(process.env.OPENQAREER_SF_CLOSED) === 'off') {
      return undefined;
    }
    this.successFactors ??= new SuccessFactorsCheck({
      database,
      sources: () =>
        linkCheckSourceIds(this.sources.values()).filter((id) => id.includes('successfactors')),
      unseen: (sourceId, beforeMs, limit) =>
        this.pool.loadUnseenLinks?.([sourceId], beforeMs, limit) ?? [],
      // Адреса приходят из чужих лент: только публичные хосты (SSRF).
      fetch: guardWebFetch(paced),
      mode: () => sfMode(process.env.OPENQAREER_SF_CLOSED),
      limit: () => sfLimit(process.env.OPENQAREER_SF_CLOSED_LIMIT),
      expiredAt: (id) => this.pool.expiredAtOf?.(id),
      expire: (ids, atIso) => this.pool.markExpired(ids, atIso),
      detach: (links) => this.detachExpired(links),
      reinstate: (ids) => this.reinstateVacancies(ids),
    });
    return this.successFactors.step(() => stopped() || Boolean(this.signal?.aborted));
  }

  /** Ждущую второго «закрыта» проверка по HEAD виденной не отмечает; только в `on`. */
  private awaitingSecondClosed(): ((id: string) => boolean) | undefined {
    const database = this.pool.transactionDatabase?.();
    if (!database || process.env.OPENQAREER_SF_CLOSED !== 'on') return undefined;
    database.exec(SF_TABLES);
    return (id) => pendingClosed(database, id);
  }

  private handleExpiredVacancies(goneVacancyIds: readonly string[]): void {
    if (this.clusters.length === 0 && this.poolHasClusters()) {
      this.clusters = this.pool.loadClusters();
    }
    const goneSet = new Set(goneVacancyIds);
    let clustersChanged = false;
    this.clusters = this.clusters.map((cluster) => {
      const next = expireClusterSources(cluster, goneSet);
      if (next === cluster) return cluster;
      this.pool.upsertCluster(next);
      clustersChanged = true;
      return next;
    });
    if (clustersChanged) {
      this.clusterBuilder = new IncrementalClusterBuilder(this.clusters);
    }
  }

  /**
   * Один обход за раз, у площадки, чьи ссылки проверяли дольше всех. Обход по
   * всем площадкам сразу — это залп по чужим серверам, а очередь по одной
   * держит нагрузку на уровне десятка запросов за такт (B200 срез 2, B204).
   */
  public async probeDueLinks(nowMs: number = Date.now()): Promise<LinkCheckCensus | undefined> {
    if (!this.linkProbe) return undefined;
    // B641 10.11: подсчёт среза у всех ~3 000 площадок подряд держал цикл до
    // 3,6 с. Сначала порядок по давности проверки, потом счёт до первой
    // площадки с записями, с уступкой потоку каждые LIVENESS_COUNT_CHUNK.
    const ordered = [...this.sources.values()]
      // B886: площадки снимают только двумя ответами своей проверки (unseenLinkCheck).
      .filter((source) => source.enabled && !isConfirmingPlatform(source.id))
      .sort(
        (left, right) =>
          (this.linkCheckedAt.get(left.id) ?? 0) - (this.linkCheckedAt.get(right.id) ?? 0),
      );
    for (let index = 0; index < ordered.length; index += 1) {
      if (index > 0 && index % LIVENESS_COUNT_CHUNK === 0) await yieldTurn();
      const source = ordered[index]!;
      if (
        this.pool.sourceHasRows
          ? this.pool.sourceHasRows(source.id)
          : this.pool.countSourceSlice(source.id).total > 0
      ) {
        return this.probeSourceLinks(source.id, nowMs);
      }
    }
    return undefined;
  }

  private persistSourceState(source: VacancySourceConfig, fullRead?: boolean): void {
    const observations = this.observations.get(source.id);
    const schedule = this.scheduler.exportSourceState(source.id);
    this.pool.saveSourceState({
      sourceId: source.id,
      ...(observations ? { observations: { ...observations, schedule } } : {}),
      ...(source.lastSyncAt ? { lastSyncAt: source.lastSyncAt } : {}),
      ...(source.lastStatus ? { lastStatus: source.lastStatus } : {}),
      ...(source.lastErrorMessage ? { lastErrorMessage: source.lastErrorMessage } : {}),
      itemsFoundTotal: source.itemsFoundTotal,
      itemsActiveTotal: source.itemsActiveTotal,
      ...(source.syncRequestedAt ? { syncRequestedAt: source.syncRequestedAt } : {}),
      ...(source.syncStartedAt ? { syncStartedAt: source.syncStartedAt } : {}),
      ...(fullRead === undefined ? {} : { fullRead }),
    });
  }

  private rolloutDay = -1;
  /** Доски, выключенные только из-за порции; ручное переключение их отсюда убирает. */
  private rolloutWaiting: Set<string> | undefined;

  /** B641: на смене суток UTC включает доски ATS новой порции без перезапуска. */
  private admitRolloutDay(nowMs: number): void {
    const day = Math.floor(nowMs / 86_400_000);
    if (day === this.rolloutDay) return;
    this.rolloutDay = day;
    this.rolloutWaiting ??= new Set(
      Array.from(this.sources.values())
        .filter((source) => !source.enabled && atsRolloutAdmits(source.id, nowMs) === false)
        .map((source) => source.id),
    );
    for (const id of this.rolloutWaiting) {
      const source = this.sources.get(id);
      if (!source || atsRolloutAdmits(id, nowMs) !== true) continue;
      source.enabled = true;
      this.rolloutWaiting.delete(id);
    }
  }

  /**
   * Syncs the sources whose own refresh interval has elapsed. Without this
   * nothing but an admin button ever filled the pool, so a fresh process — and
   * therefore every deploy — served an empty «Возможности» until someone
   * pressed it by hand (B161 review §2).
   */
  public async syncDue(nowMs: number = Date.now()): Promise<SourceSyncOutcome[]> {
    // B761: одним куском выбор держал поток обслуживания до четырёх секунд.
    const slices = createLoopSlices();
    const picking = this.pickDueSources(nowMs, slices);
    // Обещание ставится до первого ожидания: обслуживание забирает его сразу после вызова.
    // Такт полосу не ждёт: долгое чтение не задерживает следующий. Ошибку выбора отдаёт сам такт.
    this.sideStarted = picking.then(
      ({ side }) => Promise.all(side.map((source) => this.readAside(source, nowMs))),
      () => [],
    );
    const picked = await picking;
    const { companyLane, live, rechecks, side, agedPortion, rereadsLeft } = picked;
    const taken = [...companyLane, ...live, ...rechecks, ...side, ...agedPortion];
    const stale = await this.staleReasons(nowMs, taken, picked, slices);
    await slices.rest();
    const tickStartedAt = Date.now();
    const pastDeadline = (): boolean => Date.now() - tickStartedAt >= this.laneStartBudgetMs;
    const readings = collectTickReadings((id) => this.providerOf(id), tickStartedAt);
    const [lane, rest] = await Promise.all([
      mapUntilDeadline(
        companyLane,
        COMPANY_LANE_CONCURRENCY,
        (source) => readings.timed(this.syncWithinLane(source.id, nowMs, true)),
        pastDeadline,
      ),
      Promise.all([
        ...[...live, ...agedPortion].map((source) =>
          readings.timed(this.syncWithinLane(source.id, nowMs)),
        ),
        ...rechecks.map((source) => readings.timed(this.recheckDeadSource(source.id, nowMs))),
      ]),
    ]);
    const outcomes = [...lane.done, ...rest];
    this.pauseRateLimitedHosts(outcomes);
    this.lastTickStats = {
      selected: companyLane.length + live.length + rechecks.length + agedPortion.length,
      synced: outcomes.filter((outcome) => outcome.status === 'healthy').length,
      errors: outcomes.filter((outcome) => outcome.status === 'error').length,
      timedOut: outcomes.filter((outcome) => outcome.status === 'lane_timeout').length,
      deferred: lane.deferred,
      durationMs: Date.now() - tickStartedAt,
      // Полоса начинает по порядку, отложены последние.
      platforms: readings.platforms(companyLane.slice(companyLane.length - lane.deferred)),
      time: this.tickTime,
      ...(rereadsLeft === undefined ? {} : { rereadsLeft }),
      stale,
      linkedin: linkedinTally(outcomes, (id) => Boolean(this.sources.get(id)?.linkedinOrgId)),
      ...(this.agedBoards.on ? { aged: this.agedBoards.flush() } : {}),
    };
    this.tickTime = emptyTickTime();
    this.readingDay?.flush(Date.now());
    this.reclusterIfChanged();
    return outcomes;
  }

  /** B886: площадки без чтения дольше суток; вызвавший пишет их в журнал. */
  public reportStalePlatforms(nowMs: number = Date.now()): StalePlatform[] {
    const report: StalePlatform[] = [];
    for (const source of this.sources.values()) {
      if (!source.enabled || !SIDE_LANE_SOURCE_IDS.has(source.id)) continue;
      const seen = this.observations.get(source.id) ?? emptySourceObservations();
      const stale = staleReading(seen, nowMs);
      if (!stale) continue;
      const staleReportedAt = new Date(nowMs).toISOString();
      this.observations.set(source.id, { ...seen, staleReportedAt });
      this.persistSourceState(source);
      report.push({ sourceId: source.id, name: source.name, ...stale });
    }
    return report;
  }

  /** Чтения, начатые последним тактом сверх волны. */
  public sideReads(): Promise<SourceSyncOutcome[]> {
    return this.sideStarted;
  }

  private async readAside(source: VacancySourceConfig, nowMs: number): Promise<SourceSyncOutcome> {
    const sinceMinutes = minutesSinceRead(source, nowMs);
    const outcome = await this.syncOne(source.id, undefined, nowMs, true);
    this.pauseRateLimitedHosts([outcome]);
    this.reclusterIfChanged();
    return { ...outcome, sinceMinutes };
  }

  /** Выбор площадок такта: полоса каналов компаний, живые уровни 2–3 и повторные проверки мёртвых. */
  private async pickDueSources(nowMs: number, slices: LoopSlices): Promise<WavePick> {
    this.prepareWave(nowMs);
    const running = [...this.running.keys()].flatMap((id) => this.sources.get(id) ?? []);
    const all = Array.from(this.sources.values());
    const { rereads, rereadsLeft } = await this.pickOnceRereads(nowMs, all, slices);
    const rereadIds = new Set(rereads.map(({ id }) => id));
    // B886: второй канал компании (45 тыс. досок, 1,45 млн вакансий) ждал трёх мест волны и за
    // сутки получал 270 повторных чтений. Теперь он стоит в общей полосе по давности.
    const laneTier = (source: VacancySourceConfig): ChannelTier =>
      this.sourceQueue && tierOf(source) === 2 ? 1 : tierOf(source);
    if (this.sourceQueue) this.laneSeats.learn(this.sources.values(), sourceHost);
    const { due, dueIds } = await this.dueInOrder(nowMs, { all, rereadIds, laneTier }, slices);
    // Мёртвую площадку плановый опрос не выбирает: вежливость к чужому серверу этим и измеряется
    // (B200). Вердикт снимается замером, поэтому раз в неделю такая получает повторный опрос.
    const { deadIds, aged, rechecks } = await this.splitDead(due, nowMs, slices);
    // B628: ещё идущий опрос места не занимает. B761: у площадок с темпом — по их очереди.
    const admit = pacedAdmission(running, (source) => source.targetUrl);
    const ready = await slices.filter(
      due,
      (source) =>
        !deadIds.has(source.id) &&
        this.canStart(source, nowMs) &&
        !hostResting(source, nowMs) &&
        admit(source),
    );
    await slices.rest();
    const { hhSearch, side, queued } = splitLanes(ready, this.running.keys());
    const companyLane = pickCompanyLaneWithRetries(
      queued.filter((source) => laneTier(source) === 1),
      COMPANY_LANE_LIMIT - rereads.length,
      this.sourceQueue ? (host) => this.laneSeats.perHost(host, nowMs) : companyLanePerHost,
      sourceHost,
      (source) => this.scheduler.failureStreak(source.id) > 0 && !isLinkedinRefusal(source),
      this.sourceQueue ? (host) => this.laneSeats.retriesPerHost(host, nowMs) : companyLanePerHost,
    );
    await slices.rest();
    const wave = pickWave(
      queued.filter((source) => laneTier(source) !== 1),
      SYNC_BATCH_LIMIT - rechecks.length - hhSearch.length,
      tierOf,
    );
    const agedPortion = this.pickAged(aged, [...companyLane, ...wave, ...rechecks], nowMs);
    return {
      companyLane: mixRereads(rereads, companyLane),
      live: [...hhSearch, ...wave],
      ...{ rechecks, side, agedPortion, all, dueIds, deadIds },
      ...(rereadsLeft === undefined ? {} : { rereadsLeft }),
    };
  }

  /** Кому пора, по очереди. `dueIds` — все, у кого вышел срок, и те, кого очередь не берёт. */
  private async dueInOrder(
    nowMs: number,
    {
      all,
      rereadIds,
      laneTier,
    }: {
      readonly all: readonly VacancySourceConfig[];
      readonly rereadIds: ReadonlySet<string>;
      readonly laneTier: (source: VacancySourceConfig) => ChannelTier;
    },
    slices: LoopSlices,
  ): Promise<{ due: VacancySourceConfig[]; dueIds: ReadonlySet<string> }> {
    const timely = await slices.filter(
      all,
      (source) => source.enabled && !source.requiresQuery && this.isDue(source, nowMs),
    );
    const free = await slices.filter(
      timely,
      ({ id }) => !rereadIds.has(id) && !this.isReadByBoard(id),
    );
    await slices.rest();
    const due = await sortByLaneOrder(
      free,
      laneTier,
      (source) => laneOrderMs(lastSyncMs(source), source.itemsActiveTotal, nowMs),
      slices,
    );
    await slices.rest();
    return { due, dueIds: new Set(timely.map(({ id }) => id)) };
  }

  /** B911: причины в том же порядке, в каком их проверяет выбор такта; срок и здоровье — из него. */
  private async staleReasons(
    nowMs: number,
    taken: readonly VacancySourceConfig[],
    { all, dueIds, deadIds }: Pick<WavePick, 'all' | 'dueIds' | 'deadIds'>,
    slices: LoopSlices,
  ): Promise<StaleTally> {
    const picked = new Set(taken.map(({ id }) => id));
    const reasons: Parameters<typeof tallyStaleReasons<VacancySourceConfig>>[2] = [
      ['picked', ({ id }) => picked.has(id)],
      ['needsQuery', (source) => Boolean(source.requiresQuery)],
      ['notDue', ({ id }) => !dueIds.has(id)],
      ['readByBoard', ({ id }) => this.isReadByBoard(id)],
      ['dead', ({ id }) => deadIds.has(id)],
      ['held', (source) => this.holdSource(source)],
      ['buffer', (source) => this.bufferHolds(source)],
      ['unresolved', (source) => this.restsUnresolved(source, nowMs)],
      ['running', ({ id }) => this.runningAtPick.has(id)],
      ['hostPaused', (source) => (this.hostPausedUntil.get(sourceHost(source)) ?? 0) > nowMs],
      [
        'hostResting',
        (source) => this.sourceQueue && this.laneSeats.isResting(sourceHost(source), nowMs),
      ],
      ['waitsCompanyLane', (source) => tierOf(source) === 1],
      ['waitsLiveWave', () => true],
    ];
    const tally = await tallyStaleReasons(all, nowMs, reasons, slices);
    // Выбор такта закончен: дальше приговоры меняются с каждым чтением.
    this.tickVerdicts.clear();
    return tally;
  }

  /** B934: источник с непринятым срезом занят; при полном буфере новые опросы ждут. */
  private bufferWaits(): (source: VacancySourceConfig) => boolean {
    const queue = this.collector?.queue;
    if (!queue) return () => false;
    const busy = queue.busySources();
    const room = queue.hasRoom();
    return (source) => busy.has(source.id) || (!room && source.type !== 'hh_search');
  }

  private prepareWave(nowMs: number): void {
    this.tickVerdicts.clear();
    this.admitRolloutDay(nowMs);
    this.bufferHolds = this.bufferWaits();
    this.runningAtPick = new Set(this.running.keys());
  }

  private canStart(source: VacancySourceConfig, nowMs: number): boolean {
    if (this.holdSource(source) || this.bufferHolds(source)) return false;
    // Отдых и отказ площадки держат и внеочередные перечтения, не только плановый такт.
    if (restsAfterWalk(source.id, nowMs)) return false;
    if (this.restsUnresolved(source, nowMs) || this.runningAtPick.has(source.id)) return false;
    const host = sourceHost(source);
    return (
      (this.hostPausedUntil.get(host) ?? 0) <= nowMs &&
      !(this.sourceQueue && this.laneSeats.isResting(host, nowMs))
    );
  }

  /** B886: старый список, вакансии которого подтверждает новая доска, отдельно не читается. */
  private isReadByBoard(sourceId: string): boolean {
    return this.sourceQueue && this.oldListTwins.isReadByBoard(sourceId, this.sources);
  }

  /**
   * B886: источники на разовое перечитывание. Срок опроса и отметку «мёртвая» оно не ждёт (сайт
   * обнулили мы сами), а паузы после ошибки и отказа площадки соблюдает: интервал 0, не обход.
   */
  private async pickOnceRereads(
    nowMs: number,
    all: readonly VacancySourceConfig[],
    slices: LoopSlices,
  ): Promise<{ rereads: VacancySourceConfig[]; rereadsLeft?: number }> {
    const sinceMs = this.rereadSinceMs;
    if (sinceMs === undefined || nowMs < sinceMs) return { rereads: [] };
    const waiting = await slices.filter(
      all,
      (source) =>
        source.enabled &&
        !source.requiresQuery &&
        needsReread(
          source,
          Boolean(this.observations.get(source.id)?.lastNonEmptyReadingAt),
          sinceMs,
        ),
    );
    const rereads = pickRereads(
      await slices.filter(
        waiting,
        (source) =>
          this.canStart(source, nowMs) && this.scheduler.isSourceDue(source.id, 0, nowMs).due,
      ),
      sourceHost,
    );
    return { rereads, rereadsLeft: waiting.length - rereads.length };
  }

  private restsUnresolved(source: VacancySourceConfig, nowMs: number): boolean {
    const failures = this.scheduler.failureStreak(source.id);
    if (failures < UNRESOLVABLE_AFTER_FAILURES) return false;
    const record = {
      lastError: source.lastErrorMessage,
      failures,
      lastSuccessMs: this.scheduler.lastSuccessMs(source.id),
      lastSyncedMs: lastSyncMs(source),
    };
    return restsUnresolvable(record, nowMs);
  }

  private pauseRateLimitedHosts(outcomes: readonly SourceSyncOutcome[]): void {
    for (const outcome of outcomes) {
      if (outcome.status !== 'error') continue;
      const source = this.sources.get(outcome.sourceId);
      if (source && asksHostToRest(sourceHost(source), outcome.message ?? ''))
        this.hostPausedUntil.set(sourceHost(source), Date.now() + HOST_RATE_LIMIT_PAUSE_MS);
    }
  }

  /** Опрос канала компании с потолком ожидания: зависший сайт не держит место полосы. */
  private providerOf(sourceId: string): string {
    return providerOfSource(sourceId, this.sources.get(sourceId)?.type ?? 'unknown');
  }

  private syncWithinLane(
    sourceId: string,
    nowMs: number,
    abortable = false,
  ): Promise<SourceSyncOutcome> {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const timeout = new Promise<SourceSyncOutcome>((resolve) => {
      timer = setTimeout(() => {
        console.info(
          JSON.stringify({
            msg: 'source-read-deadline',
            sourceId,
            ms: this.companyLaneSourceTimeoutMs,
          }),
        );
        resolve({ sourceId, status: 'lane_timeout', fetched: 0, kept: 0 });
      }, this.companyLaneSourceTimeoutMs);
    });
    const started = this.syncOne(sourceId, undefined, nowMs, true);
    if (abortable) this.abortAfterDeadline(sourceId, started);
    return Promise.race([started, timeout]).finally(() => clearTimeout(timer));
  }

  private abortAfterDeadline(sourceId: string, work: Promise<unknown>): void {
    const record = this.syncRecords.get(sourceId);
    if (!record) return;
    const timer = setTimeout(() => {
      if (!record.writing) record.abort.abort();
    }, this.laneAbortMs);
    void work.finally(() => clearTimeout(timer)).catch(() => undefined);
  }

  private async recheckDeadSource(sourceId: string, nowMs: number): Promise<SourceSyncOutcome> {
    const linksWereDead =
      this.healthOf(sourceId, nowMs).liveness.pausedBecause === 'links_not_opening';
    const outcome = await this.syncOne(sourceId, undefined, nowMs);
    if (linksWereDead && !this.signal?.aborted)
      await this.probeSourceLinks(sourceId, nowMs, DEAD_SOURCE_LINK_SAMPLE);
    return outcome;
  }

  /**
   * Читает правило площадки ради вежливости: `Crawl-delay` ложится в
   * расписание. `Disallow` сбор не останавливает — директива владельца (B805).
   */
  private async applyRobotsManners(source: VacancySourceConfig, nowMs: number): Promise<void> {
    if (!this.robots || source.robotsOverride) return;
    const policy = await this.robots.policyFor(source.targetUrl, nowMs);
    if (policy.verdict === 'unconfirmed') return;
    this.scheduler.setRobotsPolicy(source.id, policy);
  }

  /** Приостановленные из очереди: порция по возрасту отдельно от недельной перепроверки. */
  private async splitDead(due: readonly VacancySourceConfig[], nowMs: number, slices: LoopSlices) {
    const dead = await slices.filter(due, (source) => this.isPaused(source.id, nowMs));
    const aged = this.agedBoards.on ? dead.filter(({ id }) => this.isAged(id, nowMs)) : [];
    const inPortion = new Set(aged);
    const rechecks = dead
      .filter((source) => !inPortion.has(source))
      .filter((source) => nowMs - lastSyncMs(source) >= DEAD_SOURCE_RECHECK_MS)
      .slice(0, DEAD_SOURCE_RECHECKS_PER_TICK);
    return { deadIds: new Set(dead.map(({ id }) => id)), aged, rechecks };
  }

  private pickAged(
    aged: readonly VacancySourceConfig[],
    taken: readonly VacancySourceConfig[],
    nowMs: number,
  ): VacancySourceConfig[] {
    return this.agedBoards.pick({
      aged,
      seen: (id) => this.observations.get(id),
      lastSyncMs,
      canStart: (source) => this.canStart(source, nowMs),
      taken,
      hostOf: sourceHost,
      nowMs,
    });
  }

  /** B911: приговор живости за такт считается один раз: досок десятки тысяч, цикл событий один. */
  private verdictOf(sourceId: string, nowMs: number): SourceVerdict {
    const cached = this.tickVerdicts.get(sourceId);
    if (cached !== undefined) return cached;
    const verdict = this.measureVerdict(sourceId, nowMs);
    this.tickVerdicts.set(sourceId, verdict);
    return verdict;
  }

  /** Полный отчёт о здоровье дорог: он считается только у приостановленных. */
  private measureVerdict(sourceId: string, nowMs: number): SourceVerdict {
    // B886: порция обхода — не вся площадка: по возрасту и снятым карточкам из неё не видно,
    // жива ли площадка (XING, 25.12: 50 старых вакансий, и чтения встали). Отказы и темп
    // ведёт расписание.
    if (SIDE_LANE_SOURCE_IDS.has(sourceId)) return 'live';
    this.ensureClusters({ hydrateDisk: false });
    const seen = this.observations.get(sourceId) ?? emptySourceObservations();
    const rule = this.sourceQueue ? 'known_dates' : 'any_date';
    if (!isPausedByReadings(seen, nowMs, rule)) return 'live';
    return isAgedBoard(sourceId, this.healthOf(sourceId, nowMs), seen) ? 'aged' : 'paused';
  }

  private isAged(sourceId: string, nowMs: number): boolean {
    return this.verdictOf(sourceId, nowMs) === 'aged';
  }

  /** B911: доска, прочитанная порцией, дальше идёт как обычная. */
  private isPaused(sourceId: string, nowMs: number): boolean {
    const verdict = this.verdictOf(sourceId, nowMs);
    if (verdict !== 'aged') return verdict === 'paused';
    return this.observations.get(sourceId)?.agedBoard !== 'done';
  }

  private isDue(source: VacancySourceConfig, nowMs: number): boolean {
    const usual = source.refreshIntervalMinutes * TIER_INTERVAL_FACTOR[tierOf(source)];
    const returned =
      this.observations.get(source.id)?.agedBoard === 'done' && this.isAged(source.id, nowMs);
    const interval = returned ? Math.max(usual, AGED_BOARD_INTERVAL_MINUTES) : usual;
    const status = this.scheduler.isSourceDue(source.id, interval, nowMs);
    return status.due;
  }

  /** B903: итог последнего планового такта для строки журнала. */
  public getLastTickStats(): SyncTickStats {
    return this.lastTickStats;
  }

  public getScheduler(): PoliteScheduler {
    return this.scheduler;
  }

  /**
   * Ручной опрос всех площадок. Идёт волнами той же ширины, что и плановый:
   * залп из 195 одновременных запросов кончился 92 ложными отказами по таймауту
   * на проде 2026-09-06 (B202, B204).
   */
  public async syncAll(query?: string): Promise<SourceSyncOutcome[]> {
    if (forbidsDirectSourceSync(this.reclusterMode)) {
      throw new ReclusterDisabledError('source sync is owned by the maintenance process');
    }
    const enabled = Array.from(this.sources.values()).filter((s) => s.enabled);
    const outcomes = await mapWithConcurrency(enabled, SYNC_BATCH_LIMIT, (source) =>
      this.syncOne(source.id, query, Date.now()),
    );
    this.reclusterIfChanged();
    return outcomes;
  }

  /**
   * Вход сведения читается из хранилища и живёт в куче только на время
   * сборки: кластеры не держат ссылок на записи, поэтому после сборки пул
   * снова занимает ноль байт кучи (B221). Полная пересборка остаётся до
   * среза 3 (кластеры в таблице, инкрементально).
   */
  public recluster(): void {
    if (forbidsFullRecluster(this.reclusterMode)) throw new ReclusterDisabledError();
    const startedAt = Date.now();
    this.ensureLoadedClusters();
    if (this.requiresFullRecluster) {
      this.rebuildClustersFromPool();
      this.finishRecluster(startedAt, true);
      return;
    }
    if (
      this.clusters.length === 0 &&
      this.pool.countVacancies(freshnessWindow()) > this.pendingVacancies.length
    ) {
      const freshVacancies = this.pool.iterateClusterInput(freshnessWindow());
      this.clusters = clusterVacancies(freshVacancies);
      this.pendingVacancies = [];
      this.finishRecluster(startedAt, true);
    } else {
      this.applyPendingVacancies();
      this.finishRecluster(startedAt, false);
    }
  }

  public async reclusterAsync(chunkSize = 500): Promise<void> {
    if (forbidsFullRecluster(this.reclusterMode)) throw new ReclusterDisabledError();
    const startedAt = Date.now();
    this.ensureLoadedClusters();
    if (this.requiresFullRecluster) {
      const freshVacancies = this.pool.iterateClusterInput(freshnessWindow());
      this.clusters = await clusterVacanciesAsync(freshVacancies, chunkSize);
      this.pendingVacancies = [];
      this.finishRecluster(startedAt, true);
      return;
    }
    if (
      this.clusters.length === 0 &&
      this.pool.countVacancies(freshnessWindow()) > this.pendingVacancies.length
    ) {
      const freshVacancies = this.pool.iterateClusterInput(freshnessWindow());
      this.clusters = await clusterVacanciesAsync(freshVacancies, chunkSize);
      this.pendingVacancies = [];
      this.finishRecluster(startedAt, true);
    } else {
      this.applyPendingVacancies();
      this.finishRecluster(startedAt, false);
    }
  }

  private finishRecluster(startedAt: number, didFullRecluster = false): void {
    if (didFullRecluster) {
      this.clusterBuilder = new IncrementalClusterBuilder(this.clusters);
      if (typeof this.pool.replaceClusters === 'function') {
        this.pool.replaceClusters(this.clusters);
      } else if (typeof this.pool.saveClusters === 'function') {
        this.pool.saveClusters(this.clusters);
        const currentIds = new Set(this.clusters.map((cluster) => cluster.id));
        for (const persisted of this.pool.loadClusters()) {
          if (!currentIds.has(persisted.id)) this.pool.deleteCluster(persisted.id);
        }
      }
      this.requiresFullRecluster = false;
    }
    this.poolChangedSinceRecluster = false;
    this.reclusterCount += 1;
    this.lastReclusterMs = Date.now() - startedAt;
  }

  private rebuildClustersFromPool(): void {
    const previous = this.clusters;
    this.clusters = clusterVacancies(this.pool.iterateClusterInput(freshnessWindow()));
    this.pendingVacancies = [];
    const currentIds = new Set(this.clusters.map((cluster) => cluster.id));
    if (typeof this.pool.deleteCluster === 'function') {
      for (const cluster of previous) {
        if (!currentIds.has(cluster.id)) this.pool.deleteCluster(cluster.id);
      }
    }
  }

  /** Что видно снаружи о сведении: для замера на проде без профилировщика (B221). */
  public get reclusterStats(): {
    clusters: number;
    pending: number;
    keyedClusterings: number;
    rebuilds: number;
    lastReclusterMs: number;
    inFlight: boolean;
  } {
    return {
      clusters: this.clusters.length,
      pending: this.pendingVacancies.length,
      keyedClusterings: this.keyedClusterings,
      rebuilds: this.reclusterCount,
      lastReclusterMs: this.lastReclusterMs,
      inFlight: this.reclusterInFlight !== undefined,
    };
  }

  /**
   * Сколько раз пул пересобирался. Не украшение: именно двенадцать пересборок
   * подряд в одной волне держали процесс и не давали дочитать ответы
   * остальным площадкам (прод 2026-09-06, B202/B204).
   */
  public get clusterRebuildCount(): number {
    return this.reclusterCount;
  }

  /** Пересобирает пул, только если волна что-то в него принесла. */
  private reclusterIfChanged(): void {
    if (!this.poolChangedSinceRecluster) return;
    if (this.reclusterMode.mode === 'sync') {
      this.recluster();
      return;
    }
    if (this.reclusterMode.mode !== 'background') return;
    this.requestBackgroundRecluster(this.reclusterMode.minIntervalMs);
  }

  /**
   * Фоновая сборка: одна за раз и не чаще, чем раз в `minIntervalMs`. Волна,
   * пришедшая раньше срока, ставит одну отложенную сборку; поздняя — ждёт
   * окончания текущей и запускается следом, если пул успел измениться.
   */
  private requestBackgroundRecluster(minIntervalMs: number): void {
    if (this.reclusterInFlight || this.reclusterTimer) return;
    const dueInMs = this.reclusterFinishedAt + minIntervalMs - Date.now();
    if (dueInMs > 0) {
      this.reclusterTimer = setTimeout(() => {
        this.reclusterTimer = undefined;
        this.requestBackgroundRecluster(minIntervalMs);
      }, dueInMs);
      this.reclusterTimer.unref?.();
      return;
    }
    this.reclusterInFlight = this.reclusterAsync()
      .catch(() => undefined)
      .finally(() => {
        this.reclusterInFlight = undefined;
        this.reclusterFinishedAt = Date.now();
        if (this.poolChangedSinceRecluster) this.requestBackgroundRecluster(minIntervalMs);
      });
  }

  /** Идущая фоновая сборка, если есть — чтобы дождаться её в тестах и при остановке. */
  public get backgroundRecluster(): Promise<void> | undefined {
    return this.reclusterInFlight;
  }

  /**
   * Один и тот же кандидат (с уже решённым режимом) идёт и в запрос, и в
   * объяснение (B267 S3): иначе таблица могла наполниться между двумя
   * вызовами `resolveSemanticFunctions`, и `roleMatch` объяснял бы не то,
   * что нашёл запрос.
   */
  private withResolvedSemanticFunctions(candidate: CandidateMatchProfile): CandidateMatchProfile {
    const functions = this.pool.resolveSemanticFunctions?.(candidate);
    return functions?.length ? { ...candidate, semanticRoleFunctions: functions } : candidate;
  }

  private clusterWithPlaces(records: UnifiedVacancy[]): VacancyCluster[] {
    const clusters = clusterVacancies(records);
    return withRuntimePlaces(clusters, records, this.clusterSiblings(clusterSeeds(clusters)));
  }

  /** B879: участники сохранённых склеек одним чтением. */
  public clusterSiblings(
    seeds: readonly string[],
    own: readonly string[] = [],
  ): readonly ClusterSibling[] {
    return this.pool.clusterSiblings?.(seeds, own) ?? [];
  }

  public getMatchedVacancies(candidate: CandidateMatchProfile): MatchedVacancyItem[] {
    const effective = this.withResolvedSemanticFunctions(candidate);
    const clusters =
      typeof this.pool.queryMatchCandidates === 'function'
        ? this.clusterWithPlaces(this.pool.queryMatchCandidates(effective)).filter(
            (c) => c.status === 'active',
          )
        : this.getActiveClusters();

    const matched: MatchedVacancyItem[] = [];
    for (const cluster of clusters) {
      const explanation = matchCandidateWithVacancy(effective, cluster);
      matched.push({ cluster, explanation });
    }

    return matched.sort(compareMatchedVacancies);
  }

  /** B839: узкие строки подбора без географии для чисел мест; `null` — чисел нет. */
  public async getPlaceRowsAsync(
    candidate: CandidateMatchProfile,
  ): Promise<PlaceCountRow[] | null> {
    if (!this.pool.queryPlaceRowsAsync) return null;
    const effective = this.withResolvedSemanticFunctions(candidate);
    return this.pool.queryPlaceRowsAsync(effective, PLACE_ROW_LIMIT);
  }

  public async getMatchedVacanciesAsync(
    candidate: CandidateMatchProfile,
    intent?: ReadIntent,
  ): Promise<MatchedVacancyItem[]> {
    if (!this.pool.queryMatchCandidatesAsync) return this.getMatchedVacancies(candidate);
    const effective = this.withResolvedSemanticFunctions(candidate);
    const candidates = await this.pool.queryMatchCandidatesAsync(effective, { intent });
    const computeStartedAt = performance.now();
    // B770: clustering runs in slices; the stall log names 'engine:cluster' only if one vacancy is slow.
    const clusters = await runStepsYielding(clusterVacancySteps(candidates), {
      section: 'engine:cluster',
    });
    const seeds = clusterSeeds(clusters);
    const siblings =
      (await this.pool.clusterSiblingsAsync?.(seeds, intent)) ?? this.clusterSiblings(seeds);
    const active = withRuntimePlaces(clusters, candidates, siblings).filter(
      (cluster) => cluster.status === 'active',
    );
    const matched = await mapYielding(active, (cluster) => ({
      cluster,
      explanation: matchCandidateWithVacancy(effective, cluster),
    }));
    const sorted = syncSection('engine:sort', () => matched.sort(compareMatchedVacancies));
    noteSlowCompute(intent, performance.now() - computeStartedAt, sorted.length);
    return sorted;
  }

  public async testSource(
    sourceId: string,
    query?: string,
  ): Promise<{
    sourceId: string;
    sourceName: string;
    type: string;
    success: boolean;
    latencyMs: number;
    count: number;
    vacancies: UnifiedVacancy[];
    message?: string;
  }> {
    const source = this.sources.get(sourceId);
    if (!source) {
      throw new Error(`Источник вакансий ${sourceId} не найден`);
    }
    const start = Date.now();
    try {
      if (!this.fetcher) {
        throw new Error('vacancy_source_transport_unavailable');
      }
      const reading = await this.fetcher(source, { query });
      // Пробный опрос показывает то, что площадка отдала сейчас; полное это
      // чтение или частичное — для пробы значения не имеет.
      const fetched: UnifiedVacancy[] = Array.isArray(reading) ? reading : reading.vacancies;
      const latencyMs = Date.now() - start;
      return {
        sourceId: source.id,
        sourceName: source.name,
        type: source.type,
        success: true,
        latencyMs,
        count: fetched.length,
        vacancies: fetched.slice(0, 15),
      };
    } catch (err) {
      const latencyMs = Date.now() - start;
      return {
        sourceId: source.id,
        sourceName: source.name,
        type: source.type,
        success: false,
        latencyMs,
        count: 0,
        vacancies: [],
        message: failureMessage(err),
      };
    }
  }
}

export { expireClusterSources } from './clusterExpiry';

const SLOW_COMPUTE_MS = 1_000;

/** B940: the part of a build after its main read, to tell it from the reader's queue and SQL. */
function noteSlowCompute(intent: ReadIntent | undefined, elapsedMs: number, rows: number): void {
  if (elapsedMs < SLOW_COMPUTE_MS) return;
  const computeMs = Math.round(elapsedMs);
  console.warn(JSON.stringify({ event: 'vacancy-match-compute', ...intent, computeMs, rows }));
}

/** После стольких ответов «доступ ограничен» текст считается скрытым работодателем. */
const HIDDEN_TEXT_ANSWERS = 2;

/** Кластеров снятых hh-записей за такт: точечные записи, не обход всех кластеров. */
const EXPIRED_CLUSTER_BATCH = 50;
const HH_ID_PREFIX = 'src-hh-search:';
const LIVENESS_COUNT_CHUNK = 50;

function yieldTurn(): Promise<void> {
  return new Promise<void>((resolve) => setImmediate(resolve));
}

/** B886: досок в работе сразу. Замер 22.12: 16 списков по 1,7 МБ разом добавили процессу 160–190 МБ. */
const TEXT_FETCH_MAX_IN_FLIGHT = 8;

/** B891: досок за такт из env; пусто, не число или вне 1–16 — без значения (берётся число читалки). */
export function textFillPerTick(raw: string | undefined): { familyPerTick?: number } {
  const value = /^\d{1,2}$/u.test(raw ?? '') ? Number(raw) : NaN;
  return value >= 1 && value <= 16 ? { familyPerTick: value } : {};
}

/**
 * B891: стоянка цикла в последние 30 с обрывает запросы по таймауту; значение снимает монитор процесса.
 * B886: в своём потоке запросы от стоянки не зависят, и такт её не ждёт.
 */
function textFetchOptions(
  thread: TextFetchThread | undefined,
): Pick<
  ConstructorParameters<typeof WorkdayDescriptionBackfill>[0],
  'fetchDetail' | 'fetchSeries' | 'maxInFlight' | 'loopStallMs'
> {
  return thread
    ? {
        fetchDetail: thread.fetchDetail,
        fetchSeries: thread.fetchSeries,
        maxInFlight: TEXT_FETCH_MAX_IN_FLIGHT,
      }
    : { loopStallMs: () => recentEventLoopStallMs(30_000) };
}

/** B911: проверок пропавших из пачки за ход доски; пусто или не 0–50 — 25, ноль выключает. */
export function textConfirmPerTurn(raw: string | undefined): { confirmPerTurn: number } {
  const value = /^\d{1,2}$/u.test(raw ?? '') ? Number(raw) : NaN;
  return { confirmPerTurn: value <= 50 ? value : 25 };
}

/** B891: размер пачки списочного запроса (2–50); иное значение — по одной карточке. */
export function textBulkSize(raw: string | undefined): { bulkSize?: number } {
  const value = /^\d{1,2}$/u.test(raw ?? '') ? Number(raw) : NaN;
  return value >= 2 && value <= 50 ? { bulkSize: value } : {};
}
