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

  it('пустой полный список никого не снимает: снимет только страница (B985)', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const { engine, read } = setup();
    await read([vacancy('a')]);

    const empty = await read([]);

    expect(empty.lastStatus).toBe('degraded');
    expect(empty.lastErrorMessage).toMatch(/^empty_reading n=1 open=1 since=/);
    expect(engine.getVacancies().items).toHaveLength(1);
    warn.mockRestore();
  });

  it('карьерный сайт только дополняется: выпавшая из чтения вакансия остаётся', async () => {
    let listed = [vacancy('a'), vacancy('b')];
    const engine = new MultiSourceVacancyEngine({
      sources: [{ ...SOURCE, id: 'src-skelar-consumer', type: 'career_site' }],
      fetcher: async () =>
        listed.map((item) => ({
          ...item,
          provenance: { ...item.provenance, sourceId: 'src-skelar-consumer' },
        })),
    });
    await engine.syncSource('src-skelar-consumer');

    listed = [vacancy('a')];
    await engine.syncSource('src-skelar-consumer');

    expect(engine.getVacancies().items).toHaveLength(2);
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

describe('пропущенное нами чтение и буфер', () => {
  it('в буфер не кладётся и источник пустым не помечает', async () => {
    let reading: SourceReading | UnifiedVacancy[] = [vacancy('a')];
    const engine = new MultiSourceVacancyEngine({
      sources: [{ ...SOURCE }],
      fetcher: async () => reading,
    });
    await engine.syncSource('src-test');
    const append = vi.fn(() => true);
    engine.attachCollector({
      queue: { append, busySources: () => new Set(), hasRoom: () => true, markRead: () => {} },
      switchedOff: () => false,
    } as never);

    reading = { vacancies: [], partial: true, skipped: true };
    await engine.syncDue(Date.now() + 2 * 3_600_000);

    expect(append).not.toHaveBeenCalled();
    expect(engine.getSources()[0]!.lastStatus).toBe('healthy');
  });
});
