/**
 * B970: маршрут админки на каждую страницу копировал и сортировал весь реестр (~280 000
 * площадок) и держал процесс ~0,6 с. Порядок строится один раз на ревизию реестра, поиск и
 * фильтр идут порциями, а состояния площадок дочитываются в фоне и только пока экран спрашивают.
 */
import { isReadingOverdue } from '../domain/readingOverdue';
import type { VacancySourceConfig } from '../domain/unifiedVacancy';
import type { RegisterQuery } from './adminSourceRegisterQuery';
import { filterCooperatively, sortCooperatively } from './cooperativeList';
import type { MultiSourceVacancyEngine } from './multiSourceVacancyEngine';
import type { SourceStateStamp } from './vacancyPoolStore';

/**
 * Как часто фоновой проход заново сверяет состояния площадок с базой. Холодный проход по
 * всему реестру — десятки секунд чтения с диска, поэтому редко и мелкими порциями.
 */
const STATE_TTL_MS = 10 * 60_000;
const STAMP_PAGE = 100;
const REFRESH_CHUNK = 10;
const PASS_PAUSE_MS = 25;
/** Реестр никто не спрашивал столько — проход встаёт и ждёт следующего запроса. */
const PASS_IDLE_MS = 2 * 60_000;

export interface RegisterHost {
  revision(): number;
  listSources(): VacancySourceConfig[];
  getSource(id: string): VacancySourceConfig | undefined;
  isPaused(id: string, nowMs: number): boolean;
  loadStamps(afterId: string, limit: number): readonly SourceStateStamp[];
  refresh(ids: readonly string[]): void;
  now?(): number;
  pause?(ms: number): Promise<void>;
}

export interface RegisterResult {
  readonly matched: readonly VacancySourceConfig[];
  readonly registryTotal: number;
  readonly hasHh: boolean;
}

type Sources = readonly VacancySourceConfig[];
type Compare = (left: VacancySourceConfig, right: VacancySourceConfig) => number;

/** B641: localeCompare with options builds a collator per call. */
const NAME_COLLATOR = new Intl.Collator('ru-RU', { sensitivity: 'base' });

const byId: Compare = (left, right) => (left.id < right.id ? -1 : left.id > right.id ? 1 : 0);

function comparator(query: RegisterQuery): Compare {
  const sign = query.direction === 'desc' ? -1 : 1;
  const primary: Compare =
    query.sort === 'active'
      ? (left, right) => left.itemsActiveTotal - right.itemsActiveTotal
      : query.sort === 'recent'
        ? (left, right) => {
            const a = left.lastSyncAt ?? '';
            const b = right.lastSyncAt ?? '';
            return a < b ? -1 : a > b ? 1 : 0;
          }
        : (left, right) => NAME_COLLATOR.compare(left.name, right.name);
  return (left, right) => sign * primary(left, right) || byId(left, right);
}

function textMatcher(needle: string): (source: VacancySourceConfig) => boolean {
  if (!needle) return () => true;
  const pattern = new RegExp(needle.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'iu');
  return (source) =>
    pattern.test(source.name) ||
    pattern.test(source.id) ||
    pattern.test(source.type) ||
    pattern.test(source.targetUrl);
}

export class AdminSourceRegister {
  private revision = -1;
  private stateVersion = 0;
  private checkedAt: number;
  private askedAt = 0;
  /** Место прерванного прохода; `undefined` — прохода нет. */
  private cursor?: string;
  private changed = 0;
  private readonly orders = new Map<string, Promise<Sources>>();
  private filtered?: { key: string; result: Promise<Sources> };
  private refreshing?: Promise<void>;

  constructor(private readonly host: RegisterHost) {
    // Конструктор движка только что прочитал состояния: первый запрос не перечитывает их.
    this.checkedAt = this.now();
  }

  async query(query: RegisterQuery): Promise<RegisterResult> {
    this.dropOutdated();
    this.askedAt = this.now();
    // Обычному списку и поиску по названию состояния не нужны: страница освежает свои сама.
    if (query.sort !== 'name' || query.status !== 'all') this.startRefresh();
    const all = await this.order({ ...query, sort: 'name', direction: 'asc' });
    const matched = await this.filter(query);
    return { matched, registryTotal: all.length, hasHh: this.host.getSource('hh') !== undefined };
  }

  /** Конец фонового прохода, если он идёт. */
  settled(): Promise<void> {
    return this.refreshing ?? Promise.resolve();
  }

  private now(): number {
    return this.host.now?.() ?? Date.now();
  }

