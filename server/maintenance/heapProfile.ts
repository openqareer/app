import { Session } from 'node:inspector/promises';
import { getHeapStatistics } from 'node:v8';
import { bundleSource } from './cpuProfileTop';
import { bundlePositions } from './bundlePositions';
import { memorySpaces } from './memoryFigures';

/**
 * B761 16.12: обслуживание падает по куче раз в 1,5–2,5 ч, а счётчики
 * коллекций держателя не называют. Выборочный профиль V8 идёт с запуска
 * процесса; отчёт — только живые объекты: функция, место в исходниках, МБ.
 * Значений, адресов и текстов в строке нет. Включён кодом на время разбора и
 * снимается отдельным PR, когда держатель найден.
 */

interface CallFrame {
  readonly functionName: string;
  readonly url: string;
  readonly lineNumber: number;
  readonly columnNumber: number;
}

export interface HeapNode {
  readonly callFrame: CallFrame;
  readonly selfSize: number;
  readonly children?: readonly HeapNode[];
}

export type PlaceOf = (frame: CallFrame) => string;

const MB = 1024 * 1024;
const CHAIN_DEPTH = 6;
const toMb = (bytes: number): number => Math.round((bytes / MB) * 10) / 10;

export interface HeapTally {
  readonly self: ReadonlyMap<string, number>;
  readonly chains: ReadonlyMap<string, number>;
  readonly total: number;
}

/** Собственные байты по функции и по цепочке вызовов (лист слева). */
export function tallyHeap(head: HeapNode, placeOf: PlaceOf): HeapTally {
  const self = new Map<string, number>();
  const chains = new Map<string, number>();
  let total = 0;
  const pending: Array<{ node: HeapNode; stack: readonly string[] }> = [{ node: head, stack: [] }];
  while (pending.length > 0) {
    const { node, stack } = pending.pop()!;
    const label = `${node.callFrame.functionName || '(anonymous)'} ${placeOf(node.callFrame)}`;
    const next = [label, ...stack].slice(0, CHAIN_DEPTH);
    if (node.selfSize > 0) {
      total += node.selfSize;
      self.set(label, (self.get(label) ?? 0) + node.selfSize);
      const chain = next.join(' < ');
      chains.set(chain, (chains.get(chain) ?? 0) + node.selfSize);
    }
    for (const child of node.children ?? []) pending.push({ node: child, stack: next });
  }
  return { self, chains, total };
}

const topOf = (sizes: ReadonlyMap<string, number>, limit: number): Array<[string, number]> =>
  [...sizes]
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([key, bytes]) => [key, toMb(bytes)]);

function growth(now: ReadonlyMap<string, number>, first: ReadonlyMap<string, number>) {
  const delta = new Map<string, number>();
  for (const [key, bytes] of now) delta.set(key, bytes - (first.get(key) ?? 0));
  return topOf(delta, 10).filter(([, mb]) => mb > 0);
}

interface HeapLog {
  info(details: Record<string, unknown>, message: string): void;
  warn(details: Record<string, unknown>, message: string): void;
}

export interface HeapSampler {
  start(samplingInterval: number): Promise<void>;
  profile(): Promise<HeapNode>;
  stop(): void;
}

function inspectorSampler(): HeapSampler {
  const session = new Session();
  return {
    async start(samplingInterval) {
      session.connect();
      await session.post('HeapProfiler.enable');
      await session.post('HeapProfiler.startSampling', { samplingInterval });
    },
    async profile() {
      const { profile } = await session.post('HeapProfiler.getSamplingProfile');
      return profile.head as HeapNode;
    },
    stop: () => session.disconnect(),
  };
}

export interface HeapProfileOptions {
  readonly samplingInterval?: number;
  readonly firstMs?: number;
  readonly everyMs?: number;
  readonly checkMs?: number;
  readonly thresholdsMb?: readonly number[];
  readonly sampler?: HeapSampler;
  readonly heapUsedBytes?: () => number;
  readonly now?: () => number;
  readonly placeOf?: PlaceOf;
}

/** Выборка раз в 512 КБ выделений: замер накладных расходов — в описании PR. */
export const HEAP_SAMPLING_INTERVAL = 512 * 1024;

function defaultPlaceOf(): PlaceOf {
  const source = bundleSource();
  const original = bundlePositions();
  return (frame) => {
    if (frame.lineNumber < 0) return frame.url.slice(frame.url.lastIndexOf('/') + 1);
    const found = original(frame.url, frame.lineNumber, frame.columnNumber);
    if (found) return found;
    const file = frame.url.slice(frame.url.lastIndexOf('/') + 1);
    const code = source(frame.url)?.[frame.lineNumber]?.slice(
      frame.columnNumber,
      frame.columnNumber + 60,
    );
    return `${file}:${frame.lineNumber + 1}:${frame.columnNumber + 1}${code ? ` «${code}»` : ''}`;
  };
}

const errorName = (error: unknown): string => (error instanceof Error ? error.name : 'Error');

/** Один такт: отчёт по расписанию и при первом переходе каждого порога. */
function heapWatch(log: HeapLog, sampler: HeapSampler, options: HeapProfileOptions): () => void {
  const heapUsed = options.heapUsedBytes ?? (() => getHeapStatistics().used_heap_size);
  const now = options.now ?? Date.now;
  const everyMs = options.everyMs ?? 10 * 60_000;
  const placeOf = options.placeOf ?? defaultPlaceOf();
  let pending = [...(options.thresholdsMb ?? [1_200, 1_350, 1_500])];
  let nextAt = now() + (options.firstMs ?? 60_000);
  let first: ReadonlyMap<string, number> | undefined;
  let busy = false;

  const report = async (reason: string): Promise<void> => {
    const startedAt = now();
    const head = await sampler.profile();
    const tally = tallyHeap(head, placeOf);
    first ??= tally.self;
    log.info(
      {
        reason,
        heapUsedMb: Math.round(heapUsed() / MB),
        ...memorySpaces(),
        sampledMb: toMb(tally.total),
        self: topOf(tally.self, 15),
        chains: topOf(tally.chains, 10),
        grown: growth(tally.self, first),
        tookMs: now() - startedAt,
      },
      'heap-profile-top',
    );
  };

  const check = (): void => {
    if (busy) return;
    const usedMb = heapUsed() / MB;
    const crossed = pending.filter((threshold) => usedMb >= threshold);
    const due = now() >= nextAt;
    if (crossed.length === 0 && !due) return;
    pending = pending.filter((threshold) => !crossed.includes(threshold));
    if (due) nextAt = now() + everyMs;
    busy = true;
    report(crossed.length > 0 ? `over_${Math.max(...crossed)}mb` : 'interval')
      .catch((error: unknown) => log.warn({ errorName: errorName(error) }, 'heap-profile-failed'))
      .finally(() => {
        busy = false;
      });
  };
  return check;
}

/** Отказ профиля — предупреждение в журнале, служба работает дальше. */
export async function startHeapProfile(
  log: HeapLog,
  options: HeapProfileOptions = {},
): Promise<() => void> {
  const sampler = options.sampler ?? inspectorSampler();
  try {
    await sampler.start(options.samplingInterval ?? HEAP_SAMPLING_INTERVAL);
  } catch (error: unknown) {
    log.warn({ errorName: errorName(error) }, 'heap-profile-failed');
    return () => undefined;
  }
  const check = heapWatch(log, sampler, options);

  const timer = setInterval(check, options.checkMs ?? 5_000);
  timer.unref();
  return () => {
    clearInterval(timer);
    sampler.stop();
  };
}
