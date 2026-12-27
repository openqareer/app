import { describe, expect, it, vi } from 'vitest';
import type { UnifiedVacancy, VacancySourceConfig } from '../domain/unifiedVacancy';
import type { LinkProbe } from './linkLivenessProbe';
import { MultiSourceVacancyEngine } from './multiSourceVacancyEngine';
import { SqliteVacancyPoolStore } from './sqliteVacancyPoolStore';

const HOUR = 60 * 60 * 1000;
const T0 = Date.UTC(2026, 11, 27);

const source = (id: string): VacancySourceConfig => ({
  id,
  name: 'Acme',
  type: 'json_api',
  enabled: true,
  targetUrl: 'https://boards.example/acme',
  refreshIntervalMinutes: 60,
  itemsFoundTotal: 0,
  itemsActiveTotal: 0,
});

const PAYLOCITY = 'https://recruiting.paylocity.com/Recruiting/Jobs/Details';

const vacancy = (sourceId: string, n: number, base: string): UnifiedVacancy => {
  const url = `${base}/${1_000_000 + n}`;
  return {
    id: `${sourceId}:${n}`,
    fingerprint: `${sourceId}:${n}`,
    title: `Engineer ${n}`,
    company: 'Acme',
    description: 'text',
    requiredSkills: [],
    url,
    provenance: {
      sourceType: 'json_api',
      sourceId,
      sourceUrl: url,
      observedAt: new Date().toISOString(),
    },
    publishedAt: new Date().toISOString(),
    status: 'active',
  };
};

const GONE: LinkProbe = async () => ({ status: 404 });
const ALIVE: LinkProbe = async () => ({ status: 200 });
const BARE: LinkProbe = async () => ({ status: 200, bare: true });

/** Доска показала `count` вакансий, потом пустой список по указанным часам. */
async function readEmptyAt(
  hours: readonly number[],
  probe: LinkProbe | undefined,
  options: { id?: string; count?: number; base?: string } = {},
) {
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  const { id = 'ats-lever-acme', count = 5, base = 'https://boards.example/acme' } = options;
  const asked: string[] = [];
  let reading = Array.from({ length: count }, (_, n) => vacancy(id, n, base));
  const pool = new SqliteVacancyPoolStore({ databasePath: ':memory:' });
  const engine = new MultiSourceVacancyEngine({
    sources: [source(id)],
    pool,
    fetcher: async () => reading,
    ...(probe
      ? {
          linkProbe: (url: string) => {
            asked.push(url);
            return probe(url);
          },
        }
      : {}),
  });
  await engine.syncSource(id, undefined, T0 - HOUR);
  reading = [];
  for (const hour of hours) await engine.syncSource(id, undefined, T0 + hour * HOUR);
  const left = pool.countSourceSlice(id).total;
  const state = engine.getSources().find((s) => s.id === id)!;
  pool.close();
  return { left, asked, state };
}

describe('B985: доска пуста только со второго раза и без живых страниц', () => {
  it('одно пустое чтение не снимает и страниц не спрашивает', async () => {
    const { left, asked } = await readEmptyAt([0], GONE);
    expect(left).toBe(5);
    expect(asked).toEqual([]);
  });

  it('второе раньше суток не снимает', async () => {
    const { left } = await readEmptyAt([0, 23], GONE);
    expect(left).toBe(5);
  });

  it('через сутки и без живых страниц доска опустошается; спрошено не больше трёх', async () => {
    const { left, asked, state } = await readEmptyAt([0, 12, 24], GONE);
    expect(left).toBe(0);
    expect(asked).toHaveLength(3);
    expect(state.lastStatus).toBe('healthy');
  });

  it('пустая страница на скриптах ничего не подтверждает: доска остаётся', async () => {
    const { left } = await readEmptyAt([0, 25], BARE);
    expect(left).toBe(5);
  });

  it('переход на «не найдено» своей площадки — вакансии нет', async () => {
    const lost: LinkProbe = async () => ({ status: 302, location: '/Recruiting/Jobs/JobNotFound' });
    const { left } = await readEmptyAt([0, 25], lost, { base: PAYLOCITY });
    expect(left).toBe(0);
  });

  it('переход на вход ничего не подтверждает: доска остаётся', async () => {
    const login: LinkProbe = async () => ({ status: 302, location: '/login' });
    const { left } = await readEmptyAt([0, 25], login, { base: PAYLOCITY });
    expect(left).toBe(5);
  });

  it('хоть одна живая страница оставляет всё и доску неисправной', async () => {
    const { left, state } = await readEmptyAt([0, 25, 50], ALIVE);
    expect(left).toBe(5);
    expect(state.lastStatus).toBe('degraded');
    expect(state.lastErrorMessage).toContain('empty_reading n=3');
  });

  it('переезд с тем же номером на живую страницу оставляет доску', async () => {
    const moved: LinkProbe = async (url) =>
      url.includes('/moved/')
        ? { status: 200 }
        : { status: 301, location: `/moved/${url.split('/').at(-1)}` };
    const { left } = await readEmptyAt([0, 25], moved);
    expect(left).toBe(5);
  });

  it('404 страницы при вакансии в официальной ленте площадки доску не опустошает', async () => {
    const listed: LinkProbe = async () => ({ status: 404, pageSignal: 'feed_keeps' });
    const { left } = await readEmptyAt([0, 25], listed);
    expect(left).toBe(5);
  });

  it.each([
    ['обрыв связи', { error: 'host_paused' }],
    ['отказ 403', { status: 403 }],
    ['429', { status: 429 }],
    ['503', { status: 503 }],
    ['проверка браузера', { status: 200, pageSignal: 'challenge' as const }],
  ])('страница не ответила (%s): доска не опустошается', async (_name, outcome) => {
    const { left } = await readEmptyAt([0, 25], async () => outcome);
    expect(left).toBe(5);
  });

  it('без пробы страниц никто не снимается', async () => {
    const { left } = await readEmptyAt([0, 48], undefined);
    expect(left).toBe(5);
  });

  it('карьерный сайт по пустому списку не опустошается', async () => {
    const { left } = await readEmptyAt([0, 48], GONE, { id: 'src-company-site-acme' });
    expect(left).toBe(5);
  });

  it('большой срез держит прежний предохранитель', async () => {
    const { left, asked } = await readEmptyAt([0, 48], GONE, { count: 210 });
    expect(left).toBe(210);
    expect(asked).toEqual([]);
  });
});
