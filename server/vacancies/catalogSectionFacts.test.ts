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
  const facet = db.prepare('INSERT INTO catalog_entry_facets VALUES (?, ?, NULL)');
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
    expect([...facts.keys()].sort()).toEqual(['moscow', 'moscow|accountant']);
    expect(facts.get('moscow')).toEqual({
      companies: [
        { name: 'Сбер', count: 3 },
        { name: 'Яндекс', count: 1 },
      ],
      formats: { remote: 1, hybrid: 1, office: 1, sample: 3 },
      open: 5,
      computedOn: '2026-12-20',
    });
    expect(facts.get('moscow|accountant')?.formats).toEqual({
      remote: 1,
      hybrid: 1,
      office: 0,
      sample: 2,
    });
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
