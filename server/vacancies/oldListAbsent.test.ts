import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { UnifiedVacancy, VacancySourceConfig } from '../domain/unifiedVacancy';
import { MultiSourceVacancyEngine } from './multiSourceVacancyEngine';
import { SqliteVacancyPoolStore } from './sqliteVacancyPoolStore';

const HOST = 'acme.fa.us2.oraclecloud.com';
const OLD = 'src-fh-oracle-acme-fa-us2-oraclecloud-com-cx-1';
const BOARD = `ats-oracle-${HOST}/CX_1`;

const source = (id: string): VacancySourceConfig => ({
  id,
  name: 'Acme',
  type: 'json_api',
  enabled: true,
  targetUrl: `https://${HOST}/hcmUI/CandidateExperience/en/sites/CX_1/jobs`,
  refreshIntervalMinutes: 60,
  itemsFoundTotal: 0,
  itemsActiveTotal: 0,
});

function vacancy(sourceId: string, key: string): UnifiedVacancy {
  const url = `https://${HOST}/hcmUI/CandidateExperience/en/sites/CX_1/job/${key}`;
  const at = new Date().toISOString();
  return {
    id: `${sourceId}:${key}`,
    fingerprint: `${sourceId}:${key}`,
    title: `Engineer ${key}`,
    company: `Firm ${key}Q`,
    description: 'Go',
    requiredSkills: [],
    url,
    provenance: { sourceType: 'json_api', sourceId, sourceUrl: url, observedAt: at },
    publishedAt: at,
    status: 'active',
  };
}

const closers: Array<() => void> = [];
afterEach(() => {
  for (const close of closers.splice(0)) close();
  vi.restoreAllMocks();
});

/** Старый список держит 1–3; доска показала 1 и 2. Площадка отдаёт карточки из `alive`. */
async function world(alive: readonly string[]) {
  vi.spyOn(console, 'info').mockImplementation(() => undefined);
  const dir = mkdtempSync(join(tmpdir(), 'oq-old-'));
  const pool = new SqliteVacancyPoolStore({ databasePath: join(dir, 'main.db') });
  closers.push(() => pool.close());
  const asked: string[] = [];
  const engine = new MultiSourceVacancyEngine({
    sources: [source(OLD), source(BOARD)],
    pool,
    sourceQueue: true,
    recluster: { mode: 'keyed', batchSize: 10 },
    fetcher: async () => [vacancy(BOARD, '1'), vacancy(BOARD, '2')],
    workdayDetailFetch: async (address: string) => {
      asked.push(address);
      const ids = /Id=%22([^"]+?)%22/.exec(address)![1]!.split('%2C');
      const items = ids.filter((id) => alive.includes(id)).map((Id) => ({ Id }));
      return { status: 200, payload: { items, hasMore: false } };
    },
  } as never);
  pool.replaceSourceSlice(
    OLD,
    ['1', '2', '3'].map((key) => vacancy(OLD, key)),
  );
  await engine.syncSource(BOARD);
  const database = pool.transactionDatabase();
  const confirm = async () => {
    (engine as unknown as { confirmAbsentCards(p: unknown): void }).confirmAbsentCards(pool);
    await vi.waitFor(() => {
      expect(
        (engine as unknown as { absentConfirm: { running: boolean } }).absentConfirm.running,
      ).toBe(false);
    });
  };
  const open = () =>
    pool
      .loadSourceLinks(OLD)
      .map(({ id }) => id.slice(OLD.length + 1))
      .sort();
  const queued = () =>
    (database.prepare('SELECT count(*) AS n FROM vacancy_absent_queue').get() as { n: number }).n;
  return { database, confirm, open, queued, asked };
}

describe('старый список Oracle: пропавшая снимается только по ответу карточки (B911)', () => {
  it('до ответа площадки не снимается, открытая остаётся', async () => {
    const w = await world(['1', '2', '3']);
    expect(w.open()).toEqual(['1', '2', '3']);
    expect(w.queued()).toBe(1);
    await w.confirm();
    expect(w.asked).toHaveLength(1);
    expect(w.open()).toEqual(['1', '2', '3']);
  });

  it('закрытая снимается', async () => {
    const w = await world(['1', '2']);
    await w.confirm();
    expect(w.open()).toEqual(['1', '2']);
    expect(w.queued()).toBe(0);
  });

  it('контрольной нет: ждёт', async () => {
    const w = await world([]);
    w.database.exec('DELETE FROM vacancy_absent_control');
    await w.confirm();
    expect(w.asked).toHaveLength(0);
    expect(w.open()).toEqual(['1', '2', '3']);
    expect(w.queued()).toBe(1);
  });
});
