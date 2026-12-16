import type { PgPool } from '../../data/postgres/pgPool';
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

  async testCandidateIds(): Promise<ReadonlySet<string>> {
    const rows = await this.pool.query<{ candidate_id: string }>(
      'SELECT candidate_id FROM users WHERE is_test = 1 AND candidate_id IS NOT NULL',
    );
    return new Set(rows.map((row) => row.candidate_id));
  }
}
