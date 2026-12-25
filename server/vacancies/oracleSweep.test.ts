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
    await engine.syncSource(id);
    pool.mergeSourceSlice(
      id,
      lists[id]!.map((key) => vacancy(id, key)),
    );
  }
  const database = pool.transactionDatabase();
  const asked: string[] = [];
  const state = { now: T0, mode: 'on' as SweepMode, limit: 100, undo: 'undo', walMb: 0, slowMs: 0 };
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
      sections: () => Object.keys(answers.open).map((name) => `https://${HOST}|${name}`),
      expiredAt: (id) => pool.expiredAtOf(id),
      expire: (expired, atIso) => {
        state.now += state.slowMs;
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
  const run = async (turns = 8) => {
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
    expect(w.database.prepare('SELECT count(*) AS n FROM vacancy_sweep_verdict').get()).toEqual({
      n: 0,
    });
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

    const reports = await w.run(3);

    expect(reports[1]).toMatchObject({ removed: 1, txMs: 1_500, batch: 25 });
    expect(reports[2]?.stopped).toBe('slow');
  });
});
