import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';

import type { UnifiedVacancy, VacancySourceConfig } from '../domain/unifiedVacancy';
import type { WorkdayDetailFetch } from './detailFetch';
import { MultiSourceVacancyEngine } from './multiSourceVacancyEngine';
import { OracleSweep, sweepUndoScope, type SweepMode } from './oracleSweep';
import { oracleSections, sweepLists } from './oracleSweepLists';
import { closedSavedApplicationIds, savedVacancyStates } from './savedVacancyStates';
import { SqliteVacancyPoolStore } from './sqliteVacancyPoolStore';

const T0 = Date.parse('2026-12-26T10:00:00.000Z');
const HOST = 'acme.fa.us2.oraclecloud.com';
const LIST_A = 'src-fh-oracle-acme-fa-us2-oraclecloud-com-cx';
const LIST_B = 'src-fh-oracle-acme-fa-us2-oraclecloud-com-cx_2';

const HOUR = 3_600_000;
const site = (sourceId: string) => (sourceId === LIST_B ? 'CX_2' : 'CX');

function vacancy(sourceId: string, key: string): UnifiedVacancy {
  const url = `https://${HOST}/hcmUI/CandidateExperience/en/sites/${site(sourceId)}/job/${key}`;
  const at = new Date(T0).toISOString();
  return {
    id: `${sourceId}:${key}`,
    fingerprint: `${sourceId}:${key}`,
    title: `Backend Engineer ${key}`,
    company: `Firm ${key}Q`,
    description: 'Go, Kubernetes',
    requiredSkills: ['Go'],
    url,
    provenance: {
      sourceType: 'json_api',
      sourceId,
      externalId: key,
      sourceUrl: url,
      observedAt: at,
    },
    publishedAt: at,
    status: 'active',
  };
}

interface Answers {
  /** Номера, открытые в разделе. */
  open: Record<string, string[]>;
  failing?: boolean;
}

/** Карточки Oracle: контрольная `999` открыта всегда. */
const oracle =
  (answers: Answers, asked: string[]): WorkdayDetailFetch =>
  async (url) => {
    asked.push(url);
    if (answers.failing) return { status: 302 };
    const section = /siteNumber=([^,&]+)/u.exec(url)![1]!;
    if (url.includes('findReqs')) {
      return { status: 200, payload: { items: [{ requisitionList: [{ Id: '999' }] }] } };
    }
    const ids = /Id=%22(.*)%22,/u.exec(url)![1]!.split('%2C');
    const open = new Set(['999', ...(answers.open[section] ?? [])]);
    return {
      status: 200,
      payload: { items: ids.filter((id) => open.has(id)).map((Id) => ({ Id })) },
    };
  };

const closers: Array<() => void> = [];
afterEach(() => {
  for (const close of closers.splice(0).reverse()) close();
  vi.restoreAllMocks();
});

