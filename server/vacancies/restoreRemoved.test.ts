import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { VacancySourceConfig } from '../domain/unifiedVacancy';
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

/** Площадка отдаёт карточки из `alive`; в очереди возврата — `keys` досок `CX` и `jobsearch`. */
async function world(keys: readonly [string, string][], alive: readonly string[]) {
  vi.spyOn(console, 'info').mockImplementation(() => undefined);
  const dir = mkdtempSync(join(tmpdir(), 'oq-restore-'));
  const list = join(dir, 'list.tsv');
  writeFileSync(list, keys.map(([id, key]) => `${id}\t${id}:${key}\t${url(key)}`).join('\n'));
  vi.stubEnv('OPENQAREER_RESTORE_LIST', list);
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
  return { pool, run, statuses, stored, asked };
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

  it('без списка возврат выключен', async () => {
    const w = await world([[SOURCE, '1']], ['1', '900']);
    vi.stubEnv('OPENQAREER_RESTORE_LIST', '');
    await w.run().catch(() => undefined);
    expect(w.asked).toEqual([]);
  });
});
