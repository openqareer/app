import { describe, expect, it, vi } from 'vitest';
import type { UnifiedVacancy, VacancySourceConfig } from '../domain/unifiedVacancy';
import { emptyReading } from './emptyReading';
import { MultiSourceVacancyEngine, type SourceReading } from './multiSourceVacancyEngine';

const SOURCE: VacancySourceConfig = {
  id: 'src-test',
  name: 'Тестовый источник',
  type: 'rss',
  enabled: true,
  targetUrl: 'https://example.test/feed',
  refreshIntervalMinutes: 60,
  itemsFoundTotal: 0,
  itemsActiveTotal: 0,
};

const vacancy = (id: string): UnifiedVacancy => ({
  id,
  fingerprint: id,
  title: `Инженер ${id}`,
  company: 'Тестовая компания',
  description: 'Описание',
  requiredSkills: [],
  url: `https://example.test/${id}`,
  provenance: {
    sourceType: 'rss',
    sourceId: 'src-test',
    sourceUrl: `https://example.test/${id}`,
    observedAt: new Date().toISOString(),
  },
  publishedAt: new Date().toISOString(),
  status: 'active',
});

type Reading = SourceReading | UnifiedVacancy[];

function setup() {
  let reading: Reading = [vacancy('a'), vacancy('b')];
  const engine = new MultiSourceVacancyEngine({
    sources: [{ ...SOURCE }],
    fetcher: async () => reading,
  });
  const read = async (next: Reading) => {
    reading = next;
    await engine.syncSource('src-test');
    return engine.getSources().find(({ id }) => id === 'src-test')!;
  };
  return { engine, read };
}

const NOTHING = { vacancies: [], partial: true };

describe('пустое чтение при открытых вакансиях', () => {
  it('не здорово с первого раза, вакансии остаются; после третьего — неисправен', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const { engine, read } = setup();
    expect((await read([vacancy('a'), vacancy('b')])).lastStatus).toBe('healthy');

    const first = await read(NOTHING);
    expect(first.lastStatus).toBe('degraded');
    expect(first.lastErrorMessage).toBe('empty_reading n=1 open=2');
    expect(engine.getVacancies().items).toHaveLength(2);

    await read(NOTHING);
    expect((await read(NOTHING)).lastErrorMessage).toBe('empty_reading n=3 open=2');
    expect(warn.mock.calls.flat().join()).toContain('source_reading_faulty');

    const back = await read({ vacancies: [vacancy('a')], partial: true });
    expect(back.lastStatus).toBe('healthy');
    expect(back.lastErrorMessage).toBeUndefined();
    warn.mockRestore();
  });

  it('пустой полный список закрывает доску по обычным правилам', async () => {
    const { engine, read } = setup();
    await read([vacancy('a')]);

    expect((await read([])).lastStatus).toBe('healthy');
    expect(engine.getVacancies().items).toHaveLength(0);
  });

  it('своё невыполненное чтение и частичное с записями не считаются пустыми', async () => {
    const { read } = setup();
    await read([vacancy('a')]);

    expect((await read({ ...NOTHING, skipped: true })).lastStatus).toBe('healthy');
    expect(emptyReading({ read: 1, refused: false, open: 5 })).toBe(false);
    expect(emptyReading({ read: 1, refused: true, open: 5 })).toBe(true);
    expect(emptyReading({ read: 0, refused: false, open: 0 })).toBe(false);
  });
});
