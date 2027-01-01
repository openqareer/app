import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { describe, expect, it } from 'vitest';
import { SITE_VAULT_KEYS_TABLE } from '../server/auth/siteVaultKeys';
import { copyUserData, isRecollectable, parsePatterns } from './dbBackupUserData.mjs';

const PATTERNS = parsePatterns('# кэши\nvacancy_pool\ncatalog_*\n\n');

function source(path: string): void {
  const db = new DatabaseSync(path);
  db.exec(`
    CREATE TABLE candidates (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT);
    CREATE TABLE candidate_drafts (id INTEGER PRIMARY KEY, candidate_id INTEGER, body TEXT);
    CREATE INDEX candidate_drafts_by_candidate ON candidate_drafts(candidate_id);
    CREATE TRIGGER candidate_drafts_require_candidate BEFORE INSERT ON candidate_drafts
      WHEN NOT EXISTS (SELECT 1 FROM candidates WHERE id = NEW.candidate_id)
      BEGIN SELECT RAISE(ABORT, 'no candidate'); END;
    CREATE TABLE vacancy_pool (id TEXT PRIMARY KEY, raw TEXT);
    CREATE TABLE catalog_entries (id TEXT PRIMARY KEY);
    CREATE TABLE applications (id INTEGER PRIMARY KEY, vacancy_id TEXT REFERENCES vacancy_pool(id));
    CREATE VIRTUAL TABLE consultant_messages_fts USING fts5(candidate_id UNINDEXED, body);
    INSERT INTO candidates (name) VALUES ('Анна'), ('Борис');
    DELETE FROM candidates WHERE name = 'Борис';
    INSERT INTO candidate_drafts VALUES (1, 1, 'письмо');
    INSERT INTO vacancy_pool VALUES ('v1', 'большой текст');
    INSERT INTO catalog_entries VALUES ('c1');
    INSERT INTO applications VALUES (1, 'v1');
    INSERT INTO consultant_messages_fts VALUES ('1', 'разговор о карьере');
  `);
  db.close();
}

describe('B777: копия пользовательских таблиц', () => {
  it('шаблоны: точное имя и префикс со звёздочкой; комментарии и пустые строки пропускаются', () => {
    expect(PATTERNS).toEqual(['vacancy_pool', 'catalog_*']);
    expect(isRecollectable('vacancy_pool', PATTERNS)).toBe(true);
    expect(isRecollectable('vacancy_pool_index', PATTERNS)).toBe(false);
    expect(isRecollectable('catalog_listing_history', PATTERNS)).toBe(true);
    expect(isRecollectable('candidates', PATTERNS)).toBe(false);
  });

  it('схема целиком, данные только незаменимых таблиц; индексы, триггеры, AUTOINCREMENT и поиск работают', () => {
    const dir = mkdtempSync(join(tmpdir(), 'b777-'));
    source(join(dir, 'source.db'));
    const report = copyUserData(join(dir, 'source.db'), join(dir, 'users.db'), PATTERNS);
    expect(report.skipped).toEqual(['catalog_entries', 'vacancy_pool']);
    // Отклик ссылается на вакансию из пула, которого в копии нет: внешние ключи не мешают переносу.
    expect(report.rows).toMatchObject({ candidates: 1, candidate_drafts: 1, applications: 1 });

    const copy = new DatabaseSync(join(dir, 'users.db'));
    expect(copy.prepare('SELECT COUNT(*) AS n FROM vacancy_pool').get()).toEqual({ n: 0 });
    expect(copy.prepare('SELECT body FROM candidate_drafts').get()).toEqual({ body: 'письмо' });
    expect(
      copy.prepare("SELECT name FROM sqlite_schema WHERE type = 'index'").all(),
    ).toContainEqual({
      name: 'candidate_drafts_by_candidate',
    });
    expect(() => copy.exec("INSERT INTO candidate_drafts VALUES (2, 99, 'x')")).toThrow(
      /no candidate/u,
    );
    copy.exec("INSERT INTO candidates (name) VALUES ('Вера')");
    expect(copy.prepare("SELECT id FROM candidates WHERE name = 'Вера'").get()).toEqual({ id: 3 });
    expect(
      copy
        .prepare(
          "SELECT body FROM consultant_messages_fts WHERE consultant_messages_fts MATCH 'карьере'",
        )
        .all(),
    ).toEqual([{ body: 'разговор о карьере' }]);
    expect(copy.prepare('PRAGMA integrity_check').get()).toEqual({ integrity_check: 'ok' });
    copy.close();
  });
});

