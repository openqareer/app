import { AsyncLocalStorage } from 'node:async_hooks';

/**
 * B761 16.12: в работе ~390 опросов при нескольких открытых соединениях — они
 * ждут внутри процесса. Стадия показывает, чего именно: какой очереди, сети,
 * паузы или записи. Только учёт для журнала, поведение опроса не меняется.
 */
export type SyncStage =
  | 'other'
  | 'network'
  | 'pause'
  | 'write'
  | 'remote'
  | 'queue_ats'
  | 'queue_linkedin'
  | 'queue_freehire'
  | 'queue_site'
  | 'queue_telegram'
  | 'queue_paced';

export interface SyncRecord {
  readonly provider: string;
  readonly sourceId?: string;
  readonly startedAtMs: number;
  stage: SyncStage;
  /** B903: прерывает все запросы этого опроса. */
  readonly abort: AbortController;
  /** Началась запись: прерывать опрос больше нельзя. */
  writing: boolean;
  readonly time: ChannelTime;
  readonly active: Map<SyncStage, number>;
  sinceMs: number;
  stalledAtMs: number;
}

/** B903: время канала по частям; сумма частей равна времени опроса. */
export interface ChannelTime {
  networkMs: number;
  pauseMs: number;
  queueMs: number;
  writeMs: number;
  /** Из writeMs — сами транзакции; остаток канал ждал своей очереди на запись. */
  writeBusyMs: number;
  /** Чтение в потоке: сколько ответ ждал, пока главный поток его примет. */
  handoffMs: number;
  /** Разбор ответа и всё прочее. */
  otherMs: number;
  /** Сколько поток стоял, пока канал был в работе (стояния от секунды). */
  stalledMs: number;
}

export function emptyChannelTime(): ChannelTime {
  return {
    networkMs: 0,
    pauseMs: 0,
    queueMs: 0,
    writeMs: 0,
    writeBusyMs: 0,
    handoffMs: 0,
    otherMs: 0,
    stalledMs: 0,
  };
}

let stalledTotalMs = 0;

/** Зовётся наблюдателем очереди событий на каждое стояние (`event-loop-stall`). */
export function noteStall(ms: number): void {
  stalledTotalMs += ms;
}

export function newSyncRecord(provider: string, sourceId?: string): SyncRecord {
  const now = Date.now();
  return {
    provider,
    ...(sourceId ? { sourceId } : {}),
    startedAtMs: now,
    stage: 'other',
    abort: new AbortController(),
    writing: false,
    time: emptyChannelTime(),
    active: new Map(),
    sinceMs: now,
    stalledAtMs: stalledTotalMs,
  };
}

/** Сигнал прерывания текущего опроса; вне опроса — нет. */
export function syncAbortSignal(): AbortSignal | undefined {
  return current.getStore()?.abort.signal;
}

function partOf(stage: SyncStage): keyof ChannelTime {
  if (stage === 'network') return 'networkMs';
  if (stage === 'pause') return 'pauseMs';
  if (stage === 'write') return 'writeMs';
  if (stage === 'remote') return 'handoffMs';
  return stage === 'other' ? 'otherMs' : 'queueMs';
}

/** Дописывает отрезок с прошлой смены стадии и возвращает накопленное. */
export function settleChannelTime(record: SyncRecord): ChannelTime {
  const now = Date.now();
  const spent = now - record.sinceMs;
  const stalled = Math.min(spent, stalledTotalMs - record.stalledAtMs);
  record.time[partOf(record.stage)] += spent - stalled;
  record.time.stalledMs += stalled;
  record.sinceMs = now;
  record.stalledAtMs = stalledTotalMs;
  return record.time;
}

/** Несколько запросов идут разом: стадией считается самая «тяжёлая» из открытых. */
const STAGE_PRIORITY: readonly SyncStage[] = [
  'write',
  'remote',
  'network',
  'pause',
  'queue_ats',
  'queue_linkedin',
  'queue_freehire',
  'queue_site',
  'queue_telegram',
  'queue_paced',
];

