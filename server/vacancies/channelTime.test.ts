import { afterEach, describe, expect, it, vi } from 'vitest';
import { guardFetch } from '../connectors/publicFetch';
import { inStage, newSyncRecord, noteStall, runTracked, settleChannelTime } from './syncStages';

describe('время канала по частям (B903)', () => {
  afterEach(() => vi.useRealTimers());

  it('splits wall time into network, write, other and thread stall', async () => {
    vi.useFakeTimers();
    const record = newSyncRecord('ats_test');
    await runTracked(record, async () => {
      vi.advanceTimersByTime(100);
      await inStage('network', async () => {
        vi.advanceTimersByTime(3_000);
        noteStall(2_000);
      });
      await inStage('write', async () => {
        vi.advanceTimersByTime(400);
      });
      await inStage('queue_ats', async () => {
        vi.advanceTimersByTime(50);
      });
    });
    expect(settleChannelTime(record)).toEqual({
      networkMs: 1_000,
      pauseMs: 0,
      queueMs: 50,
      writeMs: 400,
      writeBusyMs: 0,
      handoffMs: 0,
      otherMs: 100,
      stalledMs: 2_000,
    });
  });

  it('parallel requests of one source do not leave it stuck in network', async () => {
    const record = newSyncRecord('ats_test');
    let release: () => void = () => undefined;
    const slow = new Promise<void>((resolve) => {
      release = resolve;
    });
    await runTracked(record, async () => {
      const first = inStage('network', async () => undefined);
      const second = inStage('network', () => slow);
      await first;
      expect(record.stage).toBe('network');
      release();
      await second;
    });
    expect(record.stage).toBe('other');
  });
});

describe('прерывание опроса (B903)', () => {
  it('passes the abort of the source to every request it makes', async () => {
    const seen: (AbortSignal | undefined)[] = [];
    const fetch = guardFetch((async (_input, init) => {
      seen.push(init?.signal ?? undefined);
      return new Response('{}');
    }) as typeof globalThis.fetch);
    const record = newSyncRecord('ats_test');
    const own = new AbortController();
    await runTracked(record, () => fetch('https://example.com/a', { signal: own.signal }));
    record.abort.abort();
    expect(seen[0]?.aborted).toBe(true);
    expect(own.signal.aborted).toBe(false);
  });
});
