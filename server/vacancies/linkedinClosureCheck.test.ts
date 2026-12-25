import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { DatabaseSync } from 'node:sqlite';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { linkedinChecksPerDay, runLinkedinClosureCheck } from './linkedinClosureCheck';
import { createLinkedinGuestBudget } from './linkedinGuestBudget';
import { createLinkedinLivenessProbe } from './linkedinGuestLiveness';
import { SELECTION_LIVENESS_TABLE, type LivenessVerdict } from './selectionLiveness';
import { SqliteVacancyPoolStore } from './sqliteVacancyPoolStore';

const DAY = 24 * 3_600_000;
const NOW = Date.parse('2026-12-25T10:00:00Z');
const cleanup: Array<() => void> = [];
afterEach(() => cleanup.splice(0).forEach((done) => done()));

function pool(rows: ReadonlyArray<{ id: string; unseen: number }>): DatabaseSync {
  const directory = mkdtempSync(join(tmpdir(), 'li-check-'));
  const store = new SqliteVacancyPoolStore({ databasePath: join(directory, 'pool.db') });
  const database = store.transactionDatabase();
  cleanup.push(() => {
    store.close();
    rmSync(directory, { recursive: true, force: true });
  });
  const insert = database.prepare(
    `INSERT INTO vacancy_pool_index
       (id, source_id, published_ms, observed_ms, is_active, url, search_text, expired)
     VALUES (?, 'src-company-li-acme', ?, ?, 1, ?, '', 0)`,
  );
  for (const { id, unseen } of rows) {
    insert.run(
      id,
      NOW - unseen * DAY,
      NOW - unseen * DAY,
      `https://www.linkedin.com/jobs/view/${id}`,
    );
  }
  database.exec(SELECTION_LIVENESS_TABLE);
  return database;
}

function checker(database: DatabaseSync, answer: (url: string) => LivenessVerdict) {
  const state = { builtMs: 0, pausedUntil: 0 };
  const retire = vi.fn();
  const probe = vi.fn(async (url: string) => answer(url));
  const run = (at = NOW, perDay = 100) =>
    runLinkedinClosureCheck({ database, probe, retire, state, now: () => at }, perDay);
  const asked = () => probe.mock.calls.map(([url]) => url.split('/').at(-1));
  return { run, probe, retire, state, asked };
}

describe('проверка закрытия LinkedIn (B911)', () => {
  it('сначала подборки людей, потом давно не виденные; виденные сегодня не спрашиваются', async () => {
    const database = pool([
      { id: '1', unseen: 3 },
      { id: '2', unseen: 9 },
      { id: '3', unseen: 2 },
      { id: '4', unseen: 0 },
    ]);
    database.exec(
      `INSERT INTO selection_liveness (vacancy_id, rank, requested_ms) VALUES ('3', 1, 1)`,
    );
    const check = checker(database, () => 'open');
    await check.run();
    expect(check.asked()).toEqual(['3', '2', '1']);
  });

  it('снимает только «закрыта»; открытую спрашивает снова не раньше чем через 7 дней', async () => {
    const database = pool([
      { id: '1', unseen: 3 },
      { id: '2', unseen: 2 },
    ]);
    const check = checker(database, (url) => (url.endsWith('1') ? 'gone' : 'open'));
    expect(await check.run()).toMatchObject({ gone: 1, open: 1 });
    expect(check.retire.mock.calls).toHaveLength(1);
    await check.run(NOW + 6 * DAY);
    expect(check.probe.mock.calls).toHaveLength(2);
    await check.run(NOW + 8 * DAY);
    expect(check.asked().at(-1)).toBe('2');
  });

  it('отказ площадки останавливает проверку на паузу', async () => {
    const check = checker(
      pool([
        { id: '1', unseen: 3 },
        { id: '2', unseen: 2 },
      ]),
      () => 'refused',
    );
    expect(await check.run()).toMatchObject({ asked: 0, refused: true });
    expect(await check.run(NOW + 60_000)).toBeUndefined();
    expect(check.probe.mock.calls).toHaveLength(1);
  });

  it('суточный предел и выключатель', async () => {
    const check = checker(
      pool([
        { id: '1', unseen: 3 },
        { id: '2', unseen: 2 },
      ]),
      () => 'open',
    );
    expect(await check.run(NOW, 1)).toMatchObject({ asked: 1, askedDay: 1 });
    expect(await check.run(NOW + 60_000, 1)).toMatchObject({ asked: 0 });
    expect(await check.run(NOW, 0)).toBeUndefined();
    expect(linkedinChecksPerDay({ OPENQAREER_LINKEDIN_CHECK_PER_DAY: '9000' })).toBe(5_400);
  });
});

describe('гостевой бюджет и страница входа (B911)', () => {
  it('проверка получает слот только когда больше никто не ждёт', async () => {
    let now = 0;
    const budget = createLinkedinGuestBudget({
      now: () => now,
      sleep: async (ms) => {
        now += ms;
      },
    });
    const order: string[] = [];
    const take = (who: 'closure' | 'guest') => budget.acquire(who).then(() => order.push(who));
    await Promise.all([take('closure'), take('closure'), take('guest'), take('guest')]);
    expect(order).toEqual(['closure', 'guest', 'guest', 'closure']);
  });

  it('страница входа вместо объявления — отказ, а не ответ о вакансии', async () => {
    const probe = createLinkedinLivenessProbe(
      createLinkedinGuestBudget(),
      (async () => new Response('<div class="authwall">', { status: 200 })) as typeof fetch,
      'closure',
    );
    expect(await probe('https://www.linkedin.com/jobs/view/1')).toBe('refused');
  });
});
