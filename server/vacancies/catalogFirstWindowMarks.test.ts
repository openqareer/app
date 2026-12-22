import { DatabaseSync } from 'node:sqlite';
import { describe, expect, it } from 'vitest';
import { VACANCY_CATALOG_ENTRIES_TABLE } from '../data/sqliteSchema';
import { DETAIL_TEXT_PRIORITY_TABLE } from './detailTextPriority';
import {
  CATALOG_TEXT_HIDDEN_TABLE_SQL,
  readCatalogTextMarks,
  unhideCatalogText,
} from './catalogTextHidden';
import { createFirstWindowMarks } from './catalogFirstWindowMarks';

const TEXT = 'Настоящий текст вакансии от работодателя: обязанности и требования. '.repeat(3);

function database(
  cards: ReadonlyArray<{ id: string; summary?: string; full?: string; place?: string }>,
) {
  const db = new DatabaseSync(':memory:');
  db.exec(VACANCY_CATALOG_ENTRIES_TABLE);
  db.exec(CATALOG_TEXT_HIDDEN_TABLE_SQL);
  db.exec(DETAIL_TEXT_PRIORITY_TABLE);
  db.exec(
    'CREATE TABLE vacancy_pool (id TEXT PRIMARY KEY, payload TEXT NOT NULL); CREATE TABLE vacancy_pool_text (id TEXT PRIMARY KEY, pack BLOB)',
  );
  cards.forEach((card, index) => {
    db.prepare(
      `INSERT INTO catalog_entries (cluster_id, entry_key, path, title, company, location, is_remote, salary_label, summary,
         skills_json, source_url, source_name, published_at, last_seen_at, source_count, status, place_slug, place_label,
         role_slug, role_label, published_ms, last_seen_ms)
       VALUES (?, ?, ?, 'Supervisor', 'Acme', NULL, 0, NULL, ?, '[]', 'https://x', NULL, 'd', 'd', 1, 'active', ?, NULL, NULL, NULL, ?, 1)`,
    ).run(
      `cluster-${card.id}`,
      card.id,
      `/vacancies/job/${card.id}`,
      card.summary ?? '',
      card.place ?? null,
      1000 - index,
    );
    db.prepare('INSERT INTO vacancy_pool (id, payload) VALUES (?, ?)').run(
      card.id,
      JSON.stringify({ id: card.id, description: '', fullDescription: card.full ?? '' }),
    );
  });
  return db;
}

describe('B891: отметка «текста нет» для первых окон ведётся в обслуживании', () => {
  it('шаг отмечает карточки без текста, просит их текст вне очереди и не трогает карточки с текстом', () => {
    const db = database([
      { id: 'ats-oracle-x:1' },
      { id: 'ats-oracle-x:2', summary: TEXT },
      { id: 'ats-oracle-x:3', full: TEXT },
    ]);
    const tally = createFirstWindowMarks(db).step(1_000);
    expect(tally).toMatchObject({ marked: 1, requested: 1 });
    const marks = readCatalogTextMarks(db, [
      'cluster-ats-oracle-x:1',
      'cluster-ats-oracle-x:2',
      'cluster-ats-oracle-x:3',
    ]);
    expect([...marks]).toEqual(['cluster-ats-oracle-x:1']);
    const queued = db.prepare('SELECT vacancy_id, rank FROM detail_text_priority').all();
    expect(queued).toEqual([{ vacancy_id: 'ats-oracle-x:1', rank: 0 }]);
  });

  it('место обхода переживает перезапуск: новый процесс читает следующую карточку', () => {
    const db = database([{ id: 'ats-oracle-x:1' }, { id: 'ats-oracle-x:2' }]);
    let clock = 0;
    const slow = { budgetMs: 1, now: () => (clock += 10) };
    expect(createFirstWindowMarks(db, slow).step(1_000).marked).toBe(1);
    expect(createFirstWindowMarks(db, slow).step(2_000).marked).toBe(1);
    expect(readCatalogTextMarks(db, ['cluster-ats-oracle-x:2']).size).toBe(1);
  });

  it('города: за пределом общих окон отмечаются и город с главной, и остальной', () => {
    const newer = Array.from({ length: 400 }, (_, index) => ({ id: `t:${index}`, summary: TEXT }));
    const db = database([
      ...newer,
      { id: 'ats-oracle-x:ny', place: 'new-york' },
      { id: 'ats-oracle-x:omsk', place: 'omsk' },
    ]);
    const marks = createFirstWindowMarks(db);
    for (let step = 0; step < 5; step += 1) marks.step(step);
    expect(
      readCatalogTextMarks(db, ['cluster-ats-oracle-x:ny', 'cluster-ats-oracle-x:omsk']).size,
    ).toBe(2);
  });

  it('короткая выдержка из списка — не текст, короткий полный текст — текст', () => {
    const excerpt =
      'about wagamama from bowl to soul is not just how we serve food it is how we show up for our guests and our teams every single day of the week';
    const db = database([
      { id: 'ats-paycom-x:1', summary: excerpt },
      { id: 'ats-paycom-x:2', full: excerpt },
    ]);
    createFirstWindowMarks(db).step(1_000);
    expect([
      ...readCatalogTextMarks(db, ['cluster-ats-paycom-x:1', 'cluster-ats-paycom-x:2']),
    ]).toEqual(['cluster-ats-paycom-x:1']);
  });

  it('выдержка уходит в конец списка, но под скрытие не попадает', () => {
    const excerpt =
      'about wagamama from bowl to soul is not just how we serve food it is how we show up for our guests and our teams every single day of the week';
    const db = database([{ id: 'ats-paycom-x:1', summary: excerpt }]);
    createFirstWindowMarks(db).step(1_000);
    expect(readCatalogTextMarks(db, ['cluster-ats-paycom-x:1']).size).toBe(1);
    expect(db.prepare('SELECT count(*) AS n FROM catalog_text_hidden').get()).toEqual({ n: 0 });
    unhideCatalogText(db, 'ats-paycom-x:1');
    expect(readCatalogTextMarks(db, ['cluster-ats-paycom-x:1']).size).toBe(0);
  });

  it('пройденный круг начинается заново', () => {
    const db = database([{ id: 'ats-oracle-x:1', summary: TEXT }]);
    const marks = createFirstWindowMarks(db);
    expect(marks.step(0).passFinished).toBe(true);
    expect(marks.step(1).passFinished).toBe(true);
  });

  it('чтение отметок в запросе страницы не обращается к vacancy_pool', () => {
    const db = database([{ id: 'ats-oracle-x:1' }]);
    createFirstWindowMarks(db).step(1_000);
    const seen: string[] = [];
    const prepare = db.prepare.bind(db);
    (db as { prepare: unknown }).prepare = (sql: string) => {
      seen.push(sql);
      return prepare(sql);
    };
    expect([...readCatalogTextMarks(db, ['cluster-ats-oracle-x:1'])]).toEqual([
      'cluster-ats-oracle-x:1',
    ]);
    expect(seen.some((sql) => sql.includes('vacancy_pool'))).toBe(false);
    db.exec('DROP TABLE vacancy_pool; DROP TABLE vacancy_pool_text');
    expect([...readCatalogTextMarks(db, ['cluster-ats-oracle-x:1'])]).toEqual([
      'cluster-ats-oracle-x:1',
    ]);
  });
});
