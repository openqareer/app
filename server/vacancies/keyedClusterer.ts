import type { UnifiedVacancy, VacancyCluster } from '../domain/unifiedVacancy';
import { withRemainingSources } from './clusterExpiry';
import { reportCardGrowth } from './cardGrowth';
import {
  SameWorkIntake,
  type IntakeVerdict,
  type RecordJudge,
  type SameWorkGate,
} from './sameWorkIntake';
import type { ClusterMerge } from './vacancyPoolStore';
import {
  absorbCluster,
  ClusterIndex,
  createClusterFromVacancy,
  findDuplicate,
  isSameByIdentity,
  legacyMemberKeyOf,
  memberKeysOf,
  mergeVacancyIntoCluster,
  prepareCluster,
  prepareVacancy,
  sourceMemberKey,
  vacancyClusterLookup,
  type ClusterRepresentative,
  type PreparedVacancy,
  type VacancyClusterLookup,
  type VacancyMemberRef,
} from './vacancyDeduplicator';

/** Что сведению по ключам нужно от хранилища — и ничего сверх этого. */
export interface KeyedClusterStore {
  loadClusterRepresentatives(lookups: readonly VacancyClusterLookup[]): ClusterRepresentative[];
  loadClustersByKeys(lookups: readonly VacancyClusterLookup[]): VacancyCluster[];
  getCluster(clusterId: string): VacancyCluster | undefined;
  saveClusters(clusters: VacancyCluster[]): void;
  mergeClusters(merges: readonly ClusterMerge[]): void;
  deleteCluster(clusterId: string): void;
  /** B996: что из партии сводится, пока есть карточки, закрытые для приёма. */
  forIntake?(batch: readonly UnifiedVacancy[]): readonly UnifiedVacancy[];
  /** B988: правило «та же работа»; нет — сводит похожее название. */
  readonly sameWork?: SameWorkGate;
}

export interface KeyedClusterResult {
  readonly updated: number;
  readonly created: number;
  /** Сколько кластеров-двойников по тексту влито в старшие (01.11). */
  readonly absorbed?: number;
  /** Сколько кандидатов хранилище отдало партии — для журнала и замеров. */
  readonly candidates: number;
}

/**
 * Сводит партию новых записей с кластерами, которые задели их ключи (B230).
 *
 * Полная пересборка берёт в кучу весь пул и все кластеры — на проде это
 * гигабайты. Здесь кандидаты приходят представителями, собранными из строк
 * `vacancy_cluster_keys` (без JSON), сравнение идёт теми же правилами, что и
 * в `IncrementalClusterBuilder`, а целиком читается только кластер, с которым
 * запись совпала. В куче — партия, представители её соседей и совпавшие
 * кластеры.
 */
export function clusterBatchByKeys(
  store: KeyedClusterStore,
  incoming: readonly UnifiedVacancy[],
  options: { readonly textArrived?: boolean } = {},
): KeyedClusterResult {
  const batch = store.forIntake?.(incoming) ?? incoming;
  if (batch.length === 0) return { updated: 0, created: 0, candidates: 0 };
  const representatives = store.loadClusterRepresentatives(batch.map(vacancyClusterLookup));
  const session = new KeyedSession(store, representatives, options.textArrived);
  for (const vacancy of batch) session.add(vacancy);
  return session.flush(batch.length);
}

/** Одна партия: индекс кандидатов, совпавшие кластеры и новые — до записи. */
class KeyedSession {
  private readonly index = new ClusterIndex();
  private readonly prepared: PreparedVacancy[] = [];
  private readonly clusterIds: string[] = [];
  private readonly byMember = new Map<string, number>();
  /** Ключи старых представителей: голый внешний id бывает у нескольких кластеров (B752, 1 063 на проде). */
  private readonly byLegacy = new Map<string, number[]>();
  private readonly loaded = new Map<number, VacancyCluster>();
  /** Записей в карточке до этой партии: сигнал о росте (B996). */
  private readonly sizeBefore = new Map<number, number>();
  private readonly updated = new Set<number>();
  private readonly created: VacancyCluster[] = [];
  /** Поглощённая позиция → кто её поглотил. */
  private readonly absorbed = new Map<number, number>();
  private readonly candidates: number;
  private readonly sameWork: SameWorkIntake | undefined;

