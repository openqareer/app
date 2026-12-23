import { randomInt } from 'node:crypto';
import { atsBoardContract, type AtsProvider } from './atsBoardAdapters';
import { inStage } from './syncStages';

interface RequestQueueState {
  queue: Promise<void>;
  lastStartedAt: number;
  pausedUntil: number;
}

const JITTER_MIN_MS = 100;
const JITTER_MAX_MS = 300;
const MAX_COOLDOWN_WAIT_MS = 60_000;
/** Ошибочный `Retry-After` не должен закрыть площадку навсегда. */
const MAX_REST_MS = 24 * 60 * 60_000;
const requests = new Map<AtsProvider, RequestQueueState>();

function stateFor(provider: AtsProvider): RequestQueueState {
  let state = requests.get(provider);
  if (!state) {
    state = { queue: Promise.resolve(), lastStartedAt: 0, pausedUntil: 0 };
    requests.set(provider, state);
  }
  return state;
}

function retryAfterMs(value: string | null, nowMs: number): number {
  if (!value) return 60_000;
  const seconds = Number(value);
  if (Number.isFinite(seconds) && seconds >= 0) return seconds * 1000;
  const at = Date.parse(value);
  return Number.isFinite(at) && at > nowMs ? at - nowMs : 60_000;
}

/** Запрос сообщает, когда ушёл на самом деле: до него ещё DNS и robots. */
export type StartedAt = (atMs: number) => void;

type AtsGate = <T>(
  provider: AtsProvider,
  request: (startedAt: StartedAt) => Promise<T>,
  robotsDelayMs: number,
) => Promise<T>;
let remoteGate: AtsGate | undefined;

/** B903: в потоке опроса своей очереди нет — очередь и отдых после 429 держит главный поток. */
export function useRemoteAtsGate(gate: AtsGate | undefined): void {
  remoteGate = gate;
}

/** Отдых площадки после 429; другие ошибки темпа не меняют. */
export function noteAtsRefusal(provider: AtsProvider, error: unknown, nowMs = Date.now()): void {
  const { statusCode, headers } = error as {
    statusCode?: number;
    headers?: { get(name: string): string | null };
  };
  if (statusCode !== 429) return;
  const state = stateFor(provider);
  const restMs = Math.min(retryAfterMs(headers?.get('retry-after') ?? null, nowMs), MAX_REST_MS);
  state.pausedUntil = Math.max(state.pausedUntil, nowMs + restMs);
}

/** Serializes provider requests, enforces the declared gap, and honors 429 cooldowns. */
export async function withAtsRequest<T>(
  provider: AtsProvider,
  request: (startedAt: StartedAt) => Promise<T>,
  sleep: (ms: number) => Promise<void> = (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
  now: () => number = Date.now,
  robotsDelayMs = 0,
): Promise<T> {
  if (remoteGate) return remoteGate(provider, request, robotsDelayMs);
  const state = stateFor(provider);
  const prior = state.queue;
  let release!: () => void;
  state.queue = new Promise<void>((resolve) => {
    release = resolve;
  });
  await inStage('queue_ats', () => prior);
  try {
    const gapMs = Math.max(atsBoardContract(provider).minRequestIntervalMs ?? 0, robotsDelayMs);
    const nowMs = now();
    if (state.pausedUntil - nowMs > MAX_COOLDOWN_WAIT_MS) {
      throw Object.assign(new Error(`${provider}: rate limited, cooling down`), {
        statusCode: 429,
      });
    }
    const waitMs = Math.max(state.lastStartedAt + gapMs - nowMs, state.pausedUntil - nowMs, 0);
    const jitterMs =
      gapMs > 0 || state.pausedUntil > nowMs ? randomInt(JITTER_MIN_MS, JITTER_MAX_MS + 1) : 0;
    if (waitMs > 0 || jitterMs > 0) await inStage('pause', () => sleep(waitMs + jitterMs));
    state.lastStartedAt = now();
    try {
      return await request((atMs) => {
        state.lastStartedAt = Math.max(state.lastStartedAt, atMs);
      });
    } catch (error) {
      noteAtsRefusal(provider, error, now());
      throw error;
    }
  } finally {
    release();
  }
}
