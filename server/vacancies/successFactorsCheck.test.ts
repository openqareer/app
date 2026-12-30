import { DatabaseSync } from 'node:sqlite';

import { beforeEach, describe, expect, it } from 'vitest';

import { SuccessFactorsCheck, type SfMode } from './successFactorsCheck';
import { pendingClosed } from './successFactorsStore';

const HOUR = 60 * 60_000;
const SOURCE = 'ats-successfactors-a';
const OPEN = '<div class="job"><span class="jobdescription">text</span></div>';
const GONE = '<div class="job"><p>Position filled</p></div>';

function world(ids: readonly string[], closed: readonly string[] = ids.slice(0, 1)) {
  const database = new DatabaseSync(':memory:');
  database.exec(`CREATE TABLE vacancy_pool_index (id TEXT PRIMARY KEY, source_id TEXT, url TEXT,
    expired INTEGER DEFAULT 0, observed_ms INTEGER DEFAULT 0);
    CREATE INDEX vacancy_pool_index_source ON vacancy_pool_index(source_id, observed_ms);`);
  const state = {
    now: 100 * 24 * HOUR,
    mode: 'on' as SfMode,
    limit: 50,
    closed: new Set(closed),
    maintenance: false,
  };
  const url = (id: string) => `https://a.example/job/x/${id}/`;
  const add = database.prepare(
    'INSERT INTO vacancy_pool_index (id, source_id, url) VALUES (?, ?, ?)',
  );
  ids.forEach((id) => add.run(id, SOURCE, url(id)));
  const expired = new Map<string, string>();
  const detached: string[] = [];
  const fetchPage = (async (input: string | URL | Request) => {
    const id = String(input).split('/').at(-2)!;
    return new Response(state.maintenance || state.closed.has(id) ? GONE : OPEN);
  }) as typeof fetch;
  const check = new SuccessFactorsCheck(
    {
      database,
      sources: () => [SOURCE],
      unseen: () => ids.map((id) => ({ id, url: url(id) })),
      fetch: fetchPage,
      mode: () => state.mode,
      limit: () => state.limit,
      expiredAt: (id) => expired.get(id),
      expire: (gone, at) => gone.forEach((id) => expired.set(id, at)),
      detach: (links) => detached.push(...links.map((link) => link.id)),
      reinstate: (back) => back.forEach((id) => expired.delete(id)),
      now: () => state.now,
    },
    0,
  );
  const run = async (hours = 0) => {
    state.now += hours * HOUR;
    return (await check.step())!;
  };
  return { database, state, expired, detached, run };
}

describe('SuccessFactorsCheck', () => {
  let w: ReturnType<typeof world>;
  beforeEach(() => {
    w = world(['1', '2']);
  });

  it('снимает только после второго «закрыта» не раньше чем через 12 часов', async () => {
    await w.run();
    expect(pendingClosed(w.database, '1')).toBe(true);
    await w.run(11);
    expect(w.expired.size).toBe(0);

    const report = await w.run(2);

    expect(report.removed).toBe(1);
    expect([...w.expired.keys()]).toEqual(['1']);
    expect(w.detached).toEqual(['1']);
  });

  it('открытая между ответами обнуляет счёт', async () => {
    await w.run();
    w.state.closed.clear();
    await w.run(13);
    w.state.closed.add('1');
    await w.run(13);

    expect(w.expired.size).toBe(0);
  });

  it('обслуживание сайта: короткая надпись у всех — снятий ноль', async () => {
    w = world(['1', '2', '3'], []);
    await w.run();
    w.state.maintenance = true;
    await w.run(3);
    await w.run(13);
    w.state.maintenance = false;
    await w.run(6);

    expect(w.expired.size).toBe(0);
  });

  it('источник без открытой страницы не снимается и попадает в список', async () => {
    w = world(['1', '2', '3'], ['1', '2', '3']);
    await w.run();
    const report = await w.run(13);

    expect(w.expired.size).toBe(0);
    expect(report.noOpenSources).toBe(1);
  });

  it('count пишет «сняли бы» один раз и записей не меняет', async () => {
    w.state.mode = 'count';
    await w.run();
    const report = await w.run(13);
    const again = await w.run(1);

    expect([report.wouldRemove, again.wouldRemove, w.expired.size]).toEqual([1, 0, 0]);
  });

  it('закрыто больше половины из 10 проверенных — не снимается', async () => {
    const ids = Array.from({ length: 12 }, (_, index) => String(index + 1));
    w = world(ids, ids.slice(0, 8));
    for (let turn = 0; turn < 6; turn += 1) await w.run();
    const report = await w.run(13);

    expect(w.expired.size).toBe(0);
    expect(report.heldOverHalf).toHaveLength(1);
  });

  it('суточный предел и возврат только своего', async () => {
    w = world(['1', '2', '3', '4'], ['1', '2']);
    w.state.limit = 1;
    await w.run();
    await w.run();
    await w.run(13);
    expect(w.expired.size).toBe(1);

    w.state.mode = 'undo';
    const report = await w.run();

    expect(report.restored).toBe(1);
    expect(w.expired.size).toBe(0);
  });
});
