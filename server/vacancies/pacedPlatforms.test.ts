import { describe, expect, it } from 'vitest';
import { runTracked, type SyncRecord } from './syncStages';
import {
  PACED_IN_FLIGHT_LIMIT,
  admitPaced,
  createPlatformPacer,
  pacedPlatformOf,
} from './pacedPlatforms';

describe('B761 paced platforms', () => {
  it('knows the platform behind a tenant address', () => {
    expect(pacedPlatformOf('https://acme.pandape.infojobs.com.br/ListVacancies')).toBe(
      'pandape.infojobs.com.br',
    );
    expect(pacedPlatformOf('https://b.pandape.computrabajo.com/')).toBe('pandape.computrabajo.com');
    expect(pacedPlatformOf('https://www.workstream.us/j/0a1b2c3d/positions')).toBe('workstream.us');
    expect(pacedPlatformOf('https://jobs.gohire.io/acme/')).toBe('gohire.io');
    expect(pacedPlatformOf('https://evilworkstream.us/x')).toBeUndefined();
    expect(pacedPlatformOf('not a url')).toBeUndefined();
  });

  it('keeps one request a second per platform, and platforms do not wait for each other', async () => {
    let clock = 0;
    const starts: [string, number][] = [];
    const sleeps: number[] = [];
    const pace = createPlatformPacer();
    const deps = {
      now: () => clock,
      sleep: async (ms: number) => void (sleeps.push(ms), (clock += ms)),
    };
    for (const url of [
      'https://a.pandape.infojobs.com.br/',
      'https://www.workstream.us/j/1',
      'https://b.pandape.infojobs.com.br/',
    ]) {
      await pace(url, deps);
      starts.push([new URL(url).hostname, clock]);
    }
    expect(starts.map(([, at]) => at)).toEqual([0, 0, 1_000]);
    expect(sleeps).toEqual([1_000]);
  });

  it('paces every unknown address in one shared queue, whatever the path', async () => {
    let clock = 0;
    const pace = createPlatformPacer();
    const deps = { now: () => clock, sleep: async (ms: number) => void (clock += ms) };
    await pace('https://jobs.example.com/a', deps);
    await pace('https://jobs.example.com/b', deps);
    await pace('https://other.example.org/c', deps);
    expect(clock).toBe(2_000);
  });

  it('marks the wait as a paced queue', async () => {
    const pace = createPlatformPacer();
    const record: SyncRecord = { provider: 'ats_pandape', startedAtMs: 0, stage: 'other' };
    await runTracked(record, () => pace('https://a.pandape.infojobs.com.br/', {}));
    const waiting = runTracked(record, () =>
      pace('https://a.pandape.infojobs.com.br/', {
        sleep: async () => void expect(record.stage).toBe('queue_paced'),
      }),
    );
    await waiting;
    expect(record.stage).toBe('other');
  });

  it('admits into a wave only what the platform queue can handle, counting syncs still running', () => {
    const pandape = (i: number) => `https://t${i}.pandape.infojobs.com.br/`;
    const running = Array.from({ length: PACED_IN_FLIGHT_LIMIT - 2 }, (_, i) => pandape(i));
    const ready = [pandape(100), pandape(101), pandape(102), 'https://boards.example.com/a'];
    expect(admitPaced(ready, running, (url) => url)).toEqual([
      pandape(100),
      pandape(101),
      'https://boards.example.com/a',
    ]);
  });
});
