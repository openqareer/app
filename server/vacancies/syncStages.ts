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
  | 'queue_ats'
  | 'queue_linkedin'
  | 'queue_freehire'
  | 'queue_site'
  | 'queue_telegram'
  | 'queue_paced';

export interface SyncRecord {
  readonly provider: string;
  readonly startedAtMs: number;
  stage: SyncStage;
}

const current = new AsyncLocalStorage<SyncRecord>();

export function runTracked<T>(record: SyncRecord, run: () => Promise<T>): Promise<T> {
  return current.run(record, run);
}

/** Помечает ожидание стадией; вне опроса — просто выполняет. */
export async function inStage<T>(stage: SyncStage, run: () => PromiseLike<T>): Promise<T> {
  const record = current.getStore();
  if (!record) return await run();
  const previous = record.stage;
  record.stage = stage;
  try {
    return await run();
  } finally {
    record.stage = previous;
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