  private dropOutdated(): void {
    const revision = this.host.revision();
    if (revision === this.revision) return;
    this.revision = revision;
    this.orders.clear();
    this.filtered = undefined;
  }

  private order(query: RegisterQuery): Promise<Sources> {
    const stateful = query.sort !== 'name';
    const key = `${query.sort}:${query.direction}:${stateful ? this.stateVersion : 0}`;
    let order = this.orders.get(key);
    if (!order) {
      for (const old of this.orders.keys()) {
        if (old.startsWith(`${query.sort}:${query.direction}:`)) this.orders.delete(old);
      }
      order = sortCooperatively(this.host.listSources(), comparator(query));
      this.orders.set(key, order);
    }
    return order;
  }

  private filter(query: RegisterQuery): Promise<Sources> {
    if (!query.q && query.status === 'all') return this.order(query);
    const key = JSON.stringify([query, this.stateVersion]);
    if (this.filtered?.key !== key) {
      const matches = textMatcher(query.q);
      const nowMs = this.now();
      const result = this.order(query).then((order) =>
        filterCooperatively(
          order,
          (source) => matches(source) && this.hasStatus(source, query.status, nowMs),
        ),
      );
      this.filtered = { key, result };
    }
    return this.filtered.result;
  }

  private hasStatus(
    source: VacancySourceConfig,
    status: RegisterQuery['status'],
    nowMs: number,
  ): boolean {
    const last = source.lastStatus;
    if (status === 'all') return true;
    if (status === 'unmeasured') return !last;
    const stopped = this.host.isPaused(source.id, nowMs) || isReadingOverdue(source, nowMs);
    if (status === 'healthy') return last === 'healthy' && !stopped;
    return last === 'degraded' || last === 'error' || stopped;
  }

  private startRefresh(): void {
    if (this.refreshing) return;
    if (this.cursor === undefined && this.now() - this.checkedAt < STATE_TTL_MS) return;
    this.refreshing = this.refreshChanged()
      .catch((error: unknown) => {
        const errorName = error instanceof Error ? error.name : 'UnknownError';
        console.warn('admin-source-register-refresh-failed', { errorName });
        this.cursor = undefined;
        this.checkedAt = this.now();
      })
      .finally(() => {
        this.publishChanges();
        this.refreshing = undefined;
      });
  }

  /** Идёт от сохранённого места; без запросов к реестру останавливается, не дойдя до конца. */
  private async refreshChanged(): Promise<void> {
    this.cursor ??= '';
    while (this.now() - this.askedAt < PASS_IDLE_MS) {
      await this.pause();
      const stamps = this.host.loadStamps(this.cursor, STAMP_PAGE);
      const ids = stamps.filter((stamp) => this.isChanged(stamp)).map((stamp) => stamp.sourceId);
      for (let start = 0; start < ids.length; start += REFRESH_CHUNK) {
        await this.pause();
        this.host.refresh(ids.slice(start, start + REFRESH_CHUNK));
      }
      this.changed += ids.length;
      if (stamps.length < STAMP_PAGE) {
        this.cursor = undefined;
        this.checkedAt = this.now();
        return;
      }
      this.cursor = stamps[stamps.length - 1]!.sourceId;
    }
  }

  private pause(): Promise<void> {
    if (this.host.pause) return this.host.pause(PASS_PAUSE_MS);
    return new Promise((resolve) => setTimeout(resolve, PASS_PAUSE_MS).unref());
  }

  // Страницы освежают свои строки сами, поэтому выборку по состоянию пересчитываем всегда.
  private publishChanges(): void {
    this.filtered = undefined;
    if (this.changed > 0) this.stateVersion += 1;
    this.changed = 0;
  }

  private isChanged(stamp: SourceStateStamp): boolean {
    const source = this.host.getSource(stamp.sourceId);
    if (!source) return false;
    return source.lastSyncAt !== stamp.lastSyncAt || source.lastStatus !== stamp.lastStatus;
  }
}

const registers = new WeakMap<MultiSourceVacancyEngine, AdminSourceRegister>();

export function adminSourceRegisterOf(engine: MultiSourceVacancyEngine): AdminSourceRegister {
  let register = registers.get(engine);
  if (!register) {
    register = new AdminSourceRegister({
      revision: () => engine.registryRevision,
      listSources: () => engine.getSources(),
      getSource: (id) => engine.getSource(id),
      isPaused: (id, nowMs) => engine.isSourcePaused(id, nowMs),
      loadStamps: (after, limit) => engine.loadSourceStateStamps(after, limit),
      refresh: (ids) => engine.refreshPersistedSourceState(ids),
    });
    registers.set(engine, register);
  }
  return register;
}
