import type { OpenAgeAdmission } from './atsOpenAge';
import type { ReadIntent } from './vacancyMatchReader';
import type { DatabaseSync } from 'node:sqlite';
import type { SelectionPlaces } from './selectionLiveness';
import type { ClusterSibling } from './clusterSiblingsQuery';
import type { UnclusteredPoolPage } from './unclusteredPoolPage';
import type { PlaceCountRow } from './conditionPlaceCounts';
import type { CatalogChip, ChipCounts } from './catalogChips';
import type { PruneControl } from './poolPruneBatches';
import type { UnifiedVacancy, VacancyCluster, VacancySourceConfig } from '../domain/unifiedVacancy';
import type { ClusterRepresentative, VacancyClusterLookup } from './vacancyDeduplicator';
import type { SourceObservations } from './sourceHealthVerdict';
import type { SalaryStats } from './catalogSalaryStats';
import type { SectionFacts } from './catalogSectionFacts';
import type { CandidateMatchProfile } from './vacancyMatcher';
import type { FunctionCode } from '../../shared/roleTaxonomy';
import type { IntakeRefusal } from './expiredPurgeCards';
import type { HostChallengePauses } from './hostChallengePause';
import type {
  ClusterProjection,
  FreshnessWindow,
  MatchCandidateQueryOptions,
  VacancyPoolPage,
  VacancyPoolQuery,
} from './vacancyPoolQuery';
import type {
  CatalogCursor,
  CatalogEntriesPage,
  CatalogEntriesQuery,
  CatalogEntryRow,
} from './vacancyCatalogProjection';
import type { RelistAnswers } from './feedRelisting';

export type { ClusterProjection, MatchCandidateQueryOptions };
export type { CatalogCursor, CatalogEntriesPage, CatalogEntriesQuery, CatalogEntryRow };

/** Двойник влит в `kept`: `goneIds` исчезают той же транзакцией, что пишет `kept`. */
export interface ClusterMerge {
  readonly kept: VacancyCluster;
  readonly goneIds: readonly string[];
}

/** Итоги каталога (B485): активные кластеры, конец сведения, время пересчёта. */
export interface CatalogTotalsRow {
  readonly clusters: number;
  readonly updatedAt: string;
  readonly computedAt: string;
}

export type SourceStateStamp = Pick<StoredSourceState, 'sourceId' | 'lastSyncAt' | 'lastStatus'>;

/** What a source's last reading recorded, kept apart from the source's config. */
export interface StoredSourceState {
  readonly sourceId: string;
  readonly lastSyncAt?: string;
  readonly lastStatus?: VacancySourceConfig['lastStatus'];
  readonly lastErrorMessage?: string;
  readonly itemsFoundTotal: number;
  readonly itemsActiveTotal: number;
  readonly syncRequestedAt?: string;
  readonly syncStartedAt?: string;
  /**
   * B643-5: чтение вернуло всю выдачу (не частичное). Только для записи —
   * отмечает `last_full_read_at` размещения и обратно не читается.
   */
  readonly fullRead?: boolean;
  /**
   * Что опросы установили про площадку. Живость считается по наблюдениям,
   * которые копятся днями, а процесс живёт часы: без записи на диск каждый
   * деплой объявлял бы любую площадку «ещё ни разу не опрошенной» (B200).
   */
  readonly observations?: SourceObservations;
}

/** Что снял `mergeSourceSlice`: по этим ссылкам записи покидают кластеры (B230). */
/** B763: что делать с каждой записанной порцией среза, пока срез ещё пишется. */
export interface SliceWriteOptions {
  /** B934: срез из буфера — дата чтения вместо даты записи. */
  readonly readAtMs?: number;
  /** B911: закрытую доску снимают целиком, не спрашивая карточки. */
  readonly absent?: 'remove';
  /** `unchanged` — записи без перезаписи (B901): сводить их заново незачем. */
  readonly onChunkWritten?: (
    changed: readonly UnifiedVacancy[],
    unchanged?: readonly UnifiedVacancy[],
  ) => Promise<void> | void;
}

export interface MergeSliceResult {
  readonly dropped: readonly VacancyLink[];
}

