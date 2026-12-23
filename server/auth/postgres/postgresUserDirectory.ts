import type { PgPool } from '../../data/postgres/pgPool';
import {
  EXPORT_EMAIL_SQL,
  EXPORT_PASSKEY_ORDER,
  EXPORT_PASSKEY_SQL,
  EXPORT_USER_SQL,
  type ExportedEmailChange,
  type ExportedPasskey,
  type ExportIdentity,
  type ExportUserRow,
  toExportIdentity,
} from '../exportIdentity';
import type { DirectoryUser, UserDirectory } from '../userDirectory';

interface UserRow {
  id: string;
  username: string;
  candidate_id: string | null;
  role: string;
}

const toUser = (row: UserRow): DirectoryUser => ({
  userId: row.id,
  username: row.username,
  candidateId: row.candidate_id,
  role: row.role,
});

export class PostgresUserDirectory implements UserDirectory {
  constructor(private readonly pool: PgPool) {}

  async usersOfCandidates(candidateIds: readonly string[]): Promise<ReadonlyMap<string, DirectoryUser>> {
    const rows = await this.pool.query<UserRow>(
      `SELECT id, username, candidate_id, role FROM users
       WHERE candidate_id IN (SELECT jsonb_array_elements_text($1::jsonb))`,
      [JSON.stringify(candidateIds)],
    );
    return new Map(rows.map((row) => [row.candidate_id as string, toUser(row)]));
  }

  async userByUsername(username: string): Promise<DirectoryUser | undefined> {
    const rows = await this.pool.query<UserRow>(
      'SELECT id, username, candidate_id, role FROM users WHERE username = $1',
      [username],
    );
    return rows[0] && toUser(rows[0]);
  }

  async candidateIdOfUser(userId: string): Promise<string | undefined> {
    const rows = await this.pool.query<{ candidate_id: string | null }>(
      'SELECT candidate_id FROM users WHERE id = $1',
      [userId],
    );
    return rows[0]?.candidate_id ?? undefined;
  }

  async exportIdentity(candidateId: string): Promise<ExportIdentity | null> {
    const [user] = await this.pool.query<ExportUserRow & Record<string, unknown>>(`${EXPORT_USER_SQL}$1`, [candidateId]);
    if (!user) return null;
    const [email] = await this.pool.query<ExportedEmailChange & Record<string, unknown>>(`${EXPORT_EMAIL_SQL}$1`, [candidateId]);
    const passkeys = await this.pool.query<ExportedPasskey & Record<string, unknown>>(
      `${EXPORT_PASSKEY_SQL}$1${EXPORT_PASSKEY_ORDER}`,
      [user.id],
    );
    return toExportIdentity(user, email ?? null, passkeys);
  }

  async testCandidateIds(): Promise<ReadonlySet<string>> {
    const rows = await this.pool.query<{ candidate_id: string }>(
      'SELECT candidate_id FROM users WHERE is_test = 1 AND candidate_id IS NOT NULL',
    );
    return new Set(rows.map((row) => row.candidate_id));
  }
}
