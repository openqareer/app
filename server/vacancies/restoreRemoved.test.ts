import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { VacancySourceConfig } from '../domain/unifiedVacancy';
import * as diskCapacity from './diskCapacity';
import { oracleCard } from './freehire/oracleBulkDetail';
import { MultiSourceVacancyEngine } from './multiSourceVacancyEngine';
import { SqliteVacancyPoolStore } from './sqliteVacancyPoolStore';

const HOST = 'acme.fa.us2.oraclecloud.com';
const SOURCE = `ats-oracle-${HOST}/CX`;
const TWIN = `ats-oracle-${HOST}/jobsearch`;
const DAY = 24 * 3_600_000;

const source = (id: string): VacancySourceConfig =>
  ({
    id,
    name: 'Acme',
    type: 'json_api',
    enabled: true,
    targetUrl: `https://${HOST}/hcmUI/CandidateExperience/en/sites/CX/jobs`,
    refreshIntervalMinutes: 60,
    itemsFoundTotal: 0,
    itemsActiveTotal: 0,
  }) as VacancySourceConfig;

const url = (key: string) => `https://${HOST}/hcmUI/CandidateExperience/en/sites/CX/job/${key}`;

const closers: Array<() => void> = [];
afterEach(() => {
  for (const close of closers.splice(0).reverse()) close();
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
});

const line = (sourceId: string, numbers: string) => `${sourceId}\t${HOST}\tCX\t${numbers}`;

