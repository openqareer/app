import { DatabaseSync } from 'node:sqlite';
import { describe, expect, it } from 'vitest';
import { VACANCY_CATALOG_ENTRIES_TABLE } from '../data/sqliteSchema';
import {
  CATALOG_TEXT_HIDDEN_TABLE_SQL,
  createCatalogTextScan,
  entryHasText,
  hideNoTextMode,
  publicCatalogEntrySql,
  unhideCatalogText,
} from './catalogTextHidden';

const TEXT = 'Настоящий текст вакансии от работодателя: обязанности и требования. '.repeat(3);

function database(
  cards: ReadonlyArray<{ id: string; summary?: string; pool?: Record<string, string> | null }>,
) {
  const db = new DatabaseSync(':memory:');
  db.exec(VACANCY_CATALOG_ENTRIES_TABLE);
  db.exec(CATALOG_TEXT_HIDDEN_TABLE_SQL);
  db.exec(
    'CREATE TABLE vacancy_pool (id TEXT PRIMARY KEY, payload TEXT NOT NULL); CREATE TABLE vacancy_pool_text (id TEXT PRIMARY KEY, pack BLOB)',
  );
  cards.forEach((card, index) => {
    db.prepare(
      `INSERT INTO catalog_entries (cluster_id, entry_key, path, title, company, location, is_remote, salary_label, summary,
         skills_json, source_url, source_name, published_at, last_seen_at, source_count, status, place_slug, place_label,
         role_slug, role_label, published_ms, last_seen_ms)
       VALUES (?, ?, ?, 'Supervisor', 'Acme', NULL, 0, NULL, ?, '[]', 'https://x', NULL, 'd', 'd', 1, 'active', NULL, NULL, NULL, NULL, ?, 1)`,
    ).run(
      `cluster-${card.id}`,
      card.id,
      `/vacancies/job/${card.id}`,
      card.summary ?? '',
      1000 - index,
    );
    if (card.pool !== null)
      db.prepare('INSERT INTO vacancy_pool (id, payload) VALUES (?, ?)').run(
        card.id,
        JSON.stringify({ id: card.id, description: '', fullDescription: '', ...(card.pool ?? {}) }),
      );
  });
  return db;
}

const hidden = (db: DatabaseSync) =>
  (
    db.prepare('SELECT cluster_id FROM catalog_text_hidden ORDER BY 1').all() as Array<{
      cluster_id: string;
    }>
  ).map((row) => row.cluster_id);
const visible = (db: DatabaseSync, mode: 'off' | 'count' | 'on') =>
  (
    db
      .prepare(
        `SELECT entry_key FROM catalog_entries WHERE ${publicCatalogEntrySql(mode)} ORDER BY entry_key`,
      )
      .all() as Array<{ entry_key: string }>
  ).map((row) => row.entry_key);

describe('B891: признак «без текста» у карточки каталога', () => {
  it('режимы флага: всё кроме count и on — выключено', () => {
    expect(hideNoTextMode('on')).toBe('on');
    expect(hideNoTextMode('count')).toBe('count');
    for (const value of [undefined, '', 'off', '1', 'true'])
      expect(hideNoTextMode(value)).toBe('off');
  });

  it('текст есть в выжимке, в полном описании или в коротком описании пула; заголовок текстом не считается', () => {
    expect(entryHasText({ title: 'Supervisor', summary: TEXT, full: null, short: null })).toBe(
      true,
    );
    expect(entryHasText({ title: 'Supervisor', summary: '', full: TEXT, short: '' })).toBe(true);
    expect(entryHasText({ title: 'Supervisor', summary: '', full: '', short: TEXT })).toBe(true);
    expect(
      entryHasText({ title: 'Supervisor', summary: 'Supervisor', full: '', short: null }),
    ).toBe(false);
    expect(entryHasText({ title: 'Supervisor', summary: '', full: null, short: null })).toBe(false);
  });

  it('обход скрывает карточки без текста, текст в пуле (hh) считает, и не удаляет данные', () => {
    const db = database([
      { id: 'a', summary: TEXT },
      { id: 'b' },
      { id: 'c', pool: { fullDescription: TEXT } },
      { id: 'd', pool: null },
    ]);
    const step = createCatalogTextScan(db).step();
    expect(step.passFinished).toBe(true);
    expect(hidden(db)).toEqual(['cluster-b', 'cluster-d']);
    expect((db.prepare('SELECT count(*) AS n FROM vacancy_pool').get() as { n: number }).n).toBe(3);
    expect((db.prepare('SELECT count(*) AS n FROM catalog_entries').get() as { n: number }).n).toBe(
      4,
    );
  });

  it('каталог скрывает только в режиме on; в off и count он прежний', () => {
    const db = database([{ id: 'a', summary: TEXT }, { id: 'b' }]);
    createCatalogTextScan(db).step();
    expect(visible(db, 'off')).toEqual(['a', 'b']);
    expect(visible(db, 'count')).toEqual(['a', 'b']);
    expect(visible(db, 'on')).toEqual(['a']);
  });

  it('пришёл текст — карточка возвращается сразу; следующий круг тоже её не прячет', () => {
    const db = database([{ id: 'b' }]);
    createCatalogTextScan(db).step();
    expect(visible(db, 'on')).toEqual([]);
    db.prepare(
      "UPDATE vacancy_pool SET payload = json_set(payload, '$.fullDescription', ?) WHERE id = 'b'",
    ).run(TEXT);
    unhideCatalogText(db, 'b');
    expect(visible(db, 'on')).toEqual(['b']);
    createCatalogTextScan(db).step();
    expect(hidden(db)).toEqual([]);
  });

  it('обход идёт окнами и помнит место', () => {
    const db = database(Array.from({ length: 5 }, (_, i) => ({ id: `x${i}` })));
    const scan = createCatalogTextScan(db, 2);
    expect(scan.step()).toMatchObject({ passFinished: false, scanned: 2 });
    expect(scan.step()).toMatchObject({ passFinished: false, scanned: 4 });
    expect(scan.step()).toMatchObject({ passFinished: true });
    expect(hidden(db)).toHaveLength(5);
  });
});