  constructor(
    private readonly store: KeyedClusterStore,
    representatives: readonly ClusterRepresentative[],
    private readonly textArrived = false,
  ) {
    this.sameWork = store.sameWork && new SameWorkIntake(store.sameWork);
    this.candidates = representatives.length;
    for (const representative of representatives) {
      const position = this.register(representative.clusterId, representative.prepared);
      for (const member of representative.members) {
        this.byMember.set(member, position);
        this.byLegacy.set(member, [...(this.byLegacy.get(member) ?? []), position]);
      }
    }
  }

  add(vacancy: UnifiedVacancy): void {
    const position = this.findPosition(vacancy);
    if (position === undefined) {
      const cluster = createClusterFromVacancy(vacancy);
      const created = this.register(cluster.id, prepareCluster(cluster));
      this.loaded.set(created, cluster);
      this.created.push(cluster);
      for (const member of memberKeysOf(vacancy)) this.byMember.set(member, created);
      this.absorbTextTwins(created);
      return;
    }
    const cluster = this.clusterAt(position);
    if (!cluster) return;
    mergeVacancyIntoCluster(cluster, vacancy);
    this.sameWork?.forget(cluster.id);
    const representative = prepareCluster(cluster);
    this.prepared[position] = representative;
    this.index.add(position, representative);
    for (const member of memberKeysOf(vacancy)) this.byMember.set(member, position);
    if (!this.created.includes(cluster)) this.updated.add(position);
    this.absorbTextTwins(position);
    if (this.textArrived) this.joinOwnWork(position, vacancy);
  }

  /**
   * B988: без текста запись получила свою карточку. Текст пришёл — карточка из одной этой записи
   * уходит к той, где та же работа. Карточки с другими записями не двигаются.
   */
  private joinOwnWork(position: number, vacancy: UnifiedVacancy): void {
    const cluster = this.clusterAt(position);
    if (!this.sameWork?.isOn || this.absorbed.has(position) || cluster?.sources.length !== 1)
      return;
    const prepared = this.prepared[position]!;
    const judge = this.sameWork.judge(vacancy, prepared);
    const target = findDuplicate(
      prepared,
      this.index.candidates(prepared).filter((other) => other !== position),
      (other) => this.livePrepared(other),
      (other, card) => this.askCard(judge, other, card) === 'same',
    );
    if (target === undefined) {
      if (judge.isLimited()) this.sameWork.settle(vacancy.id, cluster.id, 'limit');
      return;
    }
    this.sameWork.settleJoined(cluster.id, this.clusterIds[target]!);
    this.absorbInto(target, [position]);
  }

  /**
   * Кластеры с тем же текстовым отпечатком сливаются в старший (01.11): у
   * повторного наблюдения запись идёт в свой кластер по членству, и без этого
   * шага дочитанный текст hh никогда не встретил бы двойника.
   */
  private absorbTextTwins(position: number): void {
    const textKey = this.prepared[position]!.textKey;
    if (!textKey) return;
    const twins = this.index
      .candidates(this.prepared[position]!)
      .filter((other) => !this.absorbed.has(other) && this.prepared[other]!.textKey === textKey);
    if (twins.length < 2) return;
    const [target, ...rest] = twins;
    this.absorbInto(target!, rest);
  }

  private absorbInto(target: number, rest: readonly number[]): void {
    const kept = this.clusterAt(target);
    if (!kept) return;
    for (const other of rest) {
      const twin = this.clusterAt(other);
      if (!twin) continue;
      absorbCluster(kept, twin);
      this.absorbed.set(other, target);
      this.updated.delete(other);
      for (const [member, at] of this.byMember) if (at === other) this.byMember.set(member, target);
    }
    this.sameWork?.forget(kept.id);
    const representative = prepareCluster(kept);
    this.prepared[target] = representative;
    this.index.add(target, representative);
    if (!this.created.includes(kept)) this.updated.add(target);
  }

