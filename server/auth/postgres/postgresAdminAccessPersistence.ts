import { randomUUID } from 'node:crypto';
import type { PgPool, PgSession } from '../../data/postgres/pgPool';
import {
  PARTNER_NOT_FOUND,
  type Actor,
  type AdminAccessPersistence,
  type CandidateAssignmentRow,
  type PermissionDecision,
  type PermissionRow,
} from '../adminAccessStore';
import type { UserRole } from '../authTypes';

/** Общий замок «состав администраторов»: решения о последнем администраторе идут по очереди. */
export const ADMIN_SET_LOCK_ID = 8_590_002;

const ASSIGNED_FROM = `
  FROM career_partner_assignments assignment
  JOIN users partner ON partner.id = assignment.partner_user_id
    AND COALESCE(partner.role_override, partner.role) = 'CareerPartner'
  JOIN users candidate ON candidate.id = assignment.candidate_user_id
    AND candidate.role = 'candidate' AND candidate.candidate_id IS NOT NULL
    AND candidate.blocked_at IS NULL
  WHERE assignment.partner_user_id = $1
`;
const ASSIGNED_SELECT = `SELECT candidate.id AS user_id, candidate.candidate_id, candidate.display_name,
       candidate.headline, candidate.location ${ASSIGNED_FROM}`;

interface PairUser {
  readonly id: string;
  readonly username: string;
  readonly role: UserRole;
  readonly blocked_at: string | null;
  readonly candidate_id: string | null;
}

/** PostgreSQL-реализация админ-доступа: чтение и запись под блокировкой строки и общим замком администраторов. */
export class PostgresAdminAccessPersistence implements AdminAccessPersistence {
  constructor(private readonly pool: PgPool) {}

  async getPermissionRow(userId: string): Promise<PermissionRow | null> {
    return (await this.readPermissionRow(this.pool, userId, false)) ?? null;
  }

  async changePermission(
    targetUserId: string,
    actor: Actor,
    _permission: string,
    _enabled: boolean,
    decide: (row: PermissionRow, activeAdmins: number) => PermissionDecision,
  ): Promise<PermissionRow | null> {
    return this.pool.transaction(async (tx) => {
      await tx.query('SELECT pg_advisory_xact_lock($1)', [ADMIN_SET_LOCK_ID]);
      const row = await this.readPermissionRow(tx, targetUserId, true);
      if (!row) return null;
      const counted = await tx.query<{ n: number }>(
        `SELECT COUNT(*)::int AS n FROM users WHERE role = 'admin' AND role_override IS NULL AND blocked_at IS NULL`,
      );
      const decision = decide(row, Number(counted[0]?.n ?? 0));
      if (!decision.changed) return row;
      const updated = await tx.query<{ username: string }>(
        'UPDATE users SET admin_permissions_json = $1 WHERE id = $2 RETURNING username',
        [decision.json, targetUserId],
      );
      await this.audit(tx, actor, 'change_user_permission', targetUserId, updated[0]?.username ?? null, decision.detail);
      return (await this.readPermissionRow(tx, targetUserId, false)) ?? null;
    });
  }

  async listAssigned(partnerUserId: string, limit: number, offset: number) {
    const total = await this.pool.query<{ total: number }>(`SELECT COUNT(*)::int AS total ${ASSIGNED_FROM}`, [partnerUserId]);
    const rows = await this.pool.query<CandidateAssignmentRow>(
      `${ASSIGNED_SELECT} ORDER BY lower(COALESCE(candidate.display_name, candidate.username)), candidate.id LIMIT $2 OFFSET $3`,
      [partnerUserId, limit, offset],
    );
    return { total: Number(total[0]?.total ?? 0), rows: [...rows] };
  }

  async getAssigned(partnerUserId: string, candidateUserId: string): Promise<CandidateAssignmentRow | null> {
    const rows = await this.pool.query<CandidateAssignmentRow>(`${ASSIGNED_SELECT} AND candidate.id = $2`, [
      partnerUserId,
      candidateUserId,
    ]);
    return rows[0] ?? null;
  }

  async assign(partnerUserId: string, candidateUserId: string, actor: Actor): Promise<boolean> {
    return this.pool.transaction(async (tx) => {
      const { partner, candidate } = await this.pair(tx, partnerUserId, candidateUserId);
      const rows = await tx.query(
        `INSERT INTO career_partner_assignments (partner_user_id, candidate_user_id, created_at) VALUES ($1, $2, $3)
         ON CONFLICT DO NOTHING RETURNING partner_user_id`,
        [partner.id, candidate.id, new Date().toISOString()],
      );
      if (rows.length === 0) return false;
      await this.audit(tx, actor, 'assign_candidate_to_partner', candidate.id, candidate.username, JSON.stringify({ partnerUserId: partner.id }));
      return true;
    });
  }

  async remove(partnerUserId: string, candidateUserId: string, actor: Actor): Promise<boolean> {
    return this.pool.transaction(async (tx) => {
      // Снятие требует только строки закрепления: заблокированных партнёра и кандидата это не касается.
      const rows = await tx.query(
        'DELETE FROM career_partner_assignments WHERE partner_user_id = $1 AND candidate_user_id = $2 RETURNING partner_user_id',
        [partnerUserId, candidateUserId],
      );
      if (rows.length === 0) return false;
      const candidate = await this.user(tx, candidateUserId);
      await this.audit(tx, actor, 'unassign_candidate_from_partner', candidateUserId, candidate?.username ?? null, JSON.stringify({ partnerUserId }));
      return true;
    });
  }

  private async readPermissionRow(session: PgSession, userId: string, lock: boolean): Promise<PermissionRow | undefined> {
    const rows = await session.query<PermissionRow>(
      `SELECT COALESCE(role_override, role) AS role, admin_permissions_json FROM users WHERE id = $1${lock ? ' FOR UPDATE' : ''}`,
      [userId],
    );
    return rows[0];
  }

  private async user(tx: PgSession, id: string): Promise<PairUser | undefined> {
    const rows = await tx.query<PairUser>(
      'SELECT id, username, COALESCE(role_override, role) AS role, blocked_at, candidate_id FROM users WHERE id = $1 FOR SHARE',
      [id],
    );
    return rows[0];
  }

  private async pair(tx: PgSession, partnerUserId: string, candidateUserId: string) {
    const partner = await this.user(tx, partnerUserId);
    const candidate = await this.user(tx, candidateUserId);
    if (
      !partner ||
      partner.role !== 'CareerPartner' ||
      partner.blocked_at ||
      !candidate ||
      candidate.role !== 'candidate' ||
      candidate.blocked_at ||
      !candidate.candidate_id
    ) {
      throw new Error(PARTNER_NOT_FOUND);
    }
    return { partner, candidate };
  }

  private async audit(
    tx: PgSession,
    actor: Actor,
    action: string,
    subjectId: string,
    subjectName: string | null,
    detail: string,
  ): Promise<void> {
    await tx.query(
      `INSERT INTO admin_audit (id, actor_user_id, actor_username, action, subject_user_id, subject_username, detail, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [randomUUID(), actor.userId, actor.username, action, subjectId, subjectName, detail, new Date().toISOString()],
    );
  }
}
