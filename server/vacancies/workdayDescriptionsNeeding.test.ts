import { describe, expect, it, vi } from 'vitest';
import type { WorkdayDescriptionPool } from './textFillOptions';
import { WorkdayDescriptionBackfill } from './workdayDescriptions';

const source = (name: string) => `ats-smartrecruiters-${name}`;

function harness(pool: Partial<WorkdayDescriptionPool>) {
  const looked: string[] = [];
  const backfill = new WorkdayDescriptionBackfill({
    pool: {
      loadVacanciesWithoutFullText: (sourceId) => {
        looked.push(sourceId);
        return [];
      },
      mergeSourceSlice: () => undefined,
      markExpired: () => 0,
      ...pool,
    },
    sourceIds: () => [source('a'), source('b')],
    random: () => 0,
  });
  return { looked, backfill };
}

describe('такт дочитки и список площадок с очередью (B901)', () => {
  it('пока список ни разу не прочитан, такт никого не спрашивает', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const { looked, backfill } = harness({
      sourcesNeedingText: () => Promise.reject(new Error('database is locked')),
    });
    expect(await backfill.step()).toMatchObject({ requested: 0 });
    expect(looked).toEqual([]);
    expect(warn).toHaveBeenCalledOnce();
    warn.mockRestore();
  });

  it('разбуженная площадка с записями спрашивается, не дожидаясь нового чтения списка', async () => {
    const read = vi.fn(async () => new Set([source('a')]));
    const { looked, backfill } = harness({
      sourcesNeedingText: read,
      hasTextNeed: (sourceId) => sourceId === source('b'),
    });
    await backfill.step();
    expect(looked).toEqual([source('a')]);

    backfill.wake(source('b'));
    await backfill.step();
    expect(looked).toContain(source('b'));
    expect(read).toHaveBeenCalledOnce();
  });

  it('после остановки, случившейся во время чтения списка, такт ничего не берёт', async () => {
    let stopped = false;
    const { looked, backfill } = harness({
      sourcesNeedingText: async () => {
        stopped = true;
        return new Set([source('a')]);
      },
    });
    await backfill.step(() => stopped);
    expect(looked).toEqual([]);
  });
});