  flush(records: number): KeyedClusterResult {
    this.sameWork?.report(records);
    const gone = new Set(
      Array.from(this.absorbed.keys(), (position) => this.clusterIds[position]!),
    );
    const createdIds = new Set(this.created.map((cluster) => cluster.id));
    const merges = this.mergesOf(createdIds);
    const merged = new Set(merges.map((merge) => merge.kept.id));
    const affected = [
      ...Array.from(this.updated, (position) => this.loaded.get(position)!),
      ...this.created.filter((cluster) => !gone.has(cluster.id)),
    ].filter((cluster) => !merged.has(cluster.id));
    if (affected.length > 0) this.store.saveClusters(affected);
    if (merges.length > 0) this.store.mergeClusters(merges);
    for (const [position, cluster] of this.loaded) {
      if (!gone.has(cluster.id)) reportCardGrowth(this.sizeBefore.get(position) ?? 0, cluster);
    }
    return {
      updated: this.updated.size,
      created: this.created.length - Array.from(gone).filter((id) => createdIds.has(id)).length,
      absorbed: gone.size,
      candidates: this.candidates,
    };
  }

  /** Новый поглощённый кластер в базе не появлялся: удалять нечего, поглотивший пишется обычным путём. */
  private mergesOf(createdIds: ReadonlySet<string>): ClusterMerge[] {
    const goneByTarget = new Map<number, string[]>();
    for (const [position, absorber] of this.absorbed) {
      const id = this.clusterIds[position]!;
      if (createdIds.has(id)) continue;
      let target = absorber;
      while (this.absorbed.has(target)) target = this.absorbed.get(target)!;
      goneByTarget.set(target, [...(goneByTarget.get(target) ?? []), id]);
    }
    return Array.from(goneByTarget, ([target, goneIds]) => ({
      kept: this.loaded.get(target)!,
      goneIds,
    }));
  }

  private register(clusterId: string, prepared: PreparedVacancy): number {
    const position = this.clusterIds.length;
    this.clusterIds.push(clusterId);
    this.prepared.push(prepared);
    this.index.add(position, prepared);
    return position;
  }

  /** Сначала членство (повторное наблюдение), потом правила склейки. */
  private findPosition(vacancy: UnifiedVacancy): number | undefined {
    for (const member of memberKeysOf(vacancy)) {
      const direct = this.byMember.get(member);
      if (direct !== undefined) return direct;
    }
    const legacy = this.legacyPosition(vacancy);
    if (legacy !== undefined) return legacy;
    const candidate = prepareVacancy(vacancy);
    const positions = this.index.candidates(candidate);
    const found = findDuplicate(candidate, positions, (position) => this.livePrepared(position));
    if (found === undefined || !this.sameWork) return found;
    return this.ownWorkPosition(vacancy, candidate, positions, found);
  }

  /** Прочитанная для сверки карточка остаётся в партии, только если запись идёт в неё. */
  private askCard(
    judge: RecordJudge,
    position: number,
    other: PreparedVacancy,
    isTarget = false,
  ): IntakeVerdict {
    let read: VacancyCluster | undefined;
    const verdict = judge.ask(this.clusterIds[position]!, other, () => {
      const held = this.loaded.get(position);
      if (held) return { card: held, isRead: false };
      read = this.store.getCluster(this.clusterIds[position]!);
      return { card: read, isRead: true };
    });
    if (read && (isTarget || verdict === 'same')) this.hold(position, read);
    return verdict;
  }

  private livePrepared(position: number): PreparedVacancy | undefined {
    return this.absorbed.has(position) ? undefined : this.prepared[position];
  }

