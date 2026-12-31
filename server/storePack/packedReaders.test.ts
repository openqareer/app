/** B878: каждый читатель карточек получает со сжатой строки то же, что с обычной. */
import { DatabaseSync } from 'node:sqlite';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CompanySourceBackfill } from '../companyDirectory/companySources/companySourceBackfill';
import { openCompanySourceDb } from '../companyDirectory/companySources/companySourceTestDb';
import { runFreehireCandidateReconcileTick } from '../companyDirectory/freehire/freehirePagesSchedule';
import { countUnresolvedApplyUrlJobs } from '../companyDirectory/freehire/unresolvedApplyUrlJobs';
import { resolveCompanyFromAggregator } from '../companyDirectory/placement/aggregatorCompanyResolve';
import { PLACEMENT_TABLES } from '../companyDirectory/placement/placementSchema';
import { DirectAtsDiscovery } from '../companyDirectory/siteDiscovery/directAtsDiscovery';
import { readPendingPage } from '../companyDirectory/siteDiscovery/siteDiscovery';
import { COMPANY_DIRECTORY_MIGRATION } from '../data/companyDirectorySchema';
import { isPackedEvidence, packEvidence } from './packedFields';

const opened: DatabaseSync[] = [];
afterEach(() => {
  for (const db of opened.splice(0)) db.close();
});

const CARDS = 'freehire_company_source_candidates';
const VIEWS = ['обычная', 'сжатая'] as const;
type View = (typeof VIEWS)[number];

/** Добавляет карточкам длинное поле, чтобы сжатие было выгодно, и сжимает их по просьбе теста. */
function store(db: DatabaseSync, view: View): void {
  const rows = db.prepare(`SELECT slug, evidence FROM ${CARDS}`).all() as {
    slug: string;
    evidence: string;
  }[];
  for (const { slug, evidence } of rows) {
    const text = JSON.stringify({ ...JSON.parse(evidence), about: 'описание '.repeat(200) });
    const stored = view === 'сжатая' ? packEvidence(text) : text;
    expect(isPackedEvidence(stored)).toBe(view === 'сжатая');
    db.prepare(`UPDATE ${CARDS} SET evidence = ? WHERE slug = ?`).run(stored, slug);
  }
}

function directory(cards: Readonly<Record<string, unknown>>): DatabaseSync {
  const db = new DatabaseSync(':memory:');
  opened.push(db);
  db.exec(COMPANY_DIRECTORY_MIGRATION);
  db.exec('ALTER TABLE company_directory ADD COLUMN evidence TEXT');
  db.exec(PLACEMENT_TABLES);
  db.exec(
    `CREATE TABLE ${CARDS} (slug TEXT PRIMARY KEY, evidence TEXT NOT NULL, fetched_at TEXT NOT NULL) STRICT`,
  );
  for (const [slug, card] of Object.entries(cards))
    db.prepare(`INSERT INTO ${CARDS} VALUES (?, ?, '2026-12-15T10:00:00Z')`).run(
      slug,
      JSON.stringify(card),
    );
  return db;
}

describe.each(VIEWS)('%s карточка', (view) => {
  it('источники компании: ссылка-пример и связь по имени на карточке', () => {
    const t = openCompanySourceDb();
    opened.push(t.db);
    t.company('acme');
    t.card('acme', [{ source: 'shine', resolvedUrl: 'https://www.shine.com/jobs/3' }]);
    t.company('umbrella', { company_name: 'Umbrella Group' });
    t.ownerless('umbrella', 'Umbrella Group', [
      { source: 'shine', resolvedUrl: 'https://www.shine.com/jobs/4' },
    ]);
    store(t.db, view);
    const pass = new CompanySourceBackfill(t.db, { mode: 'on', chunk: 2 });
    for (let step = 0; step < 100 && !pass.step().done; step += 1);
    expect(t.rows()).toMatchObject([
      { company: 'acme', source: 'shine', example: 'https://www.shine.com/jobs/3' },
      { company: 'umbrella', source: 'shine', example: 'https://www.shine.com/jobs/4' },
    ]);
  });

  it('поиск сайтов видит доски карточки и проверяет их прямые ссылки', async () => {
    const db = directory({
      beta: {
        boards: [{ provider: 'lever', slug: 'beta' }],
        jobs: [{ url: 'https://jobs.eu.lever.co/Beta/1' }],
      },
      gamma: { boards: [], jobs: [] },
    });
    for (const key of ['beta', 'gamma'])
      db.prepare(
        `INSERT INTO company_directory (company_key, company_name, source_type, evidence, created_at, updated_at)
         VALUES (?, ?, 'linkedin_guest', ?, '2026-11-09', '2026-11-09')`,
      ).run(
        key,
        key,
        JSON.stringify({ freehire: { value: key }, siteDiscovery: { how: 'B643-9' } }),
      );
    store(db, view);
    const count = vi.fn(async () => 3);
    const direct = new DirectAtsDiscovery(db, count);
    const pending = readPendingPage(db, '', 10, 0);
    expect(pending.map(({ companyKey }) => companyKey)).toEqual(['beta']);
    expect(await direct.probe(pending[0]!, new Date('2026-12-31T00:00:00Z'))).toEqual({
      checked: 1,
      live: 1,
    });
    expect(count).toHaveBeenCalledWith('lever', 'eu-Beta');
  });

  it('компания из агрегатора берёт сайт с карточки', () => {
    const db = directory({ acme: { name: 'Acme Works', website: 'https://acme.example/' } });
    db.prepare(`UPDATE ${CARDS} SET slug = 'acme-works'`).run();
    store(db, view);
    resolveCompanyFromAggregator(
      db,
      { company: 'Acme Works', sourceId: 'shine', sampleVacancyId: 'shine-1' },
      1_731_750_000_000,
    );
    expect(db.prepare('SELECT company_key, website_url FROM company_directory').all()).toEqual([
      { company_key: 'acme-works', website_url: expect.stringContaining('acme.example') },
    ]);
  });

  it('сверка карточек заводит компанию', () => {
    const db = directory({
      acme: {
        slug: 'acme',
        name: 'Acme Works',
        website: 'https://acme.example/',
        jobs: [{ source: 'lever', url: 'https://jobs.lever.co/acme/1' }],
      },
    });
    store(db, view);
    const { totals } = runFreehireCandidateReconcileTick(db, undefined, 10);
    expect(totals).toMatchObject({ read: 1, skipped: 0 });
    expect(db.prepare('SELECT company_name FROM company_directory').all()).toEqual([
      { company_name: 'Acme Works' },
    ]);
  });

  it('список обхода считает вакансии с неразобранной ссылкой', () => {
    const db = directory({
      a: {
        jobs: [
          { applyUrl: 'https://x.example/1' },
          { applyUrl: 'https://x.example/2', url: null, resolvedUrl: '' },
          { applyUrl: 'https://x.example/3', url: 'https://y.example' },
          { applyUrl: 'https://x.example/4', resolvedUrl: 'https://y.example' },
          { url: 'https://y.example' },
        ],
      },
      b: { name: 'без вакансий' },
      c: { jobs: null },
    });
    store(db, view);
    expect(countUnresolvedApplyUrlJobs(db)).toBe(2);
  });
});