/** Площадка отдаёт карточки из `alive`; в списке возврата — `keys` досок `CX` и `jobsearch`. */
async function world(
  keys: readonly [string, string][],
  alive: readonly string[],
  extra: readonly string[] = [],
) {
  vi.spyOn(console, 'info').mockImplementation(() => undefined);
  const dir = mkdtempSync(join(tmpdir(), 'oq-restore-'));
  const list = [...keys.map(([id, key]) => line(id, key)), ...extra].join('\n');
  vi.stubEnv('OPENQAREER_RESTORE_LIMIT', '1000');
  const pool = new SqliteVacancyPoolStore({ databasePath: join(dir, 'main.db') });
  closers.push(() => pool.close());
  const asked: string[] = [];
  const engine = new MultiSourceVacancyEngine({
    sources: [source(SOURCE), source(TWIN)],
    pool,
    recluster: { mode: 'keyed', batchSize: 10 },
    workdayDetailFetch: async (address: string) => {
      asked.push(address);
      const ids = /Id=%22([^"]+?)%22/.exec(address)![1]!.split('%2C');
      const items = ids
        .filter((id) => alive.includes(id))
        .map((Id) => ({
          Id,
          Title: `Engineer ${Id}`,
          PrimaryLocation: 'Berlin',
          ...(Id === '2' ? {} : { ExternalPostedStartDate: '2026-12-01T00:00:00+00:00' }),
          ExternalDescriptionStr: '<p>Build services in Go.</p>',
        }));
      return { status: 200, payload: { items, hasMore: false } };
    },
  } as never);
  engine.restoreList = list;
  database(pool)
    .prepare('INSERT INTO vacancy_absent_control VALUES (?, ?, ?, ?)')
    .run(SOURCE, '900', `https://${HOST}|CX`, new Date().toISOString());
  const run = async () => {
    (engine as unknown as { restoreRemovedCards(p: unknown): void }).restoreRemovedCards(pool);
    await vi.waitFor(() => {
      expect(
        (engine as unknown as { restoredCards: { running: boolean } }).restoredCards.running,
      ).toBe(false);
    });
  };
  const statuses = () =>
    Object.fromEntries(
      (
        database(pool).prepare('SELECT vacancy_id, status FROM vacancy_restore').all() as {
          vacancy_id: string;
          status: string;
        }[]
      ).map((row) => [row.vacancy_id.replace(`ats-oracle-${HOST}/`, ''), row.status]),
    );
  const stored = () => pool.loadSourceLinks(SOURCE).map((link) => link.id);
  const totals = () =>
    (engine as unknown as { restoredCards: { totals(): unknown } }).restoredCards.totals();
  const restart = async () => {
    (engine as unknown as { restoredCards?: unknown }).restoredCards = undefined;
    await run();
  };
  const off = () =>
    (engine as unknown as { restoreRemovedCards(p: unknown): void }).restoreRemovedCards(pool);
  return { engine, pool, run, statuses, stored, asked, totals, restart, off };
}

const database = (pool: SqliteVacancyPoolStore) => pool.transactionDatabase();

describe('возврат удалённых по списку (B911)', () => {
  it('отданная площадкой возвращается под прежним номером, пустая при живой контрольной — нет', async () => {
    const w = await world(
      [
        [SOURCE, '1'],
        [SOURCE, '2'],
        [SOURCE, '3'],
      ],
      ['1', '2', '900'],
    );
    await w.run();
    expect(w.statuses()).toEqual({ 'CX:1': 'restored', 'CX:2': 'restored', 'CX:3': 'closed' });
    expect(w.stored()).toEqual([`${SOURCE}:1`, `${SOURCE}:2`]);
    const [dated, undated] = w.pool.loadVacancies().sort((a, b) => a.id.localeCompare(b.id));
    expect(dated).toMatchObject({ company: 'Acme', url: url('1') });
    expect(dated!.publishedAt).toBe('2026-12-01T00:00:00.000Z');
    expect(undated!.publishedAt).toBe('');
    // Не «новая»: увиденной считается неделю с лишним назад.
    expect(Date.parse(dated!.provenance.observedAt)).toBeLessThan(Date.now() - 7 * DAY);
    const clusters = database(w.pool).prepare('SELECT count(*) AS n FROM vacancy_clusters').get();
    expect(clusters).toMatchObject({ n: 2 });
  });

  it('разбор адресов не растёт с числом номеров, новая доска в двойники попадает', async () => {
    const w = await world([[SOURCE, '1']], ['1']);
    const taken = (number: number) =>
      (w.engine as unknown as { restoreTaken(p: unknown, i: unknown): boolean }).restoreTaken(
        w.pool,
        { id: `${SOURCE}:${number}`, sourceId: SOURCE, url: url(String(number)) },
      );
    let parsed = 0;
    const Original = URL;
    vi.stubGlobal(
      'URL',
      class extends Original {
        constructor(input: string | URL, base?: string | URL) {
          super(input, base);
          parsed += 1;
        }
      },
    );
    taken(1);
    const first = parsed;
    for (let number = 2; number <= 50; number += 1) taken(number);
    expect(parsed).toBe(first);
    vi.unstubAllGlobals();

    const late = `ats-oracle-${HOST}/late`;
    expect(taken(7)).toBe(false);
    w.engine.addOrUpdateSource(source(late));
    const countListed = vi.spyOn(w.pool, 'countListed');
    taken(7);
    expect(countListed.mock.calls[0]![0]).toContain(`${late}:7`);
  });

  it('номер, открытый у другой доски той же площадки, второй раз не заводится', async () => {
    const w = await world(
      [
        [SOURCE, '1'],
        [TWIN, '1'],
      ],
      ['1', '900'],
    );
    await w.run();
    await w.run();
    expect(Object.values(w.statuses()).sort()).toEqual(['restored', 'skipped']);
  });

  it('контрольная не пришла: пропавшие не записываются закрытыми', async () => {
    const w = await world([[SOURCE, '3']], []);
    await w.run();
    expect(w.statuses()).toEqual({ 'CX:3': 'pending' });
    expect(w.stored()).toEqual([]);
  });

  it('раздел с дефисом разбирается: иначе пропавшая удаляется без проверки', () => {
    const card = oracleCard(url('10589').replace('/sites/CX/', '/sites/ONEGas-Careers/'));
    expect(card).toEqual({ base: `https://${HOST}|ONEGas-Careers`, id: '10589' });
  });

  it.each([
    [
      'https://acme.fa.us2.oraclecloud.com/hcmUI/CandidateExperience/en/sites/CX/job/EXL_RB_7(2)',
      'EXL_RB_7(2)',
    ],
    [
      'https://acme.fa.us2.oraclecloud.com/hcmUI/CandidateExperience/en/sites/CX/job/2627 1',
      '2627 1',
    ],
    [
      'https://enterpriseplatform.dell.com/hcmUI/CandidateExperience/en/sites/cx_1001/job/302709',
      '302709',
    ],
  ])('необычный адрес разбирается: %s', (address, id) => {
    expect(oracleCard(address)?.id).toBe(id);
  });

  it('чужой домен и номер с кавычкой не принимаются', () => {
    expect(oracleCard(url('1').replace(HOST, 'evil.example'))).toBeUndefined();
    expect(oracleCard(url('1%22x'))).toBeUndefined();
  });

  it('номер, не подходящий площадке, пропускается и считается', async () => {
    const w = await world(
      [[SOURCE, '1']],
      ['1', '900'],
      [line('ats-greenhouse-acme', '5'), line(SOURCE, '../7'), 'мусор'],
    );
    await w.run();
    expect(w.totals()).toEqual({ restored: 1, bad_lines: 2 });
  });

  it('снятую после возврата тот же список после перезапуска не возвращает', async () => {
    const w = await world([[SOURCE, '1']], ['1', '900']);
    await w.run();
    database(w.pool).exec('DELETE FROM vacancy_pool_index; DELETE FROM vacancy_pool');
    await w.restart();
    expect(w.asked).toHaveLength(1);
    expect(w.stored()).toEqual([]);
  });

  it('предел — число номеров всего, перезапуск его не обнуляет', async () => {
    const w = await world([[SOURCE, '1,3,4']], ['1', '3', '4', '900']);
    vi.stubEnv('OPENQAREER_RESTORE_LIMIT', '2');
    await w.run();
    await w.restart();
    expect(w.stored()).toHaveLength(2);
    expect(w.asked).toHaveLength(1);
    vi.stubEnv('OPENQAREER_RESTORE_LIMIT', '3');
    await w.restart();
    expect(w.stored()).toHaveLength(3);
  });

  it('WAL выше предела останавливает ход', async () => {
    const w = await world([[SOURCE, '1']], ['1', '900']);
    vi.spyOn(diskCapacity, 'readDiskCapacity').mockReturnValue({ walSizeMb: 1900 } as never);
    await w.run();
    expect(w.asked).toEqual([]);
  });

  it.each(['', '0'])('ключ «%s» выключает возврат', async (value) => {
    const w = await world([[SOURCE, '1']], ['1', '900']);
    vi.stubEnv('OPENQAREER_RESTORE_LIMIT', value);
    w.off();
    expect(w.asked).toEqual([]);
  });
});
