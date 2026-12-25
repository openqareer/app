import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { DatabaseSync } from 'node:sqlite';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { linkedinChecksPerDay, runLinkedinClosureCheck } from './linkedinClosureCheck';
import { createLinkedinGuestBudget } from './linkedinGuestBudget';
import { createLinkedinLivenessProbe, type LinkedinGoneEvidence } from './linkedinGuestLiveness';
import { SELECTION_LIVENESS_TABLE, type LivenessVerdict } from './selectionLiveness';
import { SqliteVacancyPoolStore } from './sqliteVacancyPoolStore';

const DAY = 24 * 3_600_000;
const NOW = Date.parse('2026-12-25T10:00:00Z');
const cleanup: Array<() => void> = [];
afterEach(() => cleanup.splice(0).forEach((done) => done()));

function pool(rows: ReadonlyArray<{ id: string; unseen: number; bare?: boolean }>): DatabaseSync {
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
  const record = database.prepare(
    `INSERT OR IGNORE INTO vacancy_pool (id, source_id, published_at, stored_at, payload)
     VALUES (?, 'src-company-li-acme', '', '', '{}')`,
  );
  for (const { id, unseen, bare } of rows) {
    if (!bare) record.run(id);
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

function checker(
  database: DatabaseSync,
  answer: (url: string) => LivenessVerdict,
  alive = true,
  evidence: LinkedinGoneEvidence = 'closed_marker',
) {
  const state = { builtMs: 0, pausedUntil: 0 };
  const retire = vi.fn((link: { id: string }) => {
    database.prepare('UPDATE vacancy_pool_index SET expired = 1 WHERE id = ?').run(link.id);
  });
  const probe = vi.fn(async (url: string, note?: (evidence: LinkedinGoneEvidence) => void) => {
    const verdict = answer(url);
    if (verdict === 'gone') note?.(evidence);
    return verdict;
  });
  const weigh = (_source: string, _id: string, verdict: LivenessVerdict) =>
    verdict === 'gone' && !alive ? 'unknown' : verdict;
  const enabled = () => true;
  const markSeen = vi.fn();
  const source = { readAt: NOW, calm: true };
  const run = (at = NOW, perDay = 100) =>
    runLinkedinClosureCheck(
      {
        database,
        probe,
        retire,
        weigh,
        enabled,
        markSeen,
        readAt: () => source.readAt,
        calm: () => source.calm,
        state,
        now: () => at,
      },
      perDay,
    );
  const asked = () => probe.mock.calls.map(([url]) => url.split('/').at(-1));
  return { run, probe, retire, markSeen, source, state, asked };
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

  it('«закрыта» у источника без свежего подтверждения, что он жив, не снимает', async () => {
    const check = checker(pool([{ id: '1', unseen: 3 }]), () => 'gone', false);
    expect(await check.run()).toMatchObject({ gone: 0, unknown: 1 });
    expect(check.retire).not.toHaveBeenCalled();
  });

  it('открытая без записи отмечается отдельно, индекс не освежается', async () => {
    const database = pool([{ id: '1', unseen: 3, bare: true }]);
    const seen = () => database.prepare('SELECT observed_ms FROM vacancy_pool_index').get();
    const before = seen();
    const check = checker(database, () => 'open');
    expect(await check.run()).toMatchObject({ open: 0, openMissing: 1 });
    expect(seen()).toEqual(before);
    expect(database.prepare('SELECT verdict FROM linkedin_closure_check').get()).toEqual({
      verdict: 'open_missing',
    });
  });

  it('404 снимает только вторым ответом не раньше чем через сутки', async () => {
    const check = checker(pool([{ id: '1', unseen: 3 }]), () => 'gone', true, 'http_404');
    expect(await check.run()).toMatchObject({ gone: 0, goneOnce: 1 });
    expect(await check.run(NOW + DAY / 2)).toMatchObject({ asked: 0 });
    expect(check.retire).not.toHaveBeenCalled();
    expect(await check.run(NOW + DAY + 1)).toMatchObject({ gone: 1 });
    expect(check.retire).toHaveBeenCalledTimes(1);
  });

  it('снятую не нами и снова открытую в базе спрашивает заново', async () => {
    const database = pool([{ id: '1', unseen: 3 }]);
    const expired = (value: number) =>
      database.prepare('UPDATE vacancy_pool_index SET expired = ?').run(value);
    const check = checker(database, () => 'open');
    await check.run(NOW, 1);
    expired(1);
    await check.run(NOW + 8 * DAY);
    expect(check.probe).toHaveBeenCalledTimes(1);
    expired(0);
    await check.run(NOW + 9 * DAY + 1);
    expect(check.probe).toHaveBeenCalledTimes(2);
  });

  it('открытая ставит «видели»; виденные сегодня в очередь не попадают', async () => {
    const database = pool([
      { id: '1', unseen: 3 },
      { id: '2', unseen: 0 },
    ]);
    const check = checker(database, () => 'open');
    await check.run();
    expect(check.markSeen).toHaveBeenCalledWith(['1'], NOW);
    expect(database.prepare('SELECT id FROM linkedin_closure_check').all()).toEqual([{ id: '1' }]);
  });

  it('за такт добирает живых дальше первой порции неживых', async () => {
    const rows = Array.from({ length: 250 }, (_, i) => ({ id: String(i + 1), unseen: 500 - i }));
    const database = pool(rows);
    const check = checker(database, () => 'open');
    await check.run(NOW, 1);
    database.exec(`UPDATE vacancy_pool_index SET expired = 1 WHERE CAST(id AS INTEGER) <= 230`);
    await check.run(NOW + 60_000);
    expect(check.asked()[1]).toBe('231');
  });

  it('спрашивает только выпавших из удачного чтения; неспокойный бюджет пропускает такт', async () => {
    const check = checker(pool([{ id: '1', unseen: 3 }]), () => 'open');
    check.source.readAt = NOW - 3 * DAY;
    expect(await check.run()).toMatchObject({ asked: 0 });
    check.source.readAt = NOW;
    check.source.calm = false;
    expect(await check.run(NOW + DAY)).toBeUndefined();
    check.source.calm = true;
    expect(await check.run(NOW + 2 * DAY)).toMatchObject({ asked: 1 });
  });

  it('список обрезан пределом чтения — отсутствие в нём не признак', async () => {
    const listed = Array.from({ length: 95 }, (_, i) => ({ id: String(i + 10), unseen: 0 }));
    const check = checker(pool([{ id: '1', unseen: 3 }, ...listed]), () => 'open');
    expect(await check.run()).toMatchObject({ asked: 0 });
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
    expect(linkedinChecksPerDay({ OPENQAREER_LINKEDIN_CHECK_PER_DAY: '9000' })).toBe(200);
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
    expect(budget.isCalm()).toBe(true);
    budget.markRateLimited();
    now += 30 * 60_000;
    expect(budget.isCalm()).toBe(false);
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
