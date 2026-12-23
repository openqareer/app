import { DatabaseSync } from 'node:sqlite';
import { describe, expect, it } from 'vitest';
import { CATALOG_ENTRY_FACETS_TABLE } from '../data/catalogEntryFacets';
import {
  computeCatalogSectionFacts,
  readCatalogSectionFacts,
  SECTION_FACTS_TABLE_SQL,
} from './catalogSectionFacts';

const NOW = new Date('2026-12-20T12:00:00.000Z');

function catalog() {
  const db = new DatabaseSync(':memory:');
  db.exec(`CREATE TABLE catalog_entries (cluster_id TEXT PRIMARY KEY, status TEXT, path TEXT,
      place_slug TEXT, role_slug TEXT, company TEXT) STRICT;
    CREATE TABLE catalog_listings (id INTEGER PRIMARY KEY, listings_json TEXT NOT NULL, computed_at TEXT NOT NULL);
    ${CATALOG_ENTRY_FACETS_TABLE}`);
  db.prepare('INSERT INTO catalog_listings VALUES (1, ?, ?)').run(
    JSON.stringify([{ place: 'moscow' }, { place: 'moscow', role: 'accountant' }]),
    NOW.toISOString(),
  );
  const entry = db.prepare('INSERT INTO catalog_entries VALUES (?, ?, ?, ?, ?, ?)');
  const facet = db.prepare('INSERT INTO catalog_entry_facets VALUES (?, ?, NULL, NULL)');
  const rows: [string, string, string | null, string, string][] = [
    ['a', 'moscow', 'accountant', 'Сбер', 'remote'],
    ['b', 'moscow', 'accountant', 'Сбер', 'hybrid'],
    ['c', 'moscow', 'developer', 'Сбер', 'unknown'],
    ['d', 'moscow', 'developer', 'Яндекс', 'office'],
    ['e', 'moscow', null, 'Иван Иванович Петров', 'unknown'],
    ['f', 'berlin', 'developer', 'SAP', 'remote'],
  ];
  for (const [id, place, role, company, format] of rows) {
    entry.run(id, 'active', `/v/${id}`, place, role, company);
    facet.run(id, format);
  }
  entry.run('g', 'archived', '/v/g', 'moscow', 'accountant', 'Сбер');
  return db;
}

describe('данные раздела под списком (B889)', () => {
  it('считает работодателей и доли формата по опубликованным спискам', () => {
    const facts = computeCatalogSectionFacts(catalog(), NOW);
    expect([...facts.keys()].sort()).toEqual(['', 'moscow', 'moscow|accountant']);
    expect(facts.get('moscow')).toEqual({
      companies: [
        { name: 'Сбер', count: 3 },
        { name: 'Яндекс', count: 1 },
      ],
      formats: null,
      median: null,
      open: 5,
      computedOn: '2026-12-20',
    });
    expect(facts.get('moscow|accountant')?.formats).toBeNull();
  });

  it('при 30 вакансиях с форматом и 30 вилках считает доли и медиану, на общей странице — только Россия', () => {
    const db = catalog();
    const entry = db.prepare('INSERT INTO catalog_entries VALUES (?, ?, ?, ?, ?, ?)');
    const facet = db.prepare('INSERT INTO catalog_entry_facets VALUES (?, ?, NULL, ?)');
    for (let i = 0; i < 30; i += 1) {
      entry.run(`m${i}`, 'active', `/v/m${i}`, 'moscow', 'developer', 'Сбер');
      facet.run(`m${i}`, i % 3 === 0 ? 'remote' : 'office', 100_000 + i * 1000);
      // Берлин: вилки втрое выше, в общую медиану не входят.
      entry.run(`b${i}`, 'active', `/v/b${i}`, 'berlin', 'developer', 'SAP');
      facet.run(`b${i}`, 'office', 900_000);
    }
    db.prepare('UPDATE catalog_listings SET listings_json = ?').run(
      JSON.stringify([{ place: 'moscow' }, { place: 'berlin' }]),
    );
    const facts = computeCatalogSectionFacts(db, NOW);
    const moscow = facts.get('moscow')!;
    expect(moscow.median).toMatchObject({ rubPerMonth: 115_000, sample: 30 });
    expect(moscow.median?.lower).toBeLessThan(115_000);
    expect(moscow.median?.upper).toBeGreaterThan(115_000);
    expect(moscow.formats?.sample).toBeGreaterThanOrEqual(30);
    expect(moscow.companies[0]).toEqual({ name: 'Сбер', count: 33 });
    expect(facts.get('berlin')?.median?.rubPerMonth).toBe(900_000);
    expect(facts.get('')?.median).toMatchObject({ rubPerMonth: 115_000, sample: 30 });
  });

  it('топ работодателей — три', () => {
    const db = catalog();
    const entry = db.prepare('INSERT INTO catalog_entries VALUES (?, ?, ?, ?, ?, ?)');
    const facet = db.prepare('INSERT INTO catalog_entry_facets VALUES (?, ?, NULL, NULL)');
    for (const name of ['Озон', 'Лента', 'Тинькофф']) {
      entry.run(`x${name}`, 'active', `/v/${name}`, 'moscow', 'developer', name);
      facet.run(`x${name}`, 'unknown');
    }
    expect(computeCatalogSectionFacts(db, NOW).get('moscow')?.companies).toHaveLength(3);
  });

  it('частное лицо в работодателях не называется', () => {
    const names = computeCatalogSectionFacts(catalog(), NOW)
      .get('moscow')
      ?.companies.map((company) => company.name);
    expect(names).not.toContain('Иван Иванович Петров');
  });

  it('до первого расчёта читать нечего, потом — строка по ключу', () => {
    const db = catalog();
    expect(readCatalogSectionFacts(db, { place: 'moscow' })).toBeUndefined();
    db.exec(SECTION_FACTS_TABLE_SQL);
    db.prepare('INSERT INTO catalog_section_facts VALUES (?, ?, ?)').run(
      'moscow',
      JSON.stringify({ open: 1 }),
      NOW.toISOString(),
    );
    expect(readCatalogSectionFacts(db, { place: 'moscow' })).toEqual({ open: 1 });
    expect(readCatalogSectionFacts(db, { place: 'berlin' })).toBeUndefined();
  });

  it('без списков или без каталога ничего не считает', () => {
    expect(computeCatalogSectionFacts(new DatabaseSync(':memory:'), NOW).size).toBe(0);
  });
});