async function world(lists: Record<string, string[]>, answers: Answers) {
  vi.spyOn(console, 'info').mockImplementation(() => undefined);
  vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  const dir = mkdtempSync(join(tmpdir(), 'oq-sweep-'));
  const pool = new SqliteVacancyPoolStore({ databasePath: join(dir, 'main.db') });
  closers.push(() => pool.close());
  const ids = Object.keys(lists);
  const engine = new MultiSourceVacancyEngine({
    sources: ids.map(
      (id) =>
        ({
          id,
          name: id,
          type: 'json_api',
          enabled: true,
          targetUrl: `https://${HOST}/hcmUI/CandidateExperience/en/sites/CX/jobs`,
          refreshIntervalMinutes: 60,
          itemsFoundTotal: 0,
          itemsActiveTotal: 0,
        }) as VacancySourceConfig,
    ),
    pool,
    fetcher: async (item: VacancySourceConfig) =>
      lists[item.id]!.map((key) => vacancy(item.id, key)),
    recluster: { mode: 'keyed', batchSize: 10 },
  });
  // Через приём второй такой же номер узла не записать (B910), а в проде такие пары лежат с давних пор.
  for (const id of ids) {
    // Чтение соседней доски отмечает запись виденной (B973): время — то же, что у обхода.
    await engine.syncSource(id, undefined, T0);
    pool.mergeSourceSlice(
      id,
      lists[id]!.map((key) => vacancy(id, key)),
    );
  }
  const database = pool.transactionDatabase();
  const asked: string[] = [];
  const state = {
    now: T0,
    mode: 'on' as SweepMode,
    limit: 100,
    undo: 'undo',
    walMb: 0,
    slowMs: 0,
    share: 60,
    crash: false,
    clockStep: 0,
    clock: 0,
  };
  const detachExpired = engine as unknown as {
    detachExpired: (links: readonly { id: string; url: string }[]) => void;
  };
  const sweep = () =>
    new OracleSweep({
      database,
      lists: () => ids,
      mode: () => state.mode,
      limit: () => state.limit,
      undoScope: () => sweepUndoScope(state.undo),
      share: () => state.share,
      clock: () => (state.clock += state.clockStep),
      sections: () => Object.keys(answers.open).map((name) => `https://${HOST}|${name}`),
      expiredAt: (id) => pool.expiredAtOf(id),
      expire: (expired, atIso) => {
        state.now += state.slowMs;
        if (state.crash) {
          state.crash = false;
          throw new Error('stopped');
        }
        pool.markExpired(expired, atIso);
      },
      detach: (links) => detachExpired.detachExpired(links),
      reinstate: (restored) => engine.reinstateVacancies(restored),
      fetchDetail: oracle(answers, asked),
      walMb: () => state.walMb,
      now: () => state.now,
    });
  let current = sweep();
  /** Такты с паузой в минуту: узел успевает отдохнуть. */
  const run = async (turns = 12) => {
    const reports = [];
    for (let turn = 0; turn < turns; turn += 1) {
      reports.push(await current.step());
      state.now += 60_000;
    }
    return reports;
  };
  const alive = () =>
    (
      database.prepare('SELECT id FROM vacancy_pool_index WHERE expired = 0 ORDER BY id').all() as {
        id: string;
      }[]
    ).map((row) => row.id);
  const clusters = () =>
    (database.prepare('SELECT count(*) AS n FROM vacancy_clusters').get() as { n: number }).n;
  return {
    pool,
    engine,
    database,
    state,
    asked,
    run,
    alive,
    clusters,
    restart: () => void (current = sweep()),
  };
}

const keys = (list: string, numbers: string[]) => numbers.map((key) => `${list}:${key}`);

