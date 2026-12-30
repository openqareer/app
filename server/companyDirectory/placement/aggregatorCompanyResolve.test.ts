import { DatabaseSync } from 'node:sqlite';
import { describe, expect, it } from 'vitest';
import { PLACEMENT_TABLES } from './placementSchema';
import { companyKeyFromName, resolveCompanyFromAggregator, updateCompanySiteFromAggregator } from './aggregatorCompanyResolve';
import { AggregatorCompanyBackfill } from './aggregatorBackfill';
import { VACANCY_CLUSTER_INPUT_TABLE, VACANCY_POOL_INDEX_TABLE } from '../../data/sqliteSchema';

function setupDb(): DatabaseSync {
  const db = new DatabaseSync(':memory:');
  db.exec(`CREATE TABLE company_directory (
    company_key TEXT PRIMARY KEY,
    company_name TEXT NOT NULL,
    website_url TEXT,
    careers_url TEXT,
    linkedin_url TEXT,
    linkedin_org_id TEXT,
    source_type TEXT NOT NULL,
    ats_provider TEXT,
    ats_slug TEXT,
    status TEXT NOT NULL DEFAULT 'active',
    geo TEXT,
    industry TEXT,
    domain_group TEXT,
    notes TEXT,
    evidence TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );`);
  db.exec(PLACEMENT_TABLES);
  db.exec(VACANCY_POOL_INDEX_TABLE + VACANCY_CLUSTER_INPUT_TABLE);
  return db;
}

