import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import type { RoleResumeLanguages } from '../../shared/b640RoleResumeLanguages';
import { applySqliteBusyTimeout } from './sqliteBusyTimeout';
import { ROLE_RESUME_LANGUAGES_TABLE } from './roleResumeLanguageSchema';

interface LanguagesRow {
  title: string;
  languages: string;
}

export class SqliteRoleResumeLanguageRepository {
  private readonly database: DatabaseSync;

  constructor(options: { databasePath: string }) {
    if (options.databasePath !== ':memory:') {
      mkdirSync(dirname(options.databasePath), { recursive: true, mode: 0o700 });
    }
    this.database = new DatabaseSync(options.databasePath);
    this.database.exec('PRAGMA journal_mode = WAL;');
    applySqliteBusyTimeout(this.database);
    this.database.exec(ROLE_RESUME_LANGUAGES_TABLE);
  }

  list(candidateId: string): readonly RoleResumeLanguages[] {
    const rows = this.database
      .prepare(
        'SELECT title, languages FROM candidate_role_resume_languages WHERE candidate_id = ? ORDER BY title',
      )
      .all(candidateId) as unknown as LanguagesRow[];
    return rows.map((row) => ({ title: row.title, languages: JSON.parse(row.languages) as string[] }));
  }

  /** `null` — вернуть языки профиля. */
  set(candidateId: string, title: string, languages: readonly string[] | null): void {
    if (languages === null) {
      this.database
        .prepare('DELETE FROM candidate_role_resume_languages WHERE candidate_id = ? AND title = ?')
        .run(candidateId, title);
      return;
    }
    this.database
      .prepare(
        `INSERT INTO candidate_role_resume_languages (candidate_id, title, languages) VALUES (?, ?, ?)
         ON CONFLICT(candidate_id, title) DO UPDATE SET languages = excluded.languages`,
      )
      .run(candidateId, title, JSON.stringify(languages));
  }

  close(): void {
    this.database.close();
  }
}