/** B886: что уже известно о вакансиях, которые площадка показала. */
export interface ListedCounts {
  readonly open: number;
  readonly buried: number;
  /** Вычищены раньше, а площадка открыла их заново. */
  readonly returned: number;
}

/** Ссылка объявления без остальной записи — всё, что нужно обходу живости. */
export interface VacancyLink {
  readonly id: string;
  readonly url: string;
}

/**
 * Storage behind the vacancy pool. Since B221 it is also where the pool is
 * read from: the engine keeps no copy in the heap, so memory follows the size
 * of a request rather than the size of the pool. Before that the store only
 * made the pool outlive the process (B164).
 */
export interface CatalogChipQuery {
  readonly listKey: string;
  readonly chip: CatalogChip;
  readonly limit: number;
  readonly after?: CatalogCursor;
}

export interface VacancyPoolStore {
  /** Непохороненные записи; с окном — только свежие (вход сведения кластеров). */
  loadVacancies(window?: FreshnessWindow): UnifiedVacancy[];
  /**
   * Вход сведения по одной записи: компактная проекция (`clusterProjectionOf`),
   * а не запись целиком — без подъёма среза и полных текстов в кучу.
   */
  iterateClusterInput(window: FreshnessWindow): IterableIterator<UnifiedVacancy>;
  /** Одна запись целиком, похороненная не отдаётся. */
  getVacancy(id: string): UnifiedVacancy | undefined;
  hasVacancy(id: string): boolean;
  /**
   * B861: сколько из переданных кластеров с какой валютой зарплаты. Отдельный запрос только к пулу:
   * ничего о пользователе в пул не пишется и через границу баз не соединяется.
   */
  salaryCurrenciesByClusterIds?(clusterIds: readonly string[]): Record<string, number>;
  countVacancies(window: FreshnessWindow): number;
  /** B649-4: тот же счёт в потоке со своим соединением readOnly. */
  countVacanciesInWorker?(window: FreshnessWindow): Promise<number>;
  countBySource(window: FreshnessWindow): ReadonlyMap<string, number>;
  /** Срез площадки как он лежит: сколько записей и сколько из них активных. */
  countSourceSlice(sourceId: string): { total: number; active: number };
  /** B761: тот же счёт; малый срез считается сразу, большой — в потоке чтения (синхронный держал цикл до 16 с). */
  /** B761: есть ли в срезе хоть одна живая запись — по индексу, без счёта всего среза. */
  sourceHasRows?(sourceId: string): boolean;
  countSourceSliceAsync?(sourceId: string): Promise<{ total: number; active: number }>;
  /** Все source_id, включая записи, которых нет в текущем registry (B235). */
  countAllSourceSlices?(): ReadonlyMap<string, { total: number; active: number }>;
  queryVacancies(query: VacancyPoolQuery): VacancyPoolPage;
  /** Свежие записи обхода hh по подстроке — рыночный срез консультанта (29.10). */
  queryStoredHhSampleAsync?(text: string, limit: number, nowMs?: number): Promise<UnifiedVacancy[]>;
  loadSourceLinks(sourceId: string): VacancyLink[];
  /** B994: тот же список в потоке чтения — у большой площадки это десятки тысяч строк. */
  loadSourceLinksAsync?(sourceId: string): Promise<VacancyLink[]>;
  /** B994: какие из этих вакансий источника сейчас живы. */
  liveAmong?(sourceId: string, vacancyIds: readonly string[]): ReadonlySet<string>;
  /**
   * Подвыборка записей для подбора кандидату (B221 срез 2).
   * Отбирает компактные проекции сразу из хранилища по целевым ролям, навыкам
   * и удалёнке, добирая до лимита свежими активными вакансиями.
   */
  queryMatchCandidates?(
    candidate: CandidateMatchProfile,
    options?: MatchCandidateQueryOptions,
  ): UnifiedVacancy[];
  /** File-backed matching runs outside the HTTP event loop. */
  queryMatchCandidatesAsync?(
    candidate: CandidateMatchProfile,
    options?: MatchCandidateQueryOptions,
  ): Promise<UnifiedVacancy[]>;
  /** B839: узкие строки без географии для чисел мест; `null` — целиком не прочитать. */
  queryPlaceRowsAsync?(
    candidate: CandidateMatchProfile,
    limit: number,
  ): Promise<PlaceCountRow[] | null>;
  /**
   * Режим подбора для этого кандидата (B267 S3): пусто — legacy. Вызывающая
   * сторона (движок) использует тот же результат и для запроса, и для
   * объяснения `roleMatch`, чтобы оба не разошлись по режиму.
   */
  resolveSemanticFunctions?(candidate: CandidateMatchProfile): readonly FunctionCode[];
  /**
   * Один шаг дочитывания колонок запросов у записей, сделанных до B221.
   * Возвращает, сколько строк обработано; ноль — дочитывать нечего. Пул в
   * памяти этого не знает: у него нечего дочитывать.
   */
  backfillStep?(chunk?: number): number;
  /** Шаг дочитывания по окну строк: каждый шаг ограничен и по чтению (B649-2). */
  /** B759: `from` — `rowid`, с которого продолжить; `cursor` — откуда следующее окно. */
  backfillWindowStep?(windowRows?: number, from?: number): { done: boolean; cursor?: number };
  /** Чистка, отпускающая цикл событий между транзакциями (B649-2). */
  pruneAsync?(knownSourceIds: readonly string[], control?: PruneControl): Promise<void>;
  pruneClusterKeysAsync?(control?: PruneControl): Promise<void>;
  /**
   * Дополняет срез площадки частичным чтением: прочитанное обновляется,
   * непрочитанное остаётся (B214). С `dropObservedBefore` снимает записи,
   * которых ни один тик не видел с начала полного перечисления (B219).
   */
  mergeSourceSlice(
    sourceId: string,
    vacancies: readonly UnifiedVacancy[],
    dropObservedBefore?: string,
  ): MergeSliceResult;
  /** Async bounded-write variants used by the maintenance worker (B230). */
  mergeSourceSliceAsync?(
    sourceId: string,
    vacancies: readonly UnifiedVacancy[],
    dropObservedBefore?: string,
    options?: SliceWriteOptions,
  ): Promise<MergeSliceResult>;
  /** B763: окно пула с записями без кластера; курсор живёт в хранилище. */
  readUnclusteredPoolPage?(chunk?: number, maxUnclustered?: number): UnclusteredPoolPage;
  /** Without ids — every stored state (start-up); with ids — only those (B736 admin page). */
  loadSourceStates(sourceIds?: readonly string[]): StoredSourceState[];
  /** B970: отметки последнего опроса по возрастанию id, без тяжёлых наблюдений. */
  loadSourceStateStamps?(afterId: string, limit: number): SourceStateStamp[];
  /** Only sources with a pending manual request: the 5 s worker poll (B641). */
  loadRequestedSourceSyncs?(): readonly {
    sourceId: string;
    syncRequestedAt: string;
    syncStartedAt?: string;
  }[];
  /** Queues an out-of-band source read for the maintenance process (B231). */
  requestSourceSync?(sourceId: string, requestedAt: string): void;
  /** Marks the same request as running without overwriting a newer request. */
  markSourceSyncStarted?(sourceId: string, requestedAt: string, startedAt: string): boolean;
  /** Clears a request only when it is still the request that was processed. */
  clearSourceSyncRequest?(sourceId: string, requestedAt: string): boolean;
  /** Swaps everything this source contributed for what it just returned. */
  replaceSourceSlice(sourceId: string, vacancies: readonly UnifiedVacancy[]): void;
  /** Соединение базы пула — для очередей, живущих рядом с ним. */
  transactionDatabase?(): DatabaseSync;
  /** Async bounded-write variant that yields between SQLite transactions. */
  replaceSourceSliceAsync?(
    sourceId: string,
    vacancies: readonly UnifiedVacancy[],
    options?: SliceWriteOptions,
  ): Promise<void>;
  saveSourceState(state: StoredSourceState): void;
  /**
   * Помечает снятые объявления датой смерти, оставляя их в базе. Возвращает,
   * сколько записей похоронено этим вызовом (B200 срез 2).
   */
  markExpired(vacancyIds: readonly string[], atIso: string): number;
  /** B817: puts buried vacancies back (the admin showed a link or company again). */
  reinstateExpired?(vacancyIds: readonly string[]): number;
  /** B642: ссылки записей этих источников, невиденных с `beforeMs`, давние первыми. */
  loadUnseenLinks?(sourceIds: readonly string[], beforeMs: number, limit: number): VacancyLink[];
  /**
   * B642: ссылка открылась — запись считается виденной в `nowMs`. С `seenBeforeMs` пишутся только
   * виденные раньше него (B911). Возвращает, сколько открытых записей отмечено.
   */
  markSeen?(vacancyIds: readonly string[], nowMs: number, seenBeforeMs?: number): number;
  /** B886: сколько показанных площадкой вакансий у нас открыто, закрыто и вычищено. */
  countListed?(vacancyIds: readonly string[]): ListedCounts;
  /** B886: кого из старых с неполной доски брать: лежащих и новых в пределах суточной порции. */
  admitOpenAge?(
    ids: readonly string[],
    portion: number,
    takeable?: ReadonlySet<string>,
  ): OpenAgeAdmission;
  /** B954: улов с форматом из пула, пока запись формата hh выключена. */
  holdWorkFormats?(vacancies: readonly UnifiedVacancy[]): UnifiedVacancy[];
  /** Drops rows of sources the registry no longer knows and rows not seen on a read board. */
  prune(knownSourceIds: readonly string[]): void;
  /**
   * Устойчивое хранение и инкрементальное обновление кластеров (B221 срез 3).
   */
  saveClusters(clusters: VacancyCluster[]): void;
  /** Слияния двойников: у каждого запись поглотившего и удаление поглощённых неделимы. */
  mergeClusters(merges: readonly ClusterMerge[]): void;
  /** Atomically replaces the persisted cluster snapshot, including an empty snapshot. */
  replaceClusters?(clusters: VacancyCluster[]): void;
  loadClusters(): VacancyCluster[];
  /** Bounded cluster page for public catalog reads; must not hydrate the pool. */
  loadClustersPage?(limit: number, offset?: number): VacancyCluster[];
  /** Ключи карточек, которых уже нет; сами карточки по возрасту не удаляются (B878). */
  pruneClusterKeys?(): void;
  upsertCluster(cluster: VacancyCluster): void;
  deleteCluster(clusterId: string): void;
  /** B996: карточки, закрытые для приёма. */
  forIntake?(batch: readonly UnifiedVacancy[]): readonly UnifiedVacancy[];
  /** B996: какие из карточек заведены из-за закрытия другой. */
  movedCards?(clusterIds: readonly string[]): ReadonlySet<string>;
  countClusters(): number;
  /** B901: есть ли хоть один кластер; `count(*)` по 460 тыс. строк на старте стоил 8 с. */
  hasClusters?(): boolean;
  /** B485: пересчёт итогов каталога — только процесс обслуживания. */
  recomputeCatalogTotals?(observedAt: string, computedAt?: string): CatalogTotalsRow;
  /** То же порциями с паузами: очередь обслуживания не стоит весь проход. */
  recomputeCatalogTotalsInSlices?(observedAt: string): Promise<CatalogTotalsRow>;
  /** B485: одна строка итогов по ключу; HTTP-путь, без vacancy_clusters. */
  readCatalogTotals?(): CatalogTotalsRow | undefined;
  /** B776: entries of the public catalog, one row by key; undefined until maintenance wrote it. */
  readCatalogEntriesTotal?(): number | undefined;
  /**
   * Сведение по ключам (B230): соседи партии из `vacancy_cluster_keys`,
   * резюмируемое заполнение ключей по старым кластерам и его готовность.
   */
  loadClustersByKeys?(lookups: readonly VacancyClusterLookup[]): VacancyCluster[];
  loadClusterRepresentatives?(lookups: readonly VacancyClusterLookup[]): ClusterRepresentative[];
  backfillClusterKeysStep?(chunk?: number): number;
  /** 01.11: записи с только что дочитанным текстом, потом проход по старым — для сведения. */
  nextClusterTextBatch?(limit?: number, scan?: number): UnifiedVacancy[];
  clusterKeysReady?(): boolean;
  /** Materialized public catalog (B229); absent while its bounded backfill runs. */
  loadCatalogEntriesPage?(query: CatalogEntriesQuery): CatalogEntriesPage;
  /** B891: из заданных карточек каталога (id кластеров) те, у которых нет текста. */
  catalogClustersWithoutText?(clusterIds: readonly string[]): ReadonlySet<string>;
  loadCatalogListings?(): Array<{
    place: string;
    placeLabel: string;
    role?: string;
    roleLabel?: string;
    path: string;
    count: number;
  }>;
  getCatalogEntry?(key: string): CatalogEntryRow | undefined;
  /** B569: salary facts of one public list, written by maintenance; a primary-key read. */
  getCatalogSalaryStats?(query: { place: string; role?: string }): SalaryStats | undefined;
  /** B889: top employers and format shares of one public list, written by maintenance. */
  getCatalogSectionFacts?(query: { place: string; role?: string }): SectionFacts | undefined;
  /** B574: chip counts of one list (`place`, `place|role`, `''` for the whole catalog). */
  getCatalogChipCounts?(listKey: string): ChipCounts;
  /** B574: one page of a chip list, read by key range from the maintenance tables. */
  loadCatalogChipPage?(query: CatalogChipQuery): CatalogEntriesPage;
  getCluster?(clusterId: string): VacancyCluster | undefined;
  /** Действующие кластеры одного работодателя — экран компании, по индексу ключей. */
  loadClustersByCompany?(companyName: string, limit: number): VacancyCluster[];
  /**
   * Запись независимо от того, снята ли она (B247 S5): нужна только чтобы
   * достать `externalId`/`sourceUrl` для поиска кластера по ключу `member`,
   * без данных наружу.
   */
  getVacancyIncludingExpired?(id: string): UnifiedVacancy | undefined;
  /** Когда запись сняли — дата для «Вакансия закрыта» (C5). */
  expiredAtOf?(id: string): string | undefined;
  /** B941: у карточки не осталось открытой записи. */
  isClosedCluster?(clusterId: string): boolean;
  /** B891: какие из названных записей сняты. */
  expiredAmong?(vacancyIds: readonly string[]): ReadonlySet<string>;
  /** B891: снятые из улова официальной ленты, чью страницу пора спросить. */
  relistCandidates?(vacancies: readonly UnifiedVacancy[]): readonly UnifiedVacancy[];
  /** B891: вернуть открывшиеся, остальные спросить позже. */
  settleRelisting?(answers: RelistAnswers): number;
  /** B878: что из улова не пишут: вычищенные, а на полном диске и новые. */
  refusedIntake?(vacancies: readonly UnifiedVacancy[]): IntakeRefusal;
  /** B973: вакансии этих записей показала другая доска того же узла (`markHoldersSeen`). */
  markHoldersSeen?(holderIds: readonly string[], seenMs: number): number;
  /** Точечный поиск сохранённого кластера по ключу `member` (B247 S5). */
  clusterIdForMemberKey?(key: string): string | undefined;
  /** B879: участники склеек записей `seeds` и сами записи `own` — одним чтением. */
  clusterSiblings?(seeds: readonly string[], own?: readonly string[]): ClusterSibling[];
  /** То же из потока чтения: подборка не держит цикл событий. */
  clusterSiblingsAsync?(seeds: readonly string[], intent?: ReadIntent): Promise<ClusterSibling[]>;
  catalogProjectionReady?(): boolean;
  /** One bounded maintenance tick; returns rows inspected. */
  backfillCatalogEntriesStep?(chunk?: number): number;
  /** Number of cluster rows still absent from the projection marker. */
  pendingCatalogEntries?(): number;
  /** Шаг очистки кластеров и карточек без единой записи пула (B535). */
  removeOrphanClustersStep?(chunk?: number): {
    inspected: number;
    removed: number;
    passFinished: boolean;
  };
  /** Подборка кандидата в голову очереди текста hh, по месту в подборке (01.11). */
  requestHhTextPriority?(vacancyIds: readonly string[], baseRank?: number, nowMs?: number): void;
  /** Голова очереди подборок: hh-записи, которым ещё нужен текст. */
  peekHhTextPriority?(limit: number): string[];
  dropHhTextPriority?(vacancyIds: readonly string[]): void;
  /** B791: подборки и открытые карточки первыми в дочитке площадок без текста в списке. */
  requestDetailTextPriority?(
    vacancyIds: readonly string[],
    baseRank?: number,
    nowMs?: number,
  ): void;
  peekDetailTextPriority?(
    sourceId: string,
    limit: number,
    excludeIds?: readonly string[],
  ): string[];
  /** B797: верх подборки в сверку живости и чтение очереди воркером обслуживания. */
  requestSelectionLiveness?(request: readonly string[] | SelectionPlaces, nowMs?: number): void;
  closedSelection?(): ReadonlySet<string>;
  /** B702: то же вне веб-потока, ответ живёт минуту. */
  closedSelectionAsync?(): Promise<ReadonlySet<string>>;
  selectionRecentlyChecked?(id: string, nowMs?: number): boolean;
  selectionRecentlyTried?(id: string, nowMs?: number): boolean;
  dueSelectionLiveness?(limit: number, nowMs?: number): string[];
  markSelectionLivenessTried?(vacancyId: string, nowMs?: number, retryInMs?: number): void;
  markSelectionLivenessChecked?(vacancyId: string, nowMs?: number): void;
  /** hh-записи без текста: каталог, потом пул, свежие первыми; курсор обхода (B535). */
  loadHhTextCandidates?(
    cursor: string | undefined,
    limit: number,
  ): { ids: string[]; cursor?: string };
  /** Позиция обхода текста hh между перезапусками воркера (02.11). */
  loadHhTextCursor?(): string | undefined;
  saveHhTextCursor?(cursor: string | undefined): void;
  /** Строки ролей кампаний: своя позиция, первая на каждом такте (04.11). */
  loadHhRoleTextCandidates?(
    position: string | undefined,
    limit: number,
  ): { ids: string[]; position: string };
  loadHhRoleTextPosition?(): string | undefined;
  saveHhRoleTextPosition?(position: string): void;
  /** Аккаунт удалён: его цель больше не ведёт очередь текста hh (04.11). */
  forgetHhTextRoleTarget?(candidateId: string): void;
  /** Снятые hh-записи снимают свой кластер; возвращает, сколько снято (02.11). */
  archiveExpiredHhClusters?(limit: number): number;
  /** Живые записи площадки без дочитанного текста, новые первыми (Workday, B535). */
  loadVacanciesWithoutFullText?(
    sourceId: string,
    limit: number,
    excludeIds: readonly string[],
  ): UnifiedVacancy[] | Promise<UnifiedVacancy[]>;
  /** Те из `ids` площадки, что живы и всё ещё без текста: по ключу, без обхода среза (B761). */
  reloadVacanciesWithoutFullText?(sourceId: string, ids: readonly string[]): UnifiedVacancy[];
  /** B891: хватает ли места на диске, чтобы дозаполнять тексты; неизвестно — хватает. */
  hasRoomForTextBackfill?(): boolean;
  /** B886: описания нет на самой площадке: из очереди до изменения записи или на 14 дней. */
  markTextAbsent?(vacancies: readonly UnifiedVacancy[]): void;
  /** B974: прочитанная страница оказалась списком; `true` — запись надо закрыть. */
  noteListPage?(page: { readonly id: string; readonly url: string }): boolean;
  /** B886: площадки, у которых есть записи в очереди на текст. */
  sourcesNeedingText?(): Promise<ReadonlySet<string>>;
  /** B901: есть ли у площадки записи в очереди на текст. */
  hasTextNeed?(sourceId: string): boolean;
  textFillGateState?(): {
    open: boolean;
    wal: boolean;
    room: boolean;
    walMb: number;
    moving?: boolean;
  };
  /** B891: площадки с открытой человеком карточкой без текста, запрошенной не раньше `sinceMs`. */
  sourcesWithDetailTextPriority?(sinceMs?: number): string[];
  /** B886: паузы хостов после проверки Cloudflare, пережившие перезапуск. */
  hostChallengePauses?(): HostChallengePauses;
  /** B886: площадка ответила окончательно, карточки уходят с первого места. */
  settleDetailTextPriority?(vacancyIds: readonly string[], nowMs?: number): void;
  /** B891: текст пришёл в пул — карточка возвращается в каталог и получает выжимку. */
  textArrived?(poolId: string): void;
  /** Bounded maintenance tick: enriches stored vacancies that have descriptions with management skills (B307). */
  backfillDescriptionSkillsStep?(chunk?: number): {
    inspected: number;
    updated: number;
    passFinished: boolean;
  };
}