describe('resolveCompanyFromAggregator', () => {
  it('auto-resolves an unlinked company when employerSite is present', () => {
    const db = setupDb();
    const nowMs = 1731750000000;
    const resolved = resolveCompanyFromAggregator(
      db,
      {
        company: 'ООО Россети Урал',
        site: 'https://rosseti-ural.ru/career/',
        sourceId: 'src-trudvsem',
        sampleVacancyId: 'tv-1',
      },
      nowMs,
    );

    expect(resolved).toEqual({ companyKey: 'rosseti-ural', how: 'exact_name' });

    const dirRow = db.prepare('SELECT company_key, company_name, website_url, source_type, status FROM company_directory WHERE company_key = ?')
      .get('rosseti-ural') as Record<string, string>;
    expect(dirRow).toEqual({
      company_key: 'rosseti-ural',
      company_name: 'ООО Россети Урал',
      website_url: 'https://rosseti-ural.ru/',
      source_type: 'corporate_portal',
      status: 'active',
    });

    const placements = db.prepare('SELECT placement_id, company_key, type, priority, discovered_by FROM company_placement WHERE company_key = ?')
      .all('rosseti-ural');
    expect(placements).toEqual([
      { placement_id: 'site:rosseti-ural.ru', company_key: 'rosseti-ural', type: 'employer_site', priority: 1, discovered_by: 'aggregator_site' },
    ]);

    const queueRow = db.prepare('SELECT name_key, company_name, status, sample_vacancy_id FROM company_discovery_queue WHERE name_key = ?')
      .get('rosseti-ural') as Record<string, string>;
    expect(queueRow).toEqual({
      name_key: 'rosseti-ural',
      company_name: 'ООО Россети Урал',
      status: 'resolved',
      sample_vacancy_id: 'tv-1',
    });
  });

  it('records hh employer placement when employerId is present', () => {
    const db = setupDb();
    const nowMs = 1731750000000;
    const resolved = resolveCompanyFromAggregator(
      db,
      {
        company: 'Яндекс Крауд',
        site: 'https://crowd.yandex.ru/',
        employerId: '9498112',
        sourceId: 'src-hh-search',
        sampleVacancyId: 'hh-1',
      },
      nowMs,
    );

    expect(resolved).toEqual({ companyKey: 'yandeks-kraud', how: 'exact_name' });

    const placements = db.prepare('SELECT placement_id, company_key, type, priority FROM company_placement WHERE company_key = ? ORDER BY priority')
      .all('yandeks-kraud');
    expect(placements).toEqual([
      { placement_id: 'site:crowd.yandex.ru', company_key: 'yandeks-kraud', type: 'employer_site', priority: 1 },
      { placement_id: 'hh:9498112', company_key: 'yandeks-kraud', type: 'aggregator', priority: 4 },
    ]);
  });

  const addFreehireCard = (db: DatabaseSync, slug: string, name: string, website: string) => {
    db.exec(
      `CREATE TABLE IF NOT EXISTS freehire_company_source_candidates (slug TEXT PRIMARY KEY, evidence TEXT NOT NULL, fetched_at TEXT NOT NULL)`,
    );
    db.prepare(`INSERT INTO freehire_company_source_candidates VALUES (?, ?, ?)`).run(
      slug,
      JSON.stringify({ slug, name, website, boards: [{ provider: 'greenhouse', slug }] }),
      '2026-11-16T10:00:00Z',
    );
  };
  const nowMs = 1731750000000;
  const siteOf = (db: DatabaseSync, key: string) =>
    db.prepare('SELECT website_url FROM company_directory WHERE company_key = ?').get(key);
  const placementsOf = (db: DatabaseSync, key: string) =>
    db
      .prepare('SELECT placement_id FROM company_placement WHERE company_key = ? ORDER BY placement_id')
      .all(key)
      .map((row) => row.placement_id);

  const addCompany = (db: DatabaseSync, key: string, name: string) =>
    db.prepare(
      `INSERT INTO company_directory (company_key, company_name, source_type, created_at, updated_at)
       VALUES (?, ?, 'ats_direct', '2026-11-11', '2026-11-11')`,
    ).run(key, name);
  const companiesOf = (db: DatabaseSync) =>
    db.prepare('SELECT company_key FROM company_directory ORDER BY company_key').all().map((row) => row.company_key);
  const agricola = { company: 'SLC Agrícola', sourceId: 'ats-gupy-slcagricola', sampleVacancyId: 'gupy-1' };

  it.each([
    ['SLC Agrícola', 'slc-agricola'],
    ['SLC Agri\u0301cola', 'slc-agricola'],
    ['Nestlé S.A.', 'nestle-s-a'],
    ['Técnico Ação Ltd', 'tecnico-acao'],
    ['Йогурт и Ёлка', 'yogurt-i-yolka'],
    ['Sá Cavalcante', 'sa-cavalcante'],
    ['Estácio de Sá', 'estacio-de-sa'],
    ['Vestas Ås', 'vestas-as'],
    ['Có Mới', 'co-moi'],
    ['Mærsk', 'maersk'],
    ['Ørsted A/S', 'orsted'],
    ['Łukasz', 'lukasz'],
    ['Straßen AG', 'strassen'],
    ['Işık', 'isik'],
    ['Đà Nẵng', 'da-nang'],
    ['Bær AS', 'baer'],
  ])('keeps the accented letters of «%s» in the key', (name, key) => {
    expect(companyKeyFromName(name)).toBe(key);
  });

  it('a name with an accent joins its company instead of making a second one', () => {
    const db = setupDb();
    addCompany(db, 'slc-agricola', 'SLC Agrícola');
    addFreehireCard(db, 'slc-agricola', 'SLC Agricola', 'https://slcagricola.com.br/');
    expect(resolveCompanyFromAggregator(db, agricola, nowMs)).toEqual({ companyKey: 'slc-agricola', how: 'exact_name' });
    expect(companiesOf(db)).toEqual(['slc-agricola']);
  });

  it('a company known only under the key with the lost letter gets no second record', () => {
    const db = setupDb();
    addCompany(db, 'slc-agrcola', 'SLC Agrícola');
    const resolved = resolveCompanyFromAggregator(db, { ...agricola, site: 'https://slcagricola.com.br/' }, nowMs);
    expect(resolved?.companyKey).toBe('slc-agrcola');
    expect(companiesOf(db)).toEqual(['slc-agrcola']);
  });

  it('another company under the key with the lost letter is not taken', () => {
    const db = setupDb();
    addCompany(db, 'caf', 'CAF');
    const resolved = resolveCompanyFromAggregator(
      db,
      { ...agricola, company: 'Café', site: 'https://cafe.example.com/' },
      nowMs,
    );
    expect(resolved?.companyKey).toBe('cafe');
    expect(companiesOf(db)).toEqual(['caf', 'cafe']);
  });

  it.each([
    ['Sá Cavalcante', 'cavalcante', 'Cavalcante', 'sa-cavalcante'],
    ['Vestas Ås', 'vestas', 'Vestas', 'vestas-as'],
  ])('«%s» does not go to the company %s', (company, key, name, own) => {
    const db = setupDb();
    addCompany(db, key, name);
    addFreehireCard(db, key, name, `https://${key}.com/`);
    expect(resolveCompanyFromAggregator(db, { ...agricola, company }, nowMs)).toBeNull();
    const resolved = resolveCompanyFromAggregator(db, { ...agricola, company, site: 'https://own.example.com/' }, nowMs);
    expect(resolved?.companyKey).toBe(own);
  });

  it('an accented name whose key belongs to a company with another name waits in the queue', () => {
    const db = setupDb();
    addCompany(db, 'cafe', 'Cafe Group');
    const site = 'https://cafe.example.com/';
    expect(resolveCompanyFromAggregator(db, { ...agricola, company: 'Café', site }, nowMs)).toBeNull();
    expect(companiesOf(db)).toEqual(['cafe']);
    expect(siteOf(db, 'cafe')).toEqual({ website_url: null });
    expect(db.prepare('SELECT name_key, status FROM company_discovery_queue').all()).toEqual([
      { name_key: 'cafe', status: 'pending' },
    ]);
  });

  it.each([
    ['Mærsk', 'mrsk'],
    ['Sá Cavalcante', 's-cavalcante'],
  ])('«%s» is found under its older key', (company, key) => {
    const db = setupDb();
    addCompany(db, key, company);
    const resolved = resolveCompanyFromAggregator(db, { ...agricola, company, site: 'https://own.example.com/' }, nowMs);
    expect(resolved?.companyKey).toBe(key);
    expect(companiesOf(db)).toEqual([key]);
  });

  it('a vacancy linked to the older double keeps its link', () => {
    const db = setupDb();
    addCompany(db, 'slc-agricola', 'SLC Agrícola');
    addCompany(db, 'slc-agrcola', 'SLC Agrícola');
    db.prepare(
      `INSERT INTO vacancy_company (vacancy_id, company_key, match_how, linked_at) VALUES ('gupy-1', 'slc-agrcola', 'exact_name', 1)`,
    ).run();
    expect(resolveCompanyFromAggregator(db, agricola, nowMs)).toEqual({
      companyKey: 'slc-agrcola',
      how: 'exact_name',
      keptLink: true,
    });
  });

  it('takes the site and boards from the FreeHire card of the company itself', () => {
    const db = setupDb();
    addFreehireCard(db, 'uzum-technologies', 'Uzum Technologies', 'https://uzum.com');

    const resolved = resolveCompanyFromAggregator(
      db,
      { company: 'Uzum Technologies', sourceId: 'src-hh-search', sampleVacancyId: 'hh-uzum' },
      nowMs,
    );

    expect(resolved).toEqual({ companyKey: 'uzum-technologies', how: 'exact_name' });
    expect(siteOf(db, 'uzum-technologies')).toEqual({ website_url: 'https://uzum.com/' });
    expect(placementsOf(db, 'uzum-technologies')).toEqual([
      'ats:greenhouse:uzum-technologies',
      'site:uzum.com',
    ]);
  });

  it('B907: a card that shares only the first word gives neither site nor boards', () => {
    const db = setupDb();
    addFreehireCard(db, 'wave', 'Wave', 'https://wave.com');

    const byName = resolveCompanyFromAggregator(
      db,
      { company: 'Wave Logistic', sourceId: 'src-indeed', sampleVacancyId: 'in-1' },
      nowMs,
    );
    const byEmployer = resolveCompanyFromAggregator(
      db,
      { company: 'Wave auto', employerId: '13190517', sourceId: 'src-hh-search' },
      nowMs,
    );

    expect(byName).toBeNull();
    expect(siteOf(db, 'wave-logistic')).toBeUndefined();
    expect(byEmployer).toEqual({ companyKey: 'wave-auto', how: 'exact_name' });
    expect(siteOf(db, 'wave-auto')).toEqual({ website_url: null });
    expect(placementsOf(db, 'wave-auto')).toEqual(['hh:13190517']);
  });

  it.each([
    ['SA Recycling', 'recycling', 'Recycling'],
    ['Alchemy Group', 'alchemy', 'Alchemy'],
    ['AS Roma', 'roma', 'Roma'],
  ])('B907: «%s» does not take the card of «%s»', (company, slug, cardName) => {
    const db = setupDb();
    addFreehireCard(db, slug, cardName, `https://${slug}.com`);

    expect(resolveCompanyFromAggregator(db, { company, sourceId: 'src-indeed' }, nowMs)).toBeNull();
    expect(db.prepare('SELECT count(*) AS n FROM company_directory').get()).toEqual({ n: 0 });
  });

  it.each([
    ['Goldbelt', 'goldbelt', 'Goldbelt, Inc.'],
    ['ООО Самокат', 'samokat', 'Самокат'],
    ['KERNEL S.A.', 'kernel', 'Kernel'],
    ['Härtha GmbH', 'haertha', 'Härtha'],
  ])('B907: «%s» takes its own card written as «%s» «%s»', (company, slug, cardName) => {
    const db = setupDb();
    for (const key of new Set([slug, companyKeyFromName(company)]))
      addFreehireCard(db, key, cardName, `https://${slug}.com`);

    const resolved = resolveCompanyFromAggregator(db, { company, sourceId: 'src-indeed' }, nowMs);

    expect(resolved && siteOf(db, resolved.companyKey)).toEqual({ website_url: `https://${slug}.com/` });
  });

  it('B907: an address recorded earlier stays when no site is found now', () => {
    const db = setupDb();
    addFreehireCard(db, 'wave', 'Wave', 'https://wave.com');
    db.prepare(
      `INSERT INTO company_directory (company_key, company_name, website_url, careers_url, source_type, created_at, updated_at)
       VALUES ('wave-auto', 'Wave auto', 'https://wave-auto.ru/', 'https://wave-auto.ru/jobs', 'corporate_portal', '2026-11-01', '2026-11-01')`,
    ).run();

    resolveCompanyFromAggregator(
      db,
      { company: 'Wave auto', employerId: '13190517', sourceId: 'src-hh-search' },
      nowMs,
    );

    expect(
      db
        .prepare(`SELECT website_url, careers_url, source_type, status FROM company_directory WHERE company_key = 'wave-auto'`)
        .get(),
    ).toEqual({
      website_url: 'https://wave-auto.ru/',
      careers_url: 'https://wave-auto.ru/jobs',
      source_type: 'corporate_portal',
      status: 'active',
    });
  });

  it('enqueues unlinked company without site into company_discovery_queue as pending', () => {
    const db = setupDb();
    const nowMs = 1731750000000;
    const resolved = resolveCompanyFromAggregator(
      db,
      {
        company: 'Неизвестная Компания Продакшн',
        sourceId: 'src-trudvsem',
        sampleVacancyId: 'tv-unknown',
      },
      nowMs,
    );

    expect(resolved).toBeNull();

    const queueRow = db.prepare('SELECT name_key, vacancies_count, status FROM company_discovery_queue WHERE name_key = ?')
      .get('neizvestnaya-kompaniya-prodakshn') as Record<string, unknown>;
    expect(queueRow).toEqual({
      name_key: 'neizvestnaya-kompaniya-prodakshn',
      vacancies_count: 1,
      status: 'pending',
    });

    // Calling again increments vacancies_count
    resolveCompanyFromAggregator(
      db,
      {
        company: 'Неизвестная Компания Продакшн',
        sourceId: 'src-trudvsem',
        sampleVacancyId: 'tv-unknown-2',
      },
      nowMs + 1000,
    );
    const updated = db.prepare('SELECT vacancies_count, sample_vacancy_id FROM company_discovery_queue WHERE name_key = ?')
      .get('neizvestnaya-kompaniya-prodakshn') as Record<string, unknown>;
    expect(updated).toEqual({
      vacancies_count: 2,
      sample_vacancy_id: 'tv-unknown-2',
    });
  });

  it('skips individuals and generic names', () => {
    const db = setupDb();
    const nowMs = 1731750000000;
    expect(resolveCompanyFromAggregator(db, { company: 'Иванов Иван', employerIsPerson: true, sourceId: 'src-hh-search' }, nowMs)).toBeNull();
    expect(resolveCompanyFromAggregator(db, { company: 'Конфиденциально', sourceId: 'src-hh-search' }, nowMs)).toBeNull();
    expect(resolveCompanyFromAggregator(db, { company: 'Частный работодатель', sourceId: 'src-hh-search' }, nowMs)).toBeNull();
    expect(db.prepare('SELECT count(*) as count FROM company_discovery_queue').get()).toEqual({ count: 0 });
  });

  it('updates company_directory website_url for already linked companies when NULL', () => {
    const db = setupDb();
    db.prepare(`INSERT INTO company_directory (company_key, company_name, source_type, created_at, updated_at) VALUES ('alfa', 'Альфа', 'aggregator', '2026-11-01', '2026-11-01')`).run();

    const nowMs = 1731750000000;
    updateCompanySiteFromAggregator(db, 'alfa', 'https://alfabank.ru/careers/', nowMs);

    const dirRow = db.prepare('SELECT website_url FROM company_directory WHERE company_key = ?').get('alfa') as { website_url: string };
    expect(dirRow.website_url).toBe('https://alfabank.ru/');

    const placement = db.prepare('SELECT placement_id, type FROM company_placement WHERE company_key = ?').get('alfa');
    expect(placement).toEqual({ placement_id: 'site:alfabank.ru', type: 'employer_site' });
  });

  it('integration: AggregatorCompanyBackfill with autoResolve links unlinked vacancy with site and creates company', () => {
    const db = setupDb();
    const add = (id: string, source: string, json: object) => {
      db.prepare(`INSERT INTO vacancy_pool_index (id, source_id, is_active, url, search_text, expired) VALUES (?, ?, 1, 'u', '', 0)`).run(id, source);
      db.prepare('INSERT INTO vacancy_cluster_input (id, cluster_json) VALUES (?, ?)').run(id, JSON.stringify(json));
    };
    add('tv-1', 'src-trudvsem', { company: 'ООО Россети Урал', employerSite: 'https://rosseti-ural.ru/career/' });
    add('tv-2', 'src-trudvsem', { company: 'ООО Россети Урал', employerSite: 'https://rosseti-ural.ru/career/' });

    const backfill = new AggregatorCompanyBackfill(db, { chunk: 10, autoResolve: true });
    for (let i = 0; i < 10; i++) {
      if (backfill.step().done) break;
    }

    const links = db.prepare('SELECT vacancy_id, company_key, match_how FROM vacancy_company ORDER BY vacancy_id').all();
    expect(links).toEqual([
      { vacancy_id: 'tv-1', company_key: 'rosseti-ural', match_how: 'exact_name' },
      { vacancy_id: 'tv-2', company_key: 'rosseti-ural', match_how: 'exact_name' },
    ]);

    const company = db.prepare('SELECT company_key, company_name, website_url FROM company_directory WHERE company_key = ?').get('rosseti-ural') as Record<string, string>;
    expect(company).toMatchObject({
      company_key: 'rosseti-ural',
      company_name: 'ООО Россети Урал',
      website_url: 'https://rosseti-ural.ru/',
    });
  });

  it('B907: a vacancy linked earlier keeps its company, a new loose name gets no link', () => {
    const db = setupDb();
    db.exec(
      `CREATE TABLE freehire_company_source_candidates (slug TEXT PRIMARY KEY, evidence TEXT NOT NULL, fetched_at TEXT NOT NULL)`,
    );
    db.prepare(
      `INSERT INTO company_directory (company_key, company_name, website_url, source_type, created_at, updated_at)
       VALUES ('ava-studio', 'AVA studio', 'https://ava.com/', 'corporate_portal', '2026-11-01', '2026-11-01')`,
    ).run();
    const backfill = new AggregatorCompanyBackfill(db, { chunk: 10, autoResolve: true });
    const add = (id: string) => {
      db.prepare(
        `INSERT INTO vacancy_pool_index (id, source_id, is_active, url, search_text, expired) VALUES (?, 'src-hh-search', 1, 'u', '', 0)`,
      ).run(id);
      db.prepare('INSERT INTO vacancy_cluster_input (id, cluster_json) VALUES (?, ?)').run(
        id,
        JSON.stringify({ company: 'Ава Студио' }),
      );
    };
    add('hh-1');
    add('hh-2');
    db.prepare(
      `INSERT INTO vacancy_company (vacancy_id, company_key, match_how, linked_at) VALUES ('hh-1', 'ava-studio', 'exact_name_single_word', 1)`,
    ).run();

    for (let i = 0; i < 10; i++) {
      if (backfill.step().done) break;
    }

    expect(db.prepare('SELECT vacancy_id, company_key, match_how FROM vacancy_company').all()).toEqual([
      { vacancy_id: 'hh-1', company_key: 'ava-studio', match_how: 'exact_name_single_word' },
    ]);
  });
});