describe('отчёт копии в журнале', () => {
  it('число строк по каждой таблице: убыль видно сравнением с прошлой ночью', () => {
    const dir = mkdtempSync(join(tmpdir(), 'b1013-'));
    source(join(dir, 'source.db'));
    writeFileSync(join(dir, 'patterns.txt'), PATTERNS.join('\n'));
    const run = spawnSync(
      process.execPath,
      [
        new URL('./dbBackupUserData.mjs', import.meta.url).pathname,
        ...['source.db', 'users.db', 'patterns.txt'].map((name) => join(dir, name)),
      ],
      { encoding: 'utf8' },
    );
    expect(run.status, run.stderr).toBe(0);
    const report = JSON.parse(run.stdout) as { rows: number; byTable: Record<string, number> };
    expect(report.byTable).toMatchObject({ candidates: 1, candidate_drafts: 1, applications: 1 });
    expect(report.byTable).not.toHaveProperty('vacancy_pool');
    expect(Object.values(report.byTable).reduce((sum, n) => sum + n, 0)).toBe(report.rows);
  });
});

describe('B902: список таблиц, собираемых заново, — боевой файл', () => {
  const real = parsePatterns(
    readFileSync(new URL('./db-backup-recollectable.txt', import.meta.url), 'utf8'),
  );

  it('тексты пула (≈9,8 ГБ на 21.12) и производные сводки не едут в копию users', () => {
    for (const table of [
      'vacancy_pool_text',
      'vacancy_match_facts',
      'vacancy_match_facts_state',
      'vacancy_match_lead',
      'vacancy_match_lead_state',
      'pool_source_counts',
      'pool_source_counts_state',
      'vacancy_city_places',
      'vacancy_city_members',
      'vacancy_city_dirty',
      'vacancy_city_big',
      'company_admin_summary',
      'sealed_matched_list_choices',
    ]) {
      expect(isRecollectable(table, real), table).toBe(true);
    }
  });

  it('B1013: ключи к паролям площадок не едут в копию users, таблица в ней остаётся пустой', () => {
    const dir = mkdtempSync(join(tmpdir(), 'b1013-'));
    const live = new DatabaseSync(join(dir, 'source.db'));
    live.exec(`CREATE TABLE users (id TEXT PRIMARY KEY);
      ${SITE_VAULT_KEYS_TABLE} STRICT;
      INSERT INTO users VALUES ('u1');
      INSERT INTO site_vault_keys VALUES ('u1', 'v1', 'd1', 'запечатанный-ключ', 't', 't');`);
    live.close();
    const report = copyUserData(join(dir, 'source.db'), join(dir, 'users.db'), real);
    expect(report.rows).toEqual({ users: 1 });
    expect(report.skipped).toEqual(['site_vault_keys']);
    const copy = new DatabaseSync(join(dir, 'users.db'), { readOnly: true });
    expect(copy.prepare('SELECT COUNT(*) AS n FROM site_vault_keys').get()).toEqual({ n: 0 });
    copy.close();
    expect(readFileSync(join(dir, 'users.db')).includes('запечатанный-ключ')).toBe(false);
  });

  it('данные кандидатов, учётные записи, платежи, согласия и ответы остаются в копии', () => {
    for (const table of [
      'users',
      'sessions',
      'candidates',
      'candidate_documents',
      'candidate_resume_versions',
      'resume_drafts',
      'applications',
      'vacancy_applications',
      'vacancy_fit_answers',
      'vacancy_hidden',
      'recruiter_contacts',
      'company_field_override',
      'company_alias',
      'billing_ladder_events',
      'memory',
      'messages',
      'schema_migrations',
    ]) {
      expect(isRecollectable(table, real), table).toBe(false);
    }
  });
});
