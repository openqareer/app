import { describe, expect, it } from 'vitest';
import { HhCatalogTextBackfill, type HhCatalogTextEngine } from './hhCatalogText';

type Page = { ids: string[]; cursor?: string };

function fake(pages: Page[], extra: Partial<HhCatalogTextEngine> = {}) {
  const loaded: string[] = [];
  const asked: Array<string | undefined> = [];
  const saved: Array<string | undefined> = [];
  const engine: HhCatalogTextEngine = {
    hhTextReady: () => true,
    loadHhTextCandidates: (cursor) => {
      asked.push(cursor);
      return pages.shift() ?? { ids: [] };
    },
    saveCursor: (cursor) => saved.push(cursor),
    loadVacancyDescription: async (id) => {
      loaded.push(id);
      return { status: 'loaded', unavailable: false };
    },
    ...extra,
  };
  return { engine, loaded, asked, saved };
}

describe('B901: запас hh-строк без текста', () => {
  it('добирает порцию из запаса, когда ролей дали меньше', async () => {
    const { engine, loaded } = fake([{ ids: ['a', 'b', 'c'], cursor: 'c1' }], {
      loadRoleCandidates: () => ({ ids: ['role'], position: 'p' }),
    });
    const report = await new HhCatalogTextBackfill({ engine, perTick: 3 }).step();
    expect(report.requested).toBe(3);
    expect(loaded).toEqual(['role', 'a', 'b']);
  });

  it('следующий такт берёт готовое, а позиция на диске не обгоняет невыданное', async () => {
    const { engine, loaded, asked, saved } = fake([
      { ids: ['a', 'b', 'c', 'd'], cursor: 'c1' },
      { ids: [], cursor: 'c2' },
    ]);
    const backfill = new HhCatalogTextBackfill({ engine, perTick: 2 });
    await backfill.step();
    // c и d ещё в запасе: позиция остаётся перед их страницей.
    expect(saved.at(-1)).toBeUndefined();
    await backfill.step();
    expect(loaded).toEqual(['a', 'b', 'c', 'd']);
    expect(saved.at(-1)).toBe('c2');
    // Второй такт начался с готового запаса и один раз дочитал его вперёд.
    expect(asked).toEqual([undefined, 'c1']);
  });

  it('при занятом цикле страницу не читает, а готовое отдаёт', async () => {
    let free = true;
    const { engine, loaded, asked } = fake([{ ids: ['a', 'b'], cursor: 'c1' }]);
    const backfill = new HhCatalogTextBackfill({ engine, perTick: 1, refillAllowed: () => free });
    await backfill.step();
    free = false;
    await backfill.step();
    expect(loaded).toEqual(['a', 'b']);
    expect(asked).toEqual([undefined]);
  });

  it('после паузы загрузчика невыданные строки остаются в запасе', async () => {
    let blocked = true;
    const { engine, loaded } = fake([{ ids: ['a', 'b'], cursor: 'c1' }], {
      loadVacancyDescription: async (id) => {
        if (blocked) return { status: 'failed', unavailable: false, blocked: 'backoff' };
        loaded.push(id);
        return { status: 'loaded', unavailable: false };
      },
    });
    const backfill = new HhCatalogTextBackfill({ engine, perTick: 5 });
    await backfill.step();
    blocked = false;
    await backfill.step();
    expect(loaded).toEqual(['a', 'b']);
  });
});
