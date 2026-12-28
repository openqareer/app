import { DatabaseSync } from 'node:sqlite';
import { describe, expect, it, vi } from 'vitest';
import { COMPANY_DIRECTORY_MIGRATION } from '../../data/companyDirectorySchema';
import { applyCurationLayer } from '../curation/curationSchema';
import type { FreehireCompanyCard } from '../freehire/freehireClient';
import { answerTotals } from './boardNameAnswers';
import { BoardNameJob } from './boardNameJob';
import { PLACEMENT_TABLES } from '../placement/placementSchema';

const HEX = '4028f88b2456f3b601247ccb93d40fa2';
const MOVED = '8a7883d07f9a03d1017f9e412043007d';

function seed(): DatabaseSync {
  const db = new DatabaseSync(':memory:');
  db.exec(COMPANY_DIRECTORY_MIGRATION);
  db.exec('ALTER TABLE company_directory ADD COLUMN evidence TEXT');
  db.exec(PLACEMENT_TABLES);
  db.exec(`CREATE INDEX IF NOT EXISTS idx_company_directory_board ON company_directory(ats_provider, ats_slug);
    CREATE TABLE vacancy_pool (id TEXT PRIMARY KEY, source_id TEXT, payload TEXT);
    CREATE TABLE vacancy_pool_index (id TEXT PRIMARY KEY, source_id TEXT, expired INTEGER, observed_ms INTEGER);
    CREATE INDEX vacancy_pool_index_source ON vacancy_pool_index(source_id, observed_ms) WHERE expired = 0;`);
  applyCurationLayer(db);
  const add = db.prepare(
    `INSERT INTO company_directory (company_key, company_name, source_type, ats_provider, ats_slug,
       status, created_at, updated_at, evidence)
     VALUES (?, ?, 'ats_direct', ?, ?, 'active', 'x', 'x', ?)`,
  );
  const evidence = (value: string) => JSON.stringify({ freehire: { value } });
  add.run('reef', '21843', 'jobappnetwork', '21843', null);
  add.run('torani', HEX, 'paycor', HEX, evidence('torani'));
  add.run('moved', MOVED, 'paycor', MOVED, evidence('other'));
  add.run('digits', '1440', 'jobappnetwork', '999', null);
  add.run('torani-old', 'Torani', 'greenhouse', 'torani', null);
  db.prepare('INSERT INTO vacancy_pool VALUES (?, ?, ?)').run('v', 'ats-jobappnetwork-21843', '{}');
  db.prepare('INSERT INTO vacancy_pool_index VALUES (?, ?, 0, 1)').run(
    'v',
    'ats-jobappnetwork-21843',
  );
  return db;
}

const card = (name: string, board: string): FreehireCompanyCard =>
  ({
    slug: name.toLowerCase(),
    name,
    jobs: [
      {
        source: 'paycor',
        url: `https://recruitingbypaycor.com/career/JobIntroduction.action?clientId=${board}&id=1`,
      },
    ],
  }) as unknown as FreehireCompanyCard;

function setup(mode: 'count' | 'on', clientNames: readonly string[] = ['Winona PR'], limit = 50) {
  const fetchImpl = vi.fn(async () =>
    Response.json({
      hits: {
        total: clientNames.length,
        hits: clientNames.map((clientName) => ({ _source: { clientName } })),
      },
    }),
  );
  const rename = vi.fn();
  const log = vi.fn();
  const db = seed();
  const job = new BoardNameJob(
    db,
    { mode, limit },
    {
      fetchImpl: fetchImpl as unknown as typeof fetch,
      companyCard: async (slug) =>
        slug === 'torani' ? card('Torani', HEX) : card('Other Co', 'f'.repeat(32)),
      rename,
      log,
    },
  );
  return { job, rename, fetchImpl, log, db };
}

