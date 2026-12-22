import { DatabaseSync } from 'node:sqlite';
import { describe, expect, it } from 'vitest';
import { VACANCY_CATALOG_ENTRIES_TABLE } from '../data/sqliteSchema';
import { DETAIL_TEXT_PRIORITY_TABLE } from './detailTextPriority';
import { CATALOG_TEXT_HIDDEN_TABLE_SQL, readCatalogTextMarks } from './catalogTextHidden';
import { createFirstWindowMarks } from './catalogFirstWindowMarks';

const TEXT = 'Настоящий текст вакансии от работодателя: обязанности и требования. '.repeat(3);

function database(cards: ReadonlyArray<{ id: string; summary?: string; full?: string }>) {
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
       VALUES (?, ?, ?, 'Supervisor', 'Acme', NULL, 0, NULL, ?, '[]', 'https://x', NULL, 'd', 'd', 1, 'active', NULL, NULL, NULL, NULL, ?, 1)`,
    ).run(
      `cluster-${card.id}`,
      card.id,
      `/vacancies/job/${card.id}`,
      card.summary ?? '',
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

  it('карточка с текстом в пуле не читается заново, пока не прошло полчаса', () => {
    const db = database([{ id: 'ats-oracle-x:3', full: TEXT }]);
    const reads: string[] = [];
    const prepare = db.prepare.bind(db);
    (db as { prepare: unknown }).prepare = (sql: string) => {
      if (sql.includes('FROM vacancy_pool p')) reads.push(sql);
      const statement = prepare(sql);
      if (!sql.includes('FROM vacancy_pool p')) return statement;
      const get = statement.get.bind(statement);
      statement.get = (...args: never[]) => {
        reads.push('get');
        return get(...args);
      };
      return statement;
    };
    const marks = createFirstWindowMarks(db);
    marks.step(0);
    marks.step(60_000);
    expect(reads.filter((entry) => entry === 'get')).toHaveLength(1);
    marks.step(31 * 60_000);
    expect(reads.filter((entry) => entry === 'get')).toHaveLength(2);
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
