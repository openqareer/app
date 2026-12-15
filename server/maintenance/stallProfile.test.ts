import { describe, expect, it } from 'vitest';
import type { CpuProfile } from './cpuProfileTop';
import { profileTail, startStallProfile } from './stallProfile';

const frame = (functionName: string, lineNumber: number) => ({
  functionName,
  url: 'file:///bundle.mjs',
  lineNumber,
  columnNumber: 0,
});

/** Десять выборок по миллисекунде в `early`, потом десять в `late`. */
const profile: CpuProfile = {
  nodes: [
    { id: 1, callFrame: frame('(root)', -1), children: [2, 3] },
    { id: 2, callFrame: frame('early', 10) },
    { id: 3, callFrame: frame('late', 20) },
  ],
  startTime: 0,
  endTime: 20_000,
  samples: [...Array(10).fill(2), ...Array(10).fill(3)],
  timeDeltas: Array(20).fill(1_000),
};

describe('B761: профиль долгой стоянки', () => {
  it('оставляет только выборки за последние миллисекунды', () => {
    const tail = profileTail(profile, 10);
    expect(tail.samples).toHaveLength(10);
    expect(new Set(tail.samples)).toEqual(new Set([3]));
  });

  it('окно длиннее профиля отдаёт профиль целиком', () => {
    expect(profileTail(profile, 60_000).samples).toHaveLength(20);
  });

  it('журнал стоянки от порога называет, что выполнялось', async () => {
    const lines: Array<{ message: string; details: Record<string, unknown> }> = [];
    const watcher = startStallProfile(
      { info: (details, message) => lines.push({ message, details }) },
      { thresholdMs: 100, env: {} },
    );
    const burn = (ms: number): void => {
      const until = Date.now() + ms;
      while (Date.now() < until) Math.sqrt(Math.random());
    };
    await new Promise((resolve) => setTimeout(resolve, 50));
    burn(300);
    await watcher.onStall(300, 280);
    watcher.stop();
    expect(lines).toHaveLength(1);
    expect(lines[0]!.message).toBe('event-loop-stall-top');
    expect(lines[0]!.details).toMatchObject({ stallMs: 300, cpuMs: 280 });
    expect((lines[0]!.details.entries as unknown[]).length).toBeGreaterThan(0);
  });

  it('короткая стоянка ничего не пишет', async () => {
    const lines: string[] = [];
    const watcher = startStallProfile(
      { info: (_details, message) => lines.push(message) },
      { thresholdMs: 10_000, env: {} },
    );
    await watcher.onStall(2_000, 1_000);
    watcher.stop();
    expect(lines).toEqual([]);
  });
});
