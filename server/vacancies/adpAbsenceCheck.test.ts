import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { UnifiedVacancy } from '../domain/unifiedVacancy';
import { AbsentConfirm, confirmsAbsence } from './absentCards';
import { SqliteVacancyPoolStore } from './sqliteVacancyPoolStore';

const HOUR = 3_600_000;
const SOURCE = 'ats-adpmyjobs-acme';
const START = Date.parse('2026-12-31T10:00:00.000Z');

function vacancy(id: string): UnifiedVacancy {
  const url = `https://myjobs.adp.com/acme/cx/job/${id}`;
  const at = new Date(START).toISOString();
  return {
    id: `${SOURCE}:${id}`,
    fingerprint: `${SOURCE}:${id}`,
    title: `Engineer ${id}`,
    company: 'Acme',
    description: 'Go',
    requiredSkills: ['Go'],
    url,
    provenance: {
      sourceType: 'json_api',
      sourceId: SOURCE,
      externalId: id,
      sourceUrl: url,
      observedAt: at,
    },
    publishedAt: at,
    status: 'active',
  };
}

const closers: Array<() => void> = [];
afterEach(() => {
  for (const close of closers.splice(0).reverse()) close();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

type Answer = 'open' | 'gone' | 'timeout' | number;

/** Площадка: настройки доски и ответ по каждой вакансии из `answers`. */
function world(key = 'on') {
  vi.stubEnv('OPENQAREER_ADP_LIST_REMOVAL', key);
  vi.spyOn(console, 'info').mockImplementation(() => undefined);
  const pool = new SqliteVacancyPoolStore({
    databasePath: join(mkdtempSync(join(tmpdir(), 'oq-adp-')), 'main.db'),
  });
  closers.push(() => pool.close());
  const answers = new Map<string, Answer>();
  const asked: string[] = [];
  const clock = { now: START };
  const fetchAdp = vi.fn(async (url: string | URL | Request) => {
    const address = String(url);
    if (address.includes('/career-site/')) {
      return Response.json({ orgoid: 'ORG', myJobsToken: 'TOKEN' });
    }
    const id = /search-meta\/([^?]+)/u.exec(address)![1]!;
    asked.push(id);
    const answer = answers.get(id) ?? 'gone';
    if (answer === 'timeout') throw new Error('timeout');
    if (answer === 'open') return Response.json({ requisitionTitle: 'Engineer' });
    if (answer === 'gone') {
      return Response.json({ requestId: 'r', message: 'Bad Request' }, { status: 400 });
    }
    return new Response('', { status: answer });
  });
  const confirm = new AbsentConfirm({
    database: pool.transactionDatabase(),
    expire: (links, atIso) =>
      pool.markExpired(
        links.map((link) => link.id),
        atIso,
      ),
    fetchDetail: vi.fn(),
    fetchAdp: fetchAdp as typeof fetch,
    pause: async () => undefined,
    perTurn: 1,
    now: () => clock.now,
  });
  const list = (...ids: string[]) => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(clock.now);
    pool.replaceSourceSlice(SOURCE, ids.map(vacancy));
    vi.useRealTimers();
    clock.now += 1000;
  };
  const open = () =>
    pool
      .loadSourceLinks(SOURCE)
      .map((link) => link.id.slice(SOURCE.length + 1))
      .sort();
  /** Контрольная `1` остаётся в списке, `2` пропала. */
  const disappear = async () => {
    answers.set('1', 'open');
    list('1', '2');
    clock.now += HOUR;
    list('1');
  };
  const pass = async (afterHours: number) => {
    clock.now += afterHours * HOUR;
    return confirm.step();
  };
  return { pool, confirm, answers, asked, clock, list, open, disappear, pass };
}

describe('пропавшие из списка ADP MyJobs', () => {
  it('при выключенном ключе в очередь не спрашиваются', () => {
    vi.stubEnv('OPENQAREER_ADP_LIST_REMOVAL', 'count');
    expect(confirmsAbsence(SOURCE)).toBe(false);
  });

  it('непустой список сам ничего не снимает', async () => {
    const site = world();
    await site.disappear();
    expect(site.open()).toEqual(['1', '2']);
  });

  it('снимает только после второго ответа не раньше чем через 12 часов', async () => {
    const site = world();
    await site.disappear();

    await site.pass(1);
    expect(site.open()).toEqual(['1', '2']);
    await site.pass(11);
    expect(site.open()).toEqual(['1', '2']);
    await site.pass(2);
    expect(site.open()).toEqual(['1']);
  });

  it('ответ «открыта» на втором проходе оставляет и стирает первый', async () => {
    const site = world();
    await site.disappear();
    await site.pass(1);
    site.answers.set('2', 'open');
    await site.pass(13);
    expect(site.open()).toEqual(['1', '2']);

    site.answers.set('2', 'gone');
    await site.pass(24 * 4);
    expect(site.open()).toEqual(['1', '2']);
  });

  it.each(['timeout', 403, 503] as const)('ответ %s не в счёт', async (answer) => {
    const site = world();
    await site.disappear();
    site.answers.set('2', answer);
    await site.pass(1);
    site.answers.set('2', 'gone');
    await site.pass(13);
    expect(site.open()).toEqual(['1', '2']);
    await site.pass(13);
    expect(site.open()).toEqual(['1']);
  });

  it('без удачной контрольной остальных не спрашивает и проход не в счёт', async () => {
    const site = world();
    await site.disappear();
    site.answers.set('1', 'gone');
    await site.pass(1);
    await site.pass(13);
    expect(site.open()).toEqual(['1', '2']);
    expect(site.asked).toEqual(['1']);
  });

  it('после трёх молчаний подряд пачка прекращается', async () => {
    const site = world();
    const absent = ['2', '3', '4', '5', '6', '7'];
    site.answers.set('1', 'open');
    for (const id of absent) site.answers.set(id, 'timeout');
    site.list('1', ...absent);
    site.clock.now += HOUR;
    site.list('1');

    await site.pass(1);

    expect(site.asked).toHaveLength(4);
    expect(site.open()).toHaveLength(7);
  });

  it('за сутки снимает не больше предела, остальные ждут следующих', async () => {
    const site = world();
    const day = Math.floor((START + 15 * HOUR) / (24 * HOUR));
    site.pool
      .transactionDatabase()
      .prepare('INSERT INTO vacancy_absent_day VALUES (?, ?, ?)')
      .run('myjobs.adp.com', day, 1999);
    site.answers.set('1', 'open');
    site.list('1', '2', '3');
    site.clock.now += HOUR;
    site.list('1');

    await site.pass(1);
    await site.pass(13);
    expect(site.open()).toHaveLength(2);

    await site.pass(24);
    expect(site.open()).toEqual(['1']);
  });

  it('вернувшаяся в список и пропавшая снова проходит два раза заново', async () => {
    const site = world();
    await site.disappear();
    await site.pass(1);
    site.list('1', '2');
    await site.pass(13);
    site.list('1');
    await site.pass(4);
    expect(site.open()).toEqual(['1', '2']);
    await site.pass(13);
    expect(site.open()).toEqual(['1']);
  });

  it('выключенный после постановки ключ останавливает снятие', async () => {
    const site = world();
    await site.disappear();
    await site.pass(1);
    vi.stubEnv('OPENQAREER_ADP_LIST_REMOVAL', 'count');
    await site.pass(13);
    expect(site.open()).toEqual(['1', '2']);
    expect(site.asked.filter((id) => id === '2')).toHaveLength(1);
  });
});
