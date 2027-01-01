import type { PgPool } from '../../data/postgres/pgPool';
import type { SiteVaultKeyRows, VaultStatement } from '../siteVaultKeys';

function numbered(sql: string): string {
  let index = 0;
  return sql.replaceAll('?', () => `$${(index += 1)}`);
}

export class PostgresSiteVaultKeyRows implements SiteVaultKeyRows {
  constructor(private readonly pool: PgPool) {}

  async run(statements: readonly VaultStatement[], queueFor?: string): Promise<readonly { key_sealed: string }[]> {
    return this.pool.transaction(async (tx) => {
      // Строка пользователя занята до конца транзакции: одновременные запросы ждут.
      if (queueFor) await tx.query('SELECT id FROM users WHERE id = $1 FOR NO KEY UPDATE', [queueFor]);
      let rows: readonly { key_sealed: string }[] = [];
      for (const [sql, params] of statements) rows = await tx.query<{ key_sealed: string }>(numbered(sql), params);
      return rows;
    });
  }

  close(): void {
    // Пул общий с остальным входом и закрывается вместе с ним.
  }
}