describe('B911: обход старых списков Oracle', () => {
  it('снимает только то, на что карточка ответила «закрыта», и отцепляет от кластера', async () => {
    const w = await world({ [LIST_A]: ['100', '101', '102'] }, { open: { CX: ['100', '102'] } });

    await w.run();

    expect(w.alive()).toEqual(keys(LIST_A, ['100', '102']));
    expect(w.clusters()).toBe(2);
  });

  it('в сохранённых и откликах снятая остаётся и помечается закрытой', async () => {
    const w = await world({ [LIST_A]: ['100', '101'] }, { open: { CX: ['100'] } });
    await w.run();
    const refs = ['100', '101'].map((key) => ({
      clusterId: `cluster-${LIST_A}:${key}`,
      url: vacancy(LIST_A, key).url,
    }));

    const states = savedVacancyStates(w.engine, refs, {
      candidateLevel: undefined,
      regions: [],
      getTitleParse: () => undefined,
    });
    const closed = closedSavedApplicationIds(
      w.engine,
      refs.map(({ clusterId, url }) => ({
        id: clusterId,
        stage: 'saved',
        clusterId,
        vacancy: { url },
      })),
    );

    expect(states[refs[1]!.clusterId]?.closed).toBe(true);
    expect(states[refs[0]!.clusterId]?.closed).toBe(false);
    expect([...closed]).toEqual([refs[1]!.clusterId]);
  });

  it('открытая на соседнем разделе узла остаётся на обоих', async () => {
    const w = await world(
      { [LIST_A]: ['100', '101'], [LIST_B]: ['100', '101'] },
      { open: { CX_2: ['100'] } },
    );

    await w.run();

    expect(w.alive()).toEqual([`${LIST_A}:100`, `${LIST_B}:100`]);
  });

  it('302 — «неясно»: строки остаются, после паузы спрашиваются снова', async () => {
    const answers: Answers = { open: {}, failing: true };
    const w = await world({ [LIST_A]: ['100'] }, answers);

    await w.run();
    expect(w.alive()).toEqual(keys(LIST_A, ['100']));

    answers.failing = false;
    w.state.now += 2 * 3_600_000;
    await w.run();
    expect(w.alive()).toEqual([]);
    const left = w.database.prepare(
      "SELECT count(*) AS n FROM vacancy_sweep_verdict WHERE mode = 'on'",
    );
    expect(left.get()).toEqual({ n: 0 });
  });

  it('count только считает', async () => {
    const w = await world({ [LIST_A]: ['100', '101'] }, { open: { CX: ['100'] } });
    w.state.mode = 'count';

    const reports = await w.run();

    expect(w.alive()).toHaveLength(2);
    expect(reports.reduce((sum, report) => sum + (report?.closed ?? 0), 0)).toBe(1);
  });

  it('порция кончилась — дальше не снимает; повторный запуск не снимает дважды', async () => {
    const w = await world({ [LIST_A]: ['100', '101', '102'] }, { open: {} });
    w.state.limit = 2;

    await w.run();
    w.restart();
    const after = await w.run();

    expect(w.alive()).toHaveLength(1);
    expect(after.every((report) => report?.removed === 0 && report.stopped === 'limit')).toBe(true);

    w.state.limit = 10;
    w.state.now += HOUR;
    await w.run();
    expect(w.alive()).toEqual([]);
  });

  it('undo возвращает снятое вместе с кластером', async () => {
    const w = await world({ [LIST_A]: ['100', '101'] }, { open: {} });
    await w.run();
    expect(w.clusters()).toBe(0);

    w.state.mode = 'undo';
    await w.run();

    expect(w.alive()).toEqual(keys(LIST_A, ['100', '101']));
    expect(w.clusters()).toBe(2);
  });

  it('возврат части: не больше названного и после перезапуска, предел не освобождается', async () => {
    const w = await world({ [LIST_A]: ['100', '101', '102'] }, { open: {} });
    w.state.limit = 2;
    await w.run();

    w.state.mode = 'undo';
    w.state.undo = 'undo:1';
    await w.run();
    w.restart();
    await w.run();
    expect(w.alive()).toHaveLength(2);

    w.state.mode = 'on';
    await w.run();
    expect(w.alive()).toHaveLength(2);
  });

  it('открытая на разделе, где строки у нас нет, не снимается', async () => {
    const w = await world({ [LIST_A]: ['100', '101'] }, { open: { CX: [], CX_2: ['100'] } });

    await w.run();

    expect(w.alive()).toEqual(keys(LIST_A, ['100']));
  });

  it('закрытая на всех разделах снимается во всех строках, и в старом списке, и в доске', async () => {
    const BOARD = `ats-oracle-${HOST}/CX`;
    const w = await world({ [LIST_A]: ['100'], [BOARD]: ['100'] }, { open: {} });

    await w.run();

    expect(w.alive()).toEqual([]);
  });

  it('undo не открывает то, что после снятия закрыла другая проверка', async () => {
    const w = await world({ [LIST_A]: ['100', '101'] }, { open: {} });
    await w.run();
    w.pool.reinstateExpired([`${LIST_A}:101`]);
    w.pool.markExpired([`${LIST_A}:101`], new Date(T0 + 86_400_000).toISOString());

    w.state.mode = 'undo';
    await w.run();

    expect(w.alive()).toEqual(keys(LIST_A, ['100']));
  });

  it('undo:last возвращает только последнюю порцию, redo снимает возвращённое снова', async () => {
    const w = await world({ [LIST_A]: ['100', '101', '102'] }, { open: {} });
    w.state.limit = 2;
    await w.run();
    w.state.limit = 3;
    w.state.now += HOUR;
    await w.run();
    expect(w.alive()).toEqual([]);

    w.state.mode = 'undo';
    w.state.undo = 'undo:last';
    await w.run();
    expect(w.alive()).toHaveLength(1);

    w.state.mode = 'redo';
    await w.run();
    expect(w.alive()).toEqual([]);
  });

  it('вторая очередь и разделы узла берутся из реестра источников', () => {
    const site = (name: string) =>
      `https://${HOST}/hcmUI/CandidateExperience/en/sites/${name}/jobs`;
    const sources = [
      { id: `ats-oracle-${HOST}/CX`, targetUrl: site('CX'), lastSyncAt: '2026-12-10T00:00:00Z' },
      { id: `ats-oracle-${HOST}/cx`, targetUrl: site('cx'), lastSyncAt: '2026-12-25T00:00:00Z' },
      { id: LIST_B, targetUrl: site('CX_2') },
    ];

    expect(sweepLists(sources)).toEqual([LIST_B, `ats-oracle-${HOST}/CX`]);
    expect(oracleSections(sources, 'acme-fa-us2-oraclecloud-com')).toEqual([
      `https://${HOST}|cx`,
      `https://${HOST}|CX_2`,
    ]);
  });

  it('узел с долей закрытых выше порога стоит', async () => {
    const numbers = Array.from({ length: 40 }, (_, index) => String(100 + index));
    const w = await world({ [LIST_A]: numbers }, { open: { CX: numbers.slice(0, 10) } });

    const reports = await w.run();

    expect(w.alive()).toHaveLength(40);
    expect(reports.at(-1)?.haltedNodes).toBe(1);
  });

  it('WAL выше 700 МБ — стоит, пока не опустится ниже 500', async () => {
    const w = await world({ [LIST_A]: ['100'] }, { open: {} });
    w.state.walMb = 800;
    await w.run(2);
    w.state.walMb = 600;
    await w.run(2);
    expect(w.asked).toEqual([]);

    w.state.walMb = 400;
    await w.run();
    expect(w.alive()).toEqual([]);
  });

  it('медленная транзакция уменьшает порцию и ставит паузу', async () => {
    const w = await world({ [LIST_A]: ['100'] }, { open: {} });
    w.state.slowMs = 1_500;

    const reports = await w.run(6);

    const at = reports.findIndex((report) => report?.removed === 1);
    expect(reports[at]).toMatchObject({ txMs: 1_500, batch: 25 });
    expect(reports[at + 1]?.stopped).toBe('slow');
  });

  const many = (count: number) => Array.from({ length: count }, (_, i) => String(100 + i));

  it('после ответа карточки запись снова видели — не снимается и спрашивается заново', async () => {
    const w = await world({ [LIST_A]: ['100'] }, { open: {} });
    // 08:00 МСК: спрашивать можно, снимать ещё нельзя.
    w.state.now = Date.parse('2026-12-27T05:00:00Z');
    await w.run();
    w.database.prepare('UPDATE vacancy_pool_index SET observed_ms = ?').run(w.state.now);
    const asked = w.asked.length;

    w.state.now = Date.parse('2026-12-27T06:00:00Z');
    await w.run(1);

    expect(w.alive()).toEqual(keys(LIST_A, ['100']));
    expect(w.asked.length).toBeGreaterThan(asked);
  });

  it('служба встала между отметкой и снятием: доснимает тем же временем, undo возвращает', async () => {
    const w = await world({ [LIST_A]: ['100'] }, { open: {} });
    w.state.crash = true;
    await expect(w.run()).rejects.toThrow('stopped');
    w.restart();
    await w.run();
    expect(w.alive()).toEqual([]);

    w.state.mode = 'undo';
    await w.run();
    expect(w.alive()).toEqual(keys(LIST_A, ['100']));
  });

  it('запись только в индексе не снимается', async () => {
    const w = await world({ [LIST_A]: ['100', '101'] }, { open: {} });
    w.database.prepare('DELETE FROM vacancy_pool WHERE id = ?').run(`${LIST_A}:100`);

    await w.run();

    expect(w.alive()).toEqual(keys(LIST_A, ['100']));
  });

  it('порции по 50: следующая не раньше чем через час, перезапуск паузу не сокращает', async () => {
    const w = await world({ [LIST_A]: many(120) }, { open: {} });
    w.state.share = 100;
    w.state.limit = 200;

    await w.run();
    expect(w.alive()).toHaveLength(70);
    w.restart();
    await w.run();
    expect(w.alive()).toHaveLength(70);

    w.state.now += HOUR;
    await w.run();
    expect(w.alive()).toHaveLength(20);
  });

  it('переспрос порции: открытая — стоп до смены ключа, и после перезапуска', async () => {
    const answers: Answers = { open: {} };
    const w = await world({ [LIST_A]: many(60) }, answers);
    w.state.share = 100;
    await w.run();
    expect(w.alive()).toHaveLength(10);

    answers.open = { CX: ['100'] };
    w.state.now += HOUR;
    await w.run();
    w.restart();
    const reports = await w.run();

    expect(w.alive()).toHaveLength(10);
    expect(reports.at(-1)?.stopped).toBe('portion_failed');
  });

  it('переспрос порции: больше 10 неясных — стоп', async () => {
    const answers: Answers = { open: {} };
    const w = await world({ [LIST_A]: many(60) }, answers);
    w.state.share = 100;
    await w.run();

    answers.failing = true;
    w.state.now += HOUR;
    const reports = await w.run(2);

    expect(reports.map((report) => report?.stopped)).toContain('portion_failed');
    expect(w.alive()).toHaveLength(10);
  });

  it('ночью по Москве спрашивает, но не снимает; undo работает и ночью', async () => {
    const w = await world({ [LIST_A]: ['100'] }, { open: {} });
    w.state.now = Date.parse('2026-12-26T19:00:00Z');
    const night = await w.run();
    expect(w.asked.length).toBeGreaterThan(0);
    expect(w.alive()).toHaveLength(1);
    expect(night.at(-1)?.stopped).toBe('night');

    w.state.now = Date.parse('2026-12-27T06:00:00Z');
    await w.run();
    expect(w.alive()).toEqual([]);

    w.state.now = Date.parse('2026-12-27T21:00:00Z');
    w.state.mode = 'undo';
    await w.run();
    expect(w.alive()).toHaveLength(1);
  });

  it('перед первым снятием идёт счёт и пишет одну строку с долей', async () => {
    const w = await world({ [LIST_A]: ['100', '101'] }, { open: { CX: ['100'] } });

    const first = await w.run(1);

    expect(first[0]).toMatchObject({ closed: 1, open: 1, removed: 0 });
    await w.run();
    const lines = vi
      .mocked(console.info)
      .mock.calls.filter(([line]) => String(line).includes('oracle-sweep-count'));
    expect(lines).toHaveLength(1);
    expect(String(lines[0]![0])).toContain('"closedPercent":50');
  });

  it('набор списков за такт ограничен по времени', async () => {
    const w = await world({ [LIST_A]: ['100'] }, { open: {} });
    w.state.clockStep = 200;

    await w.run(3);

    expect(w.asked).toEqual([]);
  });

  it('снятую успело открыть чтение до отцепления: после выключения ключа не доснимается', async () => {
    const w = await world({ [LIST_A]: ['100'] }, { open: {} });
    let removed = 0;
    for (let turn = 0; turn < 12 && removed === 0; turn += 1) {
      removed = (await w.run(1))[0]?.removed ?? 0;
    }
    expect(removed).toBe(1);

    w.state.mode = 'off';
    w.pool.reinstateExpired([`${LIST_A}:100`]);
    w.state.now += 12 * HOUR;
    w.database.prepare('UPDATE vacancy_pool_index SET observed_ms = ?').run(w.state.now);
    w.restart();
    w.state.mode = 'on';
    await w.run(2);

    expect(w.alive()).toEqual(keys(LIST_A, ['100']));
    expect(w.clusters()).toBe(1);
  });

  it('очередь остановленного узла не задерживает остальные', async () => {
    const w = await world({ [LIST_A]: ['100'] }, { open: {} });
    w.state.limit = 50;
    w.restart();
    w.database.exec("INSERT INTO vacancy_sweep_node VALUES ('on', 'bad', 100, 100)");
    const queue = w.database.prepare(
      `INSERT INTO vacancy_sweep_removed
         (vacancy_id, source_id, node, url, number, sections, judged_ms)
       VALUES (?, 'x', 'bad', '', ?, '', ?)`,
    );
    for (const number of many(50)) queue.run(`x:${number}`, number, w.state.now);

    await w.run();

    expect(w.alive()).toEqual([]);
  });

  it('снятие, пауза по WAL, запись вернули: остаётся открытой и в кластере', async () => {
    const w = await world({ [LIST_A]: ['100'] }, { open: {} });
    let removed = 0;
    for (let turn = 0; turn < 12 && removed === 0; turn += 1) {
      removed = (await w.run(1))[0]?.removed ?? 0;
    }
    w.state.walMb = 800;
    await w.run(2);
    // Возврат не трогает «когда видели».
    w.pool.reinstateExpired([`${LIST_A}:100`]);

    w.state.walMb = 0;
    await w.run(2);

    expect(w.alive()).toEqual(keys(LIST_A, ['100']));
    expect(w.clusters()).toBe(1);
  });
});