function switchStage(record: SyncRecord, stage: SyncStage, delta: 1 | -1): void {
  settleChannelTime(record);
  record.active.set(stage, (record.active.get(stage) ?? 0) + delta);
  record.stage = STAGE_PRIORITY.find((s) => (record.active.get(s) ?? 0) > 0) ?? 'other';
}

const current = new AsyncLocalStorage<SyncRecord>();

export function runTracked<T>(record: SyncRecord, run: () => Promise<T>): Promise<T> {
  return current.run(record, run);
}

/** Источник текущего опроса; вне опроса — нет. */
export function syncSourceId(): string | undefined {
  return current.getStore()?.sourceId;
}

/** Помечает ожидание стадией; вне опроса — просто выполняет. */
export async function inStage<T>(stage: SyncStage, run: () => PromiseLike<T>): Promise<T> {
  const record = current.getStore();
  if (!record) return await run();
  switchStage(record, stage, 1);
  try {
    return await run();
  } finally {
    switchStage(record, stage, -1);
  }
}

/** Транзакция записи, сделанная внутри опроса. */
export function noteWriteBusy(ms: number): void {
  const record = current.getStore();
  if (record) record.time.writeBusyMs += ms;
}

const REMOTE_PARTS = ['networkMs', 'pauseMs', 'queueMs', 'otherMs'] as const;

/**
 * B903: опрос идёт в другом потоке. Его части времени заменяют ожидание здесь; разница —
 * `handoffMs`. Сигнал прерывания опроса передаётся исполнителю.
 */
export async function runRemote<T>(
  run: (signal: AbortSignal | undefined) => Promise<{ reading: T; time: ChannelTime }>,
): Promise<T> {
  const record = current.getStore();
  const adopt = (time: ChannelTime | undefined): void => {
    if (!record || !time) return;
    settleChannelTime(record);
    for (const part of REMOTE_PARTS) {
      record.time[part] += time[part];
      record.time.handoffMs = Math.max(0, record.time.handoffMs - time[part]);
    }
  };
  try {
    const { reading, time } = await inStage('remote', () => run(record?.abort.signal));
    adopt(time);
    return reading;
  } catch (error) {
    adopt((error as { remoteTime?: ChannelTime }).remoteTime);
    throw error;
  }
}

/** Имя провайдера по идентификатору источника: без названий компаний и адресов. */
export function providerOfSource(sourceId: string, type: string): string {
  if (sourceId.startsWith('src-company-li')) return 'company_li';
  if (sourceId.startsWith('src-company-site')) return 'company_site';
  const ats = /^ats-([a-z0-9]+)-/.exec(sourceId);
  if (ats) return `ats_${ats[1]}`;
  const freehire = /^src-fh-([a-z0-9]+)/.exec(sourceId);
  if (freehire) return `fh_${freehire[1]}`;
  return type;
}

const MINUTE_MS = 60_000;
const TOP_PROVIDERS = 12;

function ageBucket(ageMs: number): string {
  if (ageMs < 2 * MINUTE_MS) return 'under2m';
  if (ageMs < 10 * MINUTE_MS) return 'under10m';
  if (ageMs < 60 * MINUTE_MS) return 'under60m';
  return 'over60m';
}

function count(keys: readonly string[]): Record<string, number> {
  const totals = new Map<string, number>();
  for (const key of keys) totals.set(key, (totals.get(key) ?? 0) + 1);
  return Object.fromEntries([...totals].sort((a, b) => b[1] - a[1]).slice(0, TOP_PROVIDERS));
}

export interface RunningSummary {
  readonly byStage: Record<string, number>;
  readonly byProvider: Record<string, number>;
  readonly byAge: Record<string, number>;
  /** Только ждущие в очередях: «стадия:провайдер». */
  readonly queued: Record<string, number>;
}

export function summarizeRunning(records: Iterable<SyncRecord>, nowMs: number): RunningSummary {
  const list = [...records];
  return {
    byStage: count(list.map((record) => record.stage)),
    byProvider: count(list.map((record) => record.provider)),
    byAge: count(list.map((record) => ageBucket(nowMs - record.startedAtMs))),
    queued: count(
      list
        .filter((record) => record.stage.startsWith('queue_'))
        .map((record) => `${record.stage}:${record.provider}`),
    ),
  };
}
