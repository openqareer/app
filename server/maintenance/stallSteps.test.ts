import { describe, expect, it, vi } from 'vitest';
import { startEventLoopDelayLog } from './eventLoopDelayLog';
import { timedStep } from './stepTiming';

const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function blockFor(ms: number): void {
  const until = Date.now() + ms;
  while (Date.now() < until);
}

interface StallLine {
  readonly stallMs: number;
  readonly sync: readonly { readonly name: string; readonly ms: number }[];
  readonly uncoveredMs: number;
}

async function stallsDuring(work: () => unknown): Promise<StallLine[]> {
  const log = { info: vi.fn() };
  const stop = startEventLoopDelayLog(log, { probeMs: 20, stallMs: 150 });
  await pause(50);
  await work();
  await pause(60);
  stop();
  return (log.info.mock.calls as unknown as [StallLine, string][])
    .filter(([, message]) => message === 'event-loop-stall')
    .map(([details]) => details);
}

const named = (line: StallLine, name: string) =>
  line.sync.find((section) => section.name === name)?.ms ?? 0;

describe('B901: стоянка называет шаги', () => {
  it('синхронная часть шага названа своим временем', async () => {
    const step = timedStep('runPlacementStep', () => blockFor(300));

    const [line] = await stallsDuring(() => step());

    expect(named(line!, 'runPlacementStep')).toBeGreaterThanOrEqual(250);
    expect(line!.uncoveredMs).toBeLessThan(100);
  });

  it('работа шага после await тоже под его именем', async () => {
    const step = timedStep('runSyncWave', async () => {
      await pause(30);
      await Promise.resolve();
      blockFor(300);
    });

    const [line] = await stallsDuring(() => step());

    expect(named(line!, 'runSyncWave')).toBeGreaterThanOrEqual(250);
  });

  it('время вне шагов уходит в непокрытое', async () => {
    const [line] = await stallsDuring(() => blockFor(300));

    expect(line!.sync).toEqual([]);
    expect(line!.uncoveredMs).toBeGreaterThanOrEqual(250);
  });

  it('имя не переходит на код после шага', async () => {
    const step = timedStep('runTitleParseStep', async () => pause(10));

    const [line] = await stallsDuring(async () => {
      await step();
      await pause(10);
      blockFor(300);
    });

    expect(named(line!, 'runTitleParseStep')).toBeLessThan(100);
  });
});
