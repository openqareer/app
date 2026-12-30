import type { ClusterSibling } from './clusterSiblingsQuery';
import {
  lastWordFor,
  searchWords,
  titleMatches,
  titleQuery,
  unfinishedWord,
  type TitleQuery,
} from './catalogTitleSearch';
import { hhTextNeedsRead } from './hhStubText';
import { HH_FRESH_TEXT_RANK } from './hhTextPriorityTable';
import { isHhCutText } from './hhStubText';
import { hasDetailText } from './detailTextPriority';
import {
  confirmsLiveness,
  freshnessAnchorMs,
  holdsByOwnWalk,
  isConfirmingPlatform,
  NOT_SEEN_PRUNE_DAYS,
} from './poolLiveness';
import { closesByPageOnly } from './pageConfirmedRemoval';
import { sourceMemberKey, sourceMemberKeys } from './vacancyDeduplicator';

/** B642: запись доски работодателя, невиденная неделю, уборка снимает. */
function notSeenTooLong(vacancy: UnifiedVacancy): boolean {
  const { sourceId } = vacancy.provenance;
  if (!confirmsLiveness(sourceId) || closesByPageOnly(sourceId) || holdsByOwnWalk(sourceId)) {
    return false;
  }
  const seen = Date.parse(vacancy.provenance.observedAt);
  return Number.isFinite(seen) && seen < Date.now() - NOT_SEEN_PRUNE_DAYS * 24 * 60 * 60 * 1000;
}
import type { UnifiedVacancy, VacancyCluster } from '../domain/unifiedVacancy';
import type { CandidateMatchProfile } from './vacancyMatcher';
import { getCurrencyRates } from '../currency/cbrRates';
import { salaryMonthRub } from '../data/catalogEntryFacets';
import { workFormatOf } from '../../shared/workFormat';
import {
  clusterProjectionOf,
  DEFAULT_MATCH_CANDIDATE_LIMIT,
  extractMatchTerms,
  freshnessWindow,
  isWithin,
  pageOf,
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
import { catalogListings } from './vacancyCatalogFacets';
import { LISTING_CHIPS, RELOCATION_LIST_KEY, chipMatches, type ChipCounts } from './catalogChips';
import { HH_SEARCH_SOURCE_ID } from './hhSearchState';
import { mergeHhVacancySnapshot } from './hhVacancySnapshot';
import { isDetailTextSource } from './detailTextSources';
import { mergeWorkdaySnapshot } from './workdayDescriptions';
import { extractSkillsFromText } from '../connectors/telegramChannelParser';

interface StoredRow {
  readonly vacancy: UnifiedVacancy;
  /** Площадка, от чьего имени запись записана — как `source_id` в базе. */
  readonly sourceId: string;
  readonly expiredAt?: string;
}

/**
 * Пул в памяти для тестов и для процесса без базы. Отвечает на те же вопросы,
 * что и SQLite, по тем же правилам — тест паритета держит обе реализации
 * рядом (B221). Похороненная запись остаётся строкой с датой смерти, как в
 * базе, чтобы «снято» не превращалось в «никогда не видели» (B200 срез 2).
 */
function compareCandidates(a: UnifiedVacancy, b: UnifiedVacancy, preferRemote: boolean): number {
  if (preferRemote) {
    const remoteA = a.isRemote ? 1 : 0;
    const remoteB = b.isRemote ? 1 : 0;
    if (remoteB !== remoteA) return remoteB - remoteA;
  }
  const timeA = parseMs(a.publishedAt) ?? 0;
  const timeB = parseMs(b.publishedAt) ?? 0;
  if (timeB !== timeA) return timeB - timeA;
  return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
}

/** Поиск по названию в памяти: то же решение о последнем слове, что по ключам базы. */
function titleSearchOf(rows: readonly CatalogEntryRow[], { title, after }: CatalogEntriesQuery) {
  if (!title) return {};
  const word = unfinishedWord(title);
  const wholeCards = () => rows.filter((row) => searchWords(row.title).includes(word!)).length;
  const lastWord = after?.lastWord ?? (word ? lastWordFor(wholeCards()) : undefined);
  return { title: titleQuery(title, lastWord), lastWord };
}

/** Поля «Компания» и «Должность» поиска: работодатель целиком, в названии — все слова. */
function matchesText(
  entry: CatalogEntryRow,
  query: CatalogEntriesQuery,
  title: TitleQuery | undefined,
): boolean {
  const company = query.company?.trim().toLowerCase();
  return (
    (!company || entry.company.toLowerCase() === company) &&
    (!title || titleMatches(entry.title, title)) &&
    (!query.places || query.places.includes(entry.placeSlug ?? ''))
  );
}

export class MemoryVacancyPoolStore implements VacancyPoolStore {
  private rows: Map<string, StoredRow> = new Map();
  private states: Map<string, StoredSourceState> = new Map();
  private clusters: Map<string, VacancyCluster> = new Map();

  private *aliveRows(): IterableIterator<StoredRow> {
    for (const row of this.rows.values()) {
      if (row.expiredAt === undefined) yield row;
    }
  }

  private *alive(): IterableIterator<UnifiedVacancy> {
    for (const row of this.aliveRows()) yield row.vacancy;
  }

  loadVacancies(window?: FreshnessWindow): UnifiedVacancy[] {
    const alive = Array.from(this.alive());
    return window ? alive.filter((v) => isWithin(freshnessAnchorMs(v), window)) : alive;
  }

  *iterateClusterInput(window: FreshnessWindow): IterableIterator<UnifiedVacancy> {
    for (const vacancy of this.loadVacancies(window)) yield clusterProjectionOf(vacancy);
  }

  getVacancy(id: string): UnifiedVacancy | undefined {
    const row = this.rows.get(id);
    return row && row.expiredAt === undefined ? row.vacancy : undefined;
  }

  hasVacancy(id: string): boolean {
    return this.getVacancy(id) !== undefined;
  }

  /** Снятая запись не пропадает — нужна только для ключа `member` (B247 S5). */
  getVacancyIncludingExpired(id: string): UnifiedVacancy | undefined {
    return this.rows.get(id)?.vacancy;
  }

  /** Сохранённый кластер по ключу `member` (B247 S5). */
  clusterIdForMemberKey(key: string): string | undefined {
    for (const cluster of this.clusters.values()) {
      for (const source of cluster.sources) {
        if (sourceMemberKey(source) === key || source.sourceUrl === key) return cluster.id;
      }
    }
    return undefined;
  }

  clusterSiblings(seeds: readonly string[], own: readonly string[] = []): ClusterSibling[] {
    const pairs = new Map<string, readonly [string, string]>();
    const add = (seed: string, id: string) => pairs.set(`${seed}\n${id}`, [seed, id]);
    for (const cluster of this.clusters.values()) {
      const members = [...sourceMemberKeys(cluster.sources)].filter((key) => this.rows.has(key));
      for (const seed of seeds.filter((id) => members.includes(id))) {
        for (const id of members.filter((member) => member !== seed)) {
          add(seed, id);
          add(seed, seed);
        }
      }
    }
    for (const id of own) add(id, id);
    return [...pairs.values()].flatMap(([seed, id]) => {
      const row = this.rows.get(id);
      if (!row || row.expiredAt !== undefined || row.vacancy.status !== 'active') return [];
      const { title, company, location } = row.vacancy;
      return [{ seeds: [seed], id, title, company, location }];
    });
  }

  countVacancies(window: FreshnessWindow): number {
    return this.loadVacancies(window).length;
  }

  countBySource(window: FreshnessWindow): ReadonlyMap<string, number> {
    const counts = new Map<string, number>();
    for (const row of this.aliveRows()) {
      if (!isWithin(freshnessAnchorMs(row.vacancy), window)) continue;
      counts.set(row.sourceId, (counts.get(row.sourceId) ?? 0) + 1);
    }
    return counts;
  }

  countSourceSlice(sourceId: string): { total: number; active: number } {
    let total = 0;
    let active = 0;
    for (const row of this.aliveRows()) {
      if (row.sourceId !== sourceId) continue;
      total += 1;
      if (row.vacancy.status === 'active') active += 1;
    }
    return { total, active };
  }

  countAllSourceSlices(): ReadonlyMap<string, { total: number; active: number }> {
    const counts = new Map<string, { total: number; active: number }>();
    for (const row of this.rows.values()) {
      const current = counts.get(row.sourceId) ?? { total: 0, active: 0 };
      current.total += 1;
      if (row.expiredAt === undefined) current.active += 1;
      counts.set(row.sourceId, current);
    }
    return counts;
  }

  queryVacancies(query: VacancyPoolQuery): VacancyPoolPage {
    const rows = Array.from(this.aliveRows()).filter(
      (row) => !query.sourceIds || query.sourceIds.includes(row.sourceId),
    );
    return pageOf(
      rows.map((row) => row.vacancy),
      { ...query, sourceIds: undefined },
    );
  }

  queryMatchCandidates(
    candidate: CandidateMatchProfile,
    options?: MatchCandidateQueryOptions,
  ): UnifiedVacancy[] {
    const limit = options?.limit ?? DEFAULT_MATCH_CANDIDATE_LIMIT;
    if (limit <= 0) return [];
    const window = freshnessWindow(options?.nowMs);
    const preferRemote = Boolean(candidate.preferredRemote);
    const terms = extractMatchTerms(candidate);

    const activeRows = Array.from(this.aliveRows()).filter(
      (row) => row.vacancy.status === 'active' && isWithin(freshnessAnchorMs(row.vacancy), window),
    );

    const results: UnifiedVacancy[] = [];
    const seenIds = new Set<string>();

    if (terms.length > 0) {
      const matched = activeRows.filter((row) => {
        const text = searchTextOf(row.vacancy);
        return terms.some((term) => text.includes(term));
      });
      matched.sort((a, b) => compareCandidates(a.vacancy, b.vacancy, preferRemote));
      for (const row of matched.slice(0, limit)) {
        results.push(clusterProjectionOf(row.vacancy));
        seenIds.add(row.vacancy.id);
      }
    }

    if (results.length < limit) {
      const remaining = activeRows.filter((row) => !seenIds.has(row.vacancy.id));
      remaining.sort((a, b) => compareCandidates(a.vacancy, b.vacancy, preferRemote));
      for (const row of remaining.slice(0, limit - results.length)) {
        results.push(clusterProjectionOf(row.vacancy));
        seenIds.add(row.vacancy.id);
      }
    }

    return results;
  }

  loadSourceLinks(sourceId: string): VacancyLink[] {
    return Array.from(this.aliveRows())
      .filter((row) => row.sourceId === sourceId)
      .map((row) => ({ id: row.vacancy.id, url: row.vacancy.url }));
  }

  loadSourceStateStamps(afterId: string, limit: number): SourceStateStamp[] {
    return this.loadSourceStates()
      .filter((state) => state.sourceId > afterId)
      .sort((left, right) => (left.sourceId < right.sourceId ? -1 : 1))
      .slice(0, limit)
      .map(({ sourceId, lastSyncAt, lastStatus }) => ({
        sourceId,
        ...(lastSyncAt ? { lastSyncAt } : {}),
        ...(lastStatus ? { lastStatus } : {}),
      }));
  }

  loadSourceStates(sourceIds?: readonly string[]): StoredSourceState[] {
    if (!sourceIds) return Array.from(this.states.values());
    return sourceIds.flatMap((id) => {
      const state = this.states.get(id);
      return state ? [state] : [];
    });
  }

  saveSourceState(written: StoredSourceState): void {
    // `fullRead` — только для записи (B643-5), обратно не читается.
    const { fullRead: _fullRead, ...state } = written;
    const current = this.states.get(state.sourceId);
    const requestedAt = [current?.syncRequestedAt, state.syncRequestedAt]
      .filter((value): value is string => typeof value === 'string')
      .sort()
      .at(-1);
    this.states.set(state.sourceId, {
      ...state,
      ...(requestedAt ? { syncRequestedAt: requestedAt } : {}),
      ...(current?.syncRequestedAt &&
      requestedAt === current.syncRequestedAt &&
      current.syncStartedAt
        ? { syncStartedAt: current.syncStartedAt }
        : state.syncStartedAt
          ? { syncStartedAt: state.syncStartedAt }
          : {}),
    });
  }

  requestSourceSync(sourceId: string, requestedAt: string): void {
    const current = this.states.get(sourceId);
    this.states.set(sourceId, {
      sourceId,
      itemsFoundTotal: current?.itemsFoundTotal ?? 0,
      itemsActiveTotal: current?.itemsActiveTotal ?? 0,
      ...(current ?? {}),
      syncRequestedAt:
        !current?.syncRequestedAt || current.syncRequestedAt < requestedAt
          ? requestedAt
          : current.syncRequestedAt,
    });
  }

  markSourceSyncStarted(sourceId: string, requestedAt: string, startedAt: string): boolean {
    const current = this.states.get(sourceId);
    if (!current || current.syncRequestedAt !== requestedAt) return false;
    this.states.set(sourceId, { ...current, syncStartedAt: startedAt });
    return true;
  }

  clearSourceSyncRequest(sourceId: string, requestedAt: string): boolean {
    const current = this.states.get(sourceId);
    if (!current || current.syncRequestedAt !== requestedAt) return false;
    const { syncRequestedAt: _requestedAt, syncStartedAt: _startedAt, ...rest } = current;
    this.states.set(sourceId, rest);
    return true;
  }

  /** Как в базе: обновляется запись, но не дата смерти. */
  private upsert(sourceId: string, vacancy: UnifiedVacancy): void {
    const existing = this.rows.get(vacancy.id);
    const previous = existing?.sourceId === sourceId ? existing.vacancy : undefined;
    this.rows.set(vacancy.id, {
      vacancy: !previous
        ? vacancy
        : sourceId === HH_SEARCH_SOURCE_ID
          ? mergeHhVacancySnapshot(previous, vacancy)
          : isDetailTextSource(sourceId)
            ? mergeWorkdaySnapshot(previous, vacancy)
            : vacancy,
      sourceId,
      ...(existing?.expiredAt ? { expiredAt: existing.expiredAt } : {}),
    });
  }

  replaceSourceSlice(sourceId: string, vacancies: readonly UnifiedVacancy[]): void {
    const incomingIds = new Set(vacancies.map((vacancy) => vacancy.id));
    for (const [id, row] of this.rows) {
      if (row.expiredAt === undefined && row.sourceId === sourceId && !incomingIds.has(id)) {
        this.rows.delete(id);
      }
    }
    for (const vacancy of vacancies) this.upsert(sourceId, vacancy);
  }

  mergeSourceSlice(
    sourceId: string,
    vacancies: readonly UnifiedVacancy[],
    dropObservedBefore?: string,
  ): MergeSliceResult {
    const fresh = vacancies.filter(({ id, fullDescription }) => {
      return !this.rows.has(id) && !fullDescription?.trim();
    });
    for (const vacancy of vacancies) this.upsert(sourceId, vacancy);
    // Как в базе: новая карточка hh без текста сразу в голове очереди (B886).
    this.requestHhTextPriority(
      fresh.map(({ id }) => id),
      HH_FRESH_TEXT_RANK,
    );
    const dropBeforeMs = parseMs(dropObservedBefore);
    const dropped: VacancyLink[] = [];
    if (dropBeforeMs === undefined) return { dropped };
    for (const [id, row] of this.rows) {
      if (row.expiredAt !== undefined || row.sourceId !== sourceId) continue;
      const observedMs = parseMs(row.vacancy.provenance.observedAt);
      if (observedMs === undefined || observedMs < dropBeforeMs) {
        dropped.push({ id, url: row.vacancy.url });
        this.rows.delete(id);
      }
    }
    return { dropped };
  }

  countListed(vacancyIds: readonly string[]): ListedCounts {
    const rows = vacancyIds.flatMap((id) => this.rows.get(id) ?? []);
    const buried = rows.filter((row) => row.expiredAt !== undefined).length;
    return { open: rows.length - buried, buried, returned: 0 };
  }

  markExpired(vacancyIds: readonly string[], atIso: string): number {
    let buried = 0;
    for (const id of vacancyIds) {
      const row = this.rows.get(id);
      if (!row || row.expiredAt !== undefined) continue;
      this.rows.set(id, { ...row, expiredAt: atIso });
      buried += 1;
    }
    return buried;
  }

  prune(knownSourceIds: readonly string[]): void {
    // Как в SQLite: пустой или неполный реестр значит «источники не
    // загрузились», а не «всё чужое». По возрасту публикации не чистим (B941).
    const known = new Set(knownSourceIds);
    const retained = [...this.states.keys()].filter(
      (id) => !known.has(id) && closesByPageOnly(id),
    ).length;
    const dropUnknown =
      knownSourceIds.length > 0 && knownSourceIds.length >= (this.states.size - retained) * 0.98;
    const unknown = (id: string): boolean => dropUnknown && !known.has(id) && !closesByPageOnly(id);
    for (const [id, row] of this.rows) {
      const gone = !isConfirmingPlatform(row.sourceId) && notSeenTooLong(row.vacancy);
      if (gone || unknown(row.sourceId)) {
        this.rows.delete(id);
      }
    }
    for (const sourceId of this.states.keys()) {
      if (unknown(sourceId)) this.states.delete(sourceId);
    }
  }

  saveClusters(clusters: VacancyCluster[]): void {
    for (const cluster of clusters) {
      this.clusters.set(cluster.id, cluster);
    }
  }

  mergeClusters(merges: readonly ClusterMerge[]): void {
    for (const { kept, goneIds } of merges) {
      this.clusters.set(kept.id, kept);
      for (const id of goneIds) this.clusters.delete(id);
    }
  }

  replaceClusters(clusters: VacancyCluster[]): void {
    this.clusters.clear();
    this.saveClusters(clusters);
  }

  loadClusters(): VacancyCluster[] {
    return Array.from(this.clusters.values());
  }

  private orphanCursor = 0;

  /** Как в базе: кластер без единой записи пула уходит вместе с карточкой (B535). */
  removeOrphanClustersStep(chunk = 500): {
    inspected: number;
    removed: number;
    passFinished: boolean;
  } {
    const page = [...this.clusters.values()].slice(this.orphanCursor, this.orphanCursor + chunk);
    if (page.length === 0) {
      this.orphanCursor = 0;
      return { inspected: 0, removed: 0, passFinished: true };
    }
    const orphans = page.filter((cluster) => {
      const ids = new Set([cluster.id.replace(/^cluster-/u, '')]);
      for (const source of cluster.sources) {
        if (source.externalId) ids.add(`${source.sourceId}:${source.externalId}`);
        if (source.sourceUrl) ids.add(`${source.sourceId}:${source.sourceUrl}`);
      }
      const records = [...ids].flatMap((id) => this.rows.get(id) ?? []);
      if (records.length === 0) return true;
      // B752: у кластера без источников от основателя осталась только снятая запись.
      return cluster.sources.length === 0 && records.every((row) => row.expiredAt !== undefined);
    });
    for (const cluster of orphans) this.clusters.delete(cluster.id);
    this.orphanCursor += page.length - orphans.length;
    return { inspected: page.length, removed: orphans.length, passFinished: false };
  }

  /** Ключей карточек в памяти нет. */
  pruneClusterKeys(): void {}

  upsertCluster(cluster: VacancyCluster): void {
    this.clusters.set(cluster.id, cluster);
  }

  deleteCluster(clusterId: string): void {
    this.clusters.delete(clusterId);
  }

  hasClusters(): boolean {
    return this.countClusters() > 0;
  }

  countClusters(): number {
    return this.clusters.size;
  }

  private catalogTotalsRow?: CatalogTotalsRow;

  recomputeCatalogTotals(
    observedAt: string,
    computedAt = new Date().toISOString(),
  ): CatalogTotalsRow {
    const clusters = Array.from(this.clusters.values()).filter(
      (cluster) => cluster.status === 'active',
    ).length;
    this.catalogTotalsRow = { clusters, updatedAt: observedAt, computedAt };
    return this.catalogTotalsRow;
  }

  readCatalogTotals(): CatalogTotalsRow | undefined {
    return this.catalogTotalsRow;
  }

  loadCatalogEntriesPage(query: CatalogEntriesQuery): CatalogEntriesPage {
    const all = Array.from(this.clusters.values())
      .filter((cluster) => cluster.status === 'active')
      .map((cluster) => catalogEntryRowOfCluster(cluster))
      .filter((entry): entry is CatalogEntryRow => entry !== null);
    const { title, lastWord } = titleSearchOf(all, query);
    const rows = all
      .filter((entry) => !query.place || entry.placeSlug === query.place)
      .filter((entry) => !query.role || entry.roleSlug === query.role)
      .filter((entry) => !query.ruSalaried || isRussianSalaried(entry))
      .filter((entry) => !query.format || workFormatOf(entry) === query.format)
      .filter((entry) => matchesText(entry, query, title))
      .filter(
        (entry) =>
          query.salaryFrom === undefined ||
          (salaryMonthRub(entry.salaryLabel, getCurrencyRates()) ?? -1) >= query.salaryFrom,
      )
      .sort(
        (a, b) =>
          (parseMs(b.publishedAt) ?? 0) - (parseMs(a.publishedAt) ?? 0) ||
          a.key.localeCompare(b.key),
      );
    const total = rows.length;
    const after = query.after;
    const filtered = after
      ? rows.filter((entry) => {
          const publishedMs = parseMs(entry.publishedAt) ?? 0;
          return (
            publishedMs < after.publishedMs ||
            (publishedMs === after.publishedMs && entry.key > after.key)
          );
        })
      : rows;
    const limit = Math.max(1, Math.min(Math.trunc(query.limit), 50_000));
    const selected = filtered.slice(0, limit);
    return {
      items: selected,
      total,
      ...(filtered.length > limit && selected.length > 0
        ? {
            nextCursor: {
              publishedMs: parseMs(selected[selected.length - 1]!.publishedAt) ?? 0,
              key: selected[selected.length - 1]!.key,
              ...(lastWord ? { lastWord } : {}),
            },
          }
        : {}),
    };
  }

  /** B574: the chips of one list, decided in memory by the same rule as maintenance. */
  private chipEntries(listKey: string, chip: CatalogChipQuery['chip']): CatalogEntryRow[] {
    const now = Date.now();
    return this.loadCatalogEntriesPage({ limit: 50_000 }).items.filter((entry) => {
      const inList =
        listKey === RELOCATION_LIST_KEY ||
        entry.placeSlug === listKey ||
        `${entry.placeSlug}|${entry.roleSlug}` === listKey;
      return (
        inList &&
        chipMatches(
          chip,
          {
            ...entry,
            salaryLabel: entry.salaryLabel,
            publishedMs: parseMs(entry.publishedAt) ?? 0,
          },
          now,
        )
      );
    });
  }

  getCatalogChipCounts(listKey: string): ChipCounts {
    const chips =
      listKey === RELOCATION_LIST_KEY ? (['relocation'] as const) : LISTING_CHIPS.map((c) => c.id);
    return Object.fromEntries(
      chips
        .map((chip) => [chip, this.chipEntries(listKey, chip).length] as const)
        .filter(([, count]) => count > 0),
    );
  }

  loadCatalogChipPage(query: CatalogChipQuery): CatalogEntriesPage {
    const rows = this.chipEntries(query.listKey, query.chip);
    const after = query.after;
    const rest = after
      ? rows.filter((entry) => {
          const publishedMs = parseMs(entry.publishedAt) ?? 0;
          return (
            publishedMs < after.publishedMs ||
            (publishedMs === after.publishedMs && entry.key > after.key)
          );
        })
      : rows;
    const selected = rest.slice(0, query.limit);
    const last = selected.at(-1);
    return {
      items: selected,
      total: rows.length,
      ...(rest.length > query.limit && last
        ? { nextCursor: { publishedMs: parseMs(last.publishedAt) ?? 0, key: last.key } }
        : {}),
    };
  }

  loadCatalogListings() {
    return catalogListings(
      Array.from(this.clusters.values())
        .filter((cluster) => cluster.status === 'active')
        .map((cluster) => catalogEntryRowOfCluster(cluster))
        .filter((entry): entry is CatalogEntryRow => entry !== null),
    );
  }

  getCatalogEntry(key: string): CatalogEntryRow | undefined {
    for (const cluster of this.clusters.values()) {
      const entry = catalogEntryRowOfCluster(cluster);
      if (entry?.status === 'active' && entry.key === key) return entry;
    }
    return undefined;
  }

  getCluster(clusterId: string): VacancyCluster | undefined {
    return this.clusters.get(clusterId);
  }

  catalogProjectionReady(): boolean {
    return true;
  }

  backfillCatalogEntriesStep(): number {
    return 0;
  }

  pendingCatalogEntries(): number {
    return 0;
  }

  private hhTextPriority = new Map<string, number>();

  /** Как в базе: подборка кандидата в голову очереди текста hh (01.11). */
  requestHhTextPriority(vacancyIds: readonly string[], baseRank = 0): void {
    const next = new Map(this.hhTextPriority);
    vacancyIds
      .filter((id) => id.startsWith(`${HH_SEARCH_SOURCE_ID}:`))
      .forEach((id, index) => {
        const rank = baseRank + index;
        next.set(id, Math.min(next.get(id) ?? rank, rank));
      });
    this.hhTextPriority = next;
  }

  peekHhTextPriority(limit: number): string[] {
    const ordered = [...this.hhTextPriority.entries()].sort((a, b) => a[1] - b[1]);
    const needs = (id: string) => {
      const row = this.rows.get(id);
      return Boolean(row && row.expiredAt === undefined && hhTextNeedsRead(row.vacancy));
    };
    this.dropHhTextPriority(ordered.filter(([id]) => !needs(id)).map(([id]) => id));
    return ordered
      .filter(([id]) => needs(id))
      .slice(0, Math.max(1, Math.trunc(limit)))
      .map(([id]) => id);
  }

  dropHhTextPriority(vacancyIds: readonly string[]): void {
    const next = new Map(this.hhTextPriority);
    vacancyIds.forEach((id) => next.delete(id));
    this.hhTextPriority = next;
  }

  private detailTextPriority: ReadonlyMap<string, number> = new Map();

  /** Как в базе: подборки первыми в дочитке площадок без текста в списке (B791). */
  requestDetailTextPriority(vacancyIds: readonly string[], baseRank = 0): void {
    const next = new Map(this.detailTextPriority);
    vacancyIds.filter(hasDetailText).forEach((id, index) => {
      const rank = baseRank + index;
      next.set(id, Math.min(next.get(id) ?? rank, rank));
    });
    this.detailTextPriority = next;
  }

  peekDetailTextPriority(
    sourceId: string,
    limit: number,
    excludeIds: readonly string[] = [],
  ): string[] {
    const excluded = new Set(excludeIds);
    const needs = (id: string) => {
      const row = this.rows.get(id);
      return Boolean(
        row?.sourceId === sourceId &&
        row.expiredAt === undefined &&
        !row.vacancy.fullDescription?.trim(),
      );
    };
    return [...this.detailTextPriority]
      .sort((a, b) => a[1] - b[1])
      .map(([id]) => id)
      .filter((id) => !excluded.has(id) && needs(id))
      .slice(0, limit);
  }

  /** Как в базе, без каталога: живые hh-записи без текста, свежие первыми (B535). */
  loadHhTextCandidates(
    cursor: string | undefined,
    limit: number,
  ): { ids: string[]; cursor?: string } {
    const ordered = [...this.rows.values()]
      .filter(
        (row) =>
          row.sourceId === HH_SEARCH_SOURCE_ID &&
          row.expiredAt === undefined &&
          (!row.vacancy.fullDescription?.trim() ||
            (!row.vacancy.descriptionShort && isHhCutText(row.vacancy.fullDescription))),
      )
      .sort((a, b) => Date.parse(b.vacancy.publishedAt) - Date.parse(a.vacancy.publishedAt));
    const offset = Number(cursor ?? 0) || 0;
    const ids = ordered
      .slice(offset, offset + Math.max(1, Math.trunc(limit)))
      .map((row) => row.vacancy.id);
    const next = offset + ids.length;
    return { ids, ...(next < ordered.length ? { cursor: String(next) } : {}) };
  }

  /** Как в базе: живые записи площадки без дочитанного текста, новые первыми (B535). */
  loadVacanciesWithoutFullText(
    sourceId: string,
    limit: number,
    excludeIds: readonly string[],
  ): UnifiedVacancy[] {
    const excluded = new Set(excludeIds);
    return [...this.rows.values()]
      .reverse()
      .filter(
        (row) =>
          row.sourceId === sourceId &&
          row.expiredAt === undefined &&
          !excluded.has(row.vacancy.id) &&
          !row.vacancy.fullDescription?.trim(),
      )
      .slice(0, Math.max(1, Math.trunc(limit)))
      .map((row) => row.vacancy);
  }

  reloadVacanciesWithoutFullText(sourceId: string, ids: readonly string[]): UnifiedVacancy[] {
    const wanted = new Set(ids);
    return this.loadVacanciesWithoutFullText(sourceId, Number.MAX_SAFE_INTEGER, []).filter(
      (vacancy) => wanted.has(vacancy.id),
    );
  }

  backfillDescriptionSkillsStep(chunk = 100): {
    inspected: number;
    updated: number;
    passFinished: boolean;
  } {
    let inspected = 0;
    let updated = 0;
    const entries = Array.from(this.rows.entries());
    for (const [id, row] of entries) {
      if (row.expiredAt) continue;
      const v = row.vacancy;
      const desc = v.fullDescription ?? v.description;
      if (desc && (v.requiredSkills?.length ?? 0) === 0) {
        inspected += 1;
        const newSkills = extractSkillsFromText(desc);
        if (newSkills.length > 0) {
          this.rows.set(id, { ...row, vacancy: { ...v, requiredSkills: newSkills } });
          updated += 1;
        }
        if (inspected >= chunk) return { inspected, updated, passFinished: false };
      }
    }
    return { inspected, updated, passFinished: true };
  }
}

/** B889: начало русского списка — зарплата названа, в названии кириллица. */
function isRussianSalaried(entry: CatalogEntryRow): boolean {
  return Boolean(entry.salaryLabel) && /[А-Яа-яЁё]/u.test(entry.title);
}