  /** B988: `found` выбрало прежнее правило; остаётся ли запись с ним или с другой карточкой. */
  private ownWorkPosition(
    vacancy: UnifiedVacancy,
    candidate: PreparedVacancy,
    positions: readonly number[],
    found: number,
  ): number | undefined {
    const intake = this.sameWork!;
    const judge = intake.judge(vacancy, candidate);
    const verdictOf = (position: number, other: PreparedVacancy): IntakeVerdict => {
      if (isSameByIdentity(candidate, other)) return 'same';
      // В `count` запись уйдёт в `found` при любом ответе.
      return this.askCard(judge, position, other, !intake.isOn && position === found);
    };
    const first = verdictOf(found, this.prepared[found]!);
    const own =
      first === 'same'
        ? found
        : findDuplicate(
            candidate,
            positions,
            (position) => (position === found ? undefined : this.livePrepared(position)),
            (position, other) => verdictOf(position, other) === 'same',
          );
    const foundId = this.clusterIds[found]!;
    if (own !== undefined) intake.settle(vacancy.id, foundId, 'same', this.clusterIds[own]);
    else intake.settle(vacancy.id, foundId, judge.isLimited() ? 'limit' : first);
    return intake.isOn ? own : found;
  }

  /** Голый внешний id старых строк (B752): совпадение засчитано, только если площадка та же. */
  private legacyPosition(vacancy: UnifiedVacancy): number | undefined {
    const bare = legacyMemberKeyOf(vacancy);
    if (!bare) return undefined;
    const scoped = sourceMemberKey(vacancy.provenance);
    return (this.byLegacy.get(bare) ?? []).find(
      (position) =>
        !this.absorbed.has(position) &&
        Boolean(
          this.clusterAt(position)?.sources.some((source) => sourceMemberKey(source) === scoped),
        ),
    );
  }

  /** JSON кластера читается один раз и только для совпавшего. */
  private clusterAt(position: number): VacancyCluster | undefined {
    const cached = this.loaded.get(position);
    if (cached) return cached;
    const cluster = this.store.getCluster(this.clusterIds[position]!);
    if (cluster) this.hold(position, cluster);
    return cluster;
  }

  private hold(position: number, cluster: VacancyCluster): void {
    this.loaded.set(position, cluster);
    this.sizeBefore.set(position, cluster.sources.length);
  }
}

export interface DetachResult {
  readonly updated: number;
  readonly deleted: number;
}

/**
 * Снимает записи с их кластеров точечно: ушедшая из среза площадки запись
 * покидает кластер, опустевший кластер удаляется, кластер с другими
 * площадками остаётся. Раньше это требовало полной пересборки.
 */
export function detachVacanciesByKeys(
  store: KeyedClusterStore,
  gone: readonly VacancyMemberRef[],
): DetachResult {
  if (gone.length === 0) return { updated: 0, deleted: 0 };
  const goneKeys = new Set(gone.flatMap(memberKeysOf));
  const lookupKeys = (vacancy: VacancyMemberRef) => {
    const legacy = legacyMemberKeyOf(vacancy);
    return legacy ? [...memberKeysOf(vacancy), legacy] : memberKeysOf(vacancy);
  };
  const clusters = store.loadClustersByKeys(
    gone.map((vacancy) => ({
      direct: lookupKeys(vacancy).map((key) => ({ kind: 'member' as const, key })),
      companyTokens: [],
      titleTokens: [],
    })),
  );
  const updated: VacancyCluster[] = [];
  let deleted = 0;
  for (const cluster of clusters) {
    const remaining = cluster.sources.filter(
      (source) =>
        !goneKeys.has(sourceMemberKey(source) ?? '') &&
        !(source.sourceUrl && goneKeys.has(source.sourceUrl)),
    );
    const removed = cluster.sources.length - remaining.length;
    if (removed === 0) continue;
    // B761: счётчик бывает занижен — решают только оставшиеся источники.
    if (remaining.length === 0) {
      store.deleteCluster(cluster.id);
      deleted += 1;
      continue;
    }
    updated.push(withRemainingSources(cluster, remaining));
  }
  if (updated.length > 0) store.saveClusters(updated);
  return { updated: updated.length, deleted };
}