describe('BoardNameJob (B969)', () => {
  it('names from clientName and from a FreeHire card that lists the same client id', async () => {
    const { job, rename } = setup('on');
    expect(await job.tick()).toMatchObject({ named: 2, unnamed: 1, namesakes: 1, rows: 1 });
    expect(rename.mock.calls).toEqual([
      ['reef', 'Winona PR'],
      ['torani', 'Torani'],
    ]);
  });

  it('leaves a client id with several employers and lists them', async () => {
    const { job, rename } = setup('on', ['A Foods', 'B Foods']);
    expect(await job.tick()).toMatchObject({ mixed: 1 });
    expect(rename).not.toHaveBeenCalledWith('reef', expect.anything());
  });

  it('writes nothing in count mode and asks each company once', async () => {
    const { job, rename } = setup('count');
    expect(await job.tick()).toMatchObject({ named: 2 });
    expect(await job.tick()).toBeUndefined();
    expect(rename).not.toHaveBeenCalled();
  });

  it('asks again after a failed request', async () => {
    const { job, fetchImpl, rename } = setup('on');
    fetchImpl.mockResolvedValueOnce(new Response('', { status: 503 }));
    expect(await job.tick()).toMatchObject({ failed: 1 });
    expect(rename).not.toHaveBeenCalledWith('reef', expect.anything());
  });

  it('leaves a platform alone after it refused', async () => {
    const { job, fetchImpl, rename } = setup('on');
    fetchImpl.mockResolvedValueOnce(new Response('', { status: 429 }));
    await job.tick();
    expect(fetchImpl).toHaveBeenCalledTimes(1);
    expect(rename).toHaveBeenCalledWith('torani', 'Torani');
  });

  it('keeps the totals and does not ask again after a restart', async () => {
    const { job, db } = setup('count');
    await job.tick();
    const fetchImpl = vi.fn();
    const again = new BoardNameJob(
      db,
      { mode: 'count', limit: 50 },
      { fetchImpl, companyCard: async () => null, rename: vi.fn(), log: vi.fn() },
    );
    expect(await again.tick()).toBeUndefined();
    expect(fetchImpl).not.toHaveBeenCalled();
    expect(answerTotals(db)).toMatchObject({ named: 2, unnamed: 1, namesakes: 1, rows: 1 });
  });

  it('renames nothing past the limit', async () => {
    const { job, rename } = setup('on', ['Winona PR'], 0);
    expect(await job.tick()).toBeUndefined();
    expect(rename).not.toHaveBeenCalled();
  });
});

describe('BoardNameJob: clients without an employer name (B969)', () => {
  it.each(['count', 'on'] as const)(
    '%s: a listed client id is not asked and not renamed',
    async (mode) => {
      const { job, rename, fetchImpl, db } = setup(
        mode,
        ['Supply Chain'],
        Number.POSITIVE_INFINITY,
      );
      db.prepare(
        "UPDATE company_directory SET company_name = '14637', ats_slug = '14637' WHERE company_key = 'reef'",
      ).run();
      await job.tick();
      expect(fetchImpl).not.toHaveBeenCalled();
      expect(rename.mock.calls.map(([key]) => key)).not.toContain('reef');
      expect(
        db.prepare("SELECT kind, name FROM board_name_answer WHERE company_key = 'reef'").get(),
      ).toMatchObject({ kind: 'none', name: null });
    },
  );

  it('does not set a name recorded for a listed client before the list', async () => {
    const { job, rename, db } = setup('on', ['Supply Chain']);
    db.prepare(
      "UPDATE company_directory SET company_name = '14637', ats_slug = '14637' WHERE company_key = 'reef'",
    ).run();
    db.prepare(
      "INSERT INTO board_name_answer VALUES ('reef', 'jobappnetwork', '14637', 'name', 'Supply Chain', NULL, 1, 1, 1)",
    ).run();
    await job.tick();
    expect(rename.mock.calls.map(([key]) => key)).not.toContain('reef');
  });
});
