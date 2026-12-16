import type { DatabaseSync } from 'node:sqlite';
import type { ServerConfig } from '../config';
import { usersPostgresPoolFor } from '../data/postgres/usersPostgresPool';
import { type ExportIdentity, readSqliteExportIdentity } from './exportIdentity';
import { PostgresUserDirectory } from './postgres/postgresUserDirectory';

export interface DirectoryUser {
  readonly userId: string;
  readonly username: string;
  readonly candidateId: string | null;
  readonly role: string;
}

/**
 * B859: чтение пользователей вне входа (флаг кабинета, помощник SMM, фото автора, репутация, цели SEO).
 * Только чтение, выбор базы по `OPENQAREER_USERS_DB`. Сбой базы — ошибка, а не «пользователя нет»:
 * отката на SQLite нет, пропущенный проход пишется в журнал вызывающим.
 */
export interface UserDirectory {
  /** Набором, одним запросом: кандидатов без пользователя в ответе нет. */
  usersOfCandidates(candidateIds: readonly string[]): Promise<ReadonlyMap<string, DirectoryUser>>;
  userByUsername(username: string): Promise<DirectoryUser | undefined>;
  candidateIdOfUser(userId: string): Promise<string | undefined>;
  testCandidateIds(): Promise<ReadonlySet<string>>;
  /** Учётная запись для выгрузки данных кандидата; без секретов. */
  exportIdentity(candidateId: string): Promise<ExportIdentity | null>;
}

interface UserRow {
  id: string;
  username: string;
  candidate_id: string | null;
  role: string;
}

export const toDirectoryUser = (row: UserRow): DirectoryUser => ({
  userId: row.id,
  username: row.username,
  candidateId: row.candidate_id,
  role: row.role,
});

export class SqliteUserDirectory implements UserDirectory {
  constructor(private readonly database: DatabaseSync) {}

  async usersOfCandidates(candidateIds: readonly string[]): Promise<ReadonlyMap<string, DirectoryUser>> {
    const rows = this.database
      .prepare(
        `SELECT id, username, candidate_id, role FROM users
         WHERE candidate_id IN (SELECT value FROM json_each(?))`,
      )
      .all(JSON.stringify(candidateIds)) as unknown as UserRow[];
    return new Map(rows.map((row) => [row.candidate_id as string, toDirectoryUser(row)]));
  }

  async userByUsername(username: string): Promise<DirectoryUser | undefined> {
    const row = this.database
      .prepare('SELECT id, username, candidate_id, role FROM users WHERE username = ?')
      .get(username) as unknown as UserRow | undefined;
    return row && toDirectoryUser(row);
  }

  async candidateIdOfUser(userId: string): Promise<string | undefined> {
    // Хранилище одних кандидатов без входа: таблицы пользователей нет, пользователя там и не было.
    if (!this.database.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'users'").get()) return undefined;
    const row = this.database.prepare('SELECT candidate_id FROM users WHERE id = ?').get(userId) as
      | { candidate_id: string | null }
      | undefined;
    return row?.candidate_id ?? undefined;
  }

  async exportIdentity(candidateId: string): Promise<ExportIdentity | null> {
    return readSqliteExportIdentity(this.database, candidateId);
  }

  async testCandidateIds(): Promise<ReadonlySet<string>> {
    const rows = this.database
      .prepare('SELECT candidate_id FROM users WHERE is_test = 1 AND candidate_id IS NOT NULL')
      .all() as unknown as Array<{ candidate_id: string }>;
    return new Set(rows.map((row) => row.candidate_id));
  }
}

/** PostgreSQL при флаге, иначе переданное соединение SQLite (файл базы пользователей). */
export function userDirectoryFor(config: ServerConfig, sqlite: DatabaseSync): UserDirectory {
  const pool = usersPostgresPoolFor(config);
  return pool ? new PostgresUserDirectory(pool) : new SqliteUserDirectory(sqlite);
}
