import { DatabaseSync } from 'node:sqlite';
import { applySqliteBusyTimeout } from '../data/sqliteBusyTimeout';
import { SITE_VAULT_KEYS_TABLE, type SiteVaultKeyRows, type VaultStatement } from './siteVaultKeys';

export class SqliteSiteVaultKeyRows implements SiteVaultKeyRows {
  private readonly database: DatabaseSync;

  constructor(databasePath: string) {
    this.database = new DatabaseSync(databasePath);
    this.database.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
    applySqliteBusyTimeout(this.database);
    this.database.exec(`${SITE_VAULT_KEYS_TABLE} STRICT`);
  }

  /**
   * Тело синхронное: чужой запрос этого процесса внутрь транзакции не попадает. Очередь по пользователю
   * не нужна: BEGIN IMMEDIATE пропускает к записи по одному.
   */
  async run(statements: readonly VaultStatement[]): Promise<readonly { key_sealed: string }[]> {
    this.database.exec('BEGIN IMMEDIATE');
    try {
      const results = statements.map(([sql, params]) => this.database.prepare(sql).all(...params));
      this.database.exec('COMMIT');
      return (results.at(-1) ?? []) as { key_sealed: string }[];
    } catch (error) {
      if (this.database.isTransaction) this.database.exec('ROLLBACK');
      throw error;
    }
  }

  close(): void {
    this.database.close();
  }
}
