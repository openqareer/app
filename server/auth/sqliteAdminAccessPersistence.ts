import { randomUUID } from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';
import {
  PARTNER_NOT_FOUND,
  type Actor,
  type AdminAccessPersistence,
  type CandidateAssignmentRow,
  type PermissionDecision,
  type PermissionRow,
} from './adminAccessStore';
import type { UserRole } from './authTypes';

const ASSIGNED_FROM = `
  FROM career_partner_assignments assignment
  JOIN users partner ON partner.id = assignment.partner_user_id
    AND COALESCE(partner.role_override, partner.role) = 'CareerPartner'
  JOIN users candidate ON candidate.id = assignment.candidate_user_id
    AND candidate.role = 'candidate' AND candidate.candidate_id IS NOT NULL
    AND candidate.blocked_at IS NULL
  WHERE assignment.partner_user_id = ?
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

/**
 * SQLite-реализация админ-доступа. Работает на соединении службы входа: транзакции — `BEGIN IMMEDIATE`,
 * тело синхронное, поэтому между чтением и записью никто не вклинивается.
 */
export class SqliteAdminAccessPersistence implements AdminAccessPersistence {
  constructor(private readonly database: DatabaseSync) {}

  async getPermissionRow(userId: string): Promise<PermissionRow | null> {
    return this.readPermissionRow(userId);
  }

  async changePermission(
    targetUserId: string,
    actor: Actor,
    permission: string,
    enabled: boolean,
    decide: (row: PermissionRow, activeAdmins: number) => PermissionDecision,
  ): Promise<PermissionRow | null> {
    return this.inTransaction(() => {
      const row = this.readPermissionRow(targetUserId);
      if (!row) return null;
      const decision = decide(row, this.activeAdminCount());
      if (!decision.changed) return row;
      this.database.prepare('UPDATE users SET admin_permissions_json = ? WHERE id = ?').run(decision.json, targetUserId);
      const subject = this.database.prepare('SELECT username FROM users WHERE id = ?').get(targetUserId) as
        | { username: string }
        | undefined;
      this.audit(actor, 'change_user_permission', targetUserId, subject?.username ?? null, decision.detail);
      return this.readPermissionRow(targetUserId);
    });
  }

  async listAssigned(partnerUserId: string, limit: number, offset: number) {
    const total = this.database.prepare(`SELECT COUNT(*) AS total ${ASSIGNED_FROM}`).get(partnerUserId) as {
      total: number;
    };
    const rows = this.database
      .prepare(
        `${ASSIGNED_SELECT} ORDER BY COALESCE(candidate.display_name, candidate.username) COLLATE NOCASE, candidate.id
         LIMIT ? OFFSET ?`,
      )
      .all(partnerUserId, limit, offset) as unknown as CandidateAssignmentRow[];
    return { total: total.total, rows };
  }

  async getAssigned(partnerUserId: string, candidateUserId: string): Promise<CandidateAssignmentRow | null> {
    return (
      (this.database
        .prepare(`${ASSIGNED_SELECT} AND candidate.id = ?`)
        .get(partnerUserId, candidateUserId) as CandidateAssignmentRow | undefined) ?? null
    );
  }

  async assign(partnerUserId: string, candidateUserId: string, actor: Actor): Promise<boolean> {
    return this.inTransaction(() => {
      const { partner, candidate } = this.pair(partnerUserId, candidateUserId);
      const result = this.database
        .prepare(
          'INSERT OR IGNORE INTO career_partner_assignments (partner_user_id, candidate_user_id, created_at) VALUES (?, ?, ?)',
        )
        .run(partner.id, candidate.id, new Date().toISOString());
      if (Number(result.changes) === 0) return false;
      this.audit(actor, 'assign_candidate_to_partner', candidate.id, candidate.username, JSON.stringify({ partnerUserId: partner.id }));
      return true;
    });
  }

  async remove(partnerUserId: string, candidateUserId: string, actor: Actor): Promise<boolean> {
    return this.inTransaction(() => {
      // Снятие требует только строки закрепления: заблокированных партнёра и кандидата это не касается.
      const result = this.database
        .prepare('DELETE FROM career_partner_assignments WHERE partner_user_id = ? AND candidate_user_id = ?')
        .run(partnerUserId, candidateUserId);
      if (Number(result.changes) === 0) return false;
      const candidate = this.user(candidateUserId);
      this.audit(actor, 'unassign_candidate_from_partner', candidateUserId, candidate?.username ?? null, JSON.stringify({ partnerUserId }));
      return true;
    });
  }

  private readPermissionRow(userId: string): PermissionRow | null {
    return (
      (this.database
        .prepare('SELECT COALESCE(role_override, role) AS role, admin_permissions_json FROM users WHERE id = ?')
        .get(userId) as PermissionRow | undefined) ?? null
    );
  }

  private activeAdminCount(): number {
    const row = this.database
      .prepare(`SELECT COUNT(*) AS count FROM users WHERE role = 'admin' AND role_override IS NULL AND blocked_at IS NULL`)
      .get() as { count: number };
    return row.count;
  }

  private user(id: string): PairUser | undefined {
    return this.database
      .prepare('SELECT id, username, COALESCE(role_override, role) AS role, blocked_at, candidate_id FROM users WHERE id = ?')
      .get(id) as PairUser | undefined;
  }

  private pair(partnerUserId: string, candidateUserId: string): { partner: PairUser; candidate: PairUser } {
    const partner = this.user(partnerUserId);
    const candidate = this.user(candidateUserId);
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

  private audit(actor: Actor, action: string, subjectId: string, subjectName: string | null, detail: string): void {
    this.database
      .prepare(
        `INSERT INTO admin_audit (id, actor_user_id, actor_username, action, subject_user_id, subject_username, detail, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(randomUUID(), actor.userId, actor.username, action, subjectId, subjectName, detail, new Date().toISOString());
  }

  private inTransaction<T>(body: () => T): T {
    this.database.exec('BEGIN IMMEDIATE');
    try {
      const value = body();
      this.database.exec('COMMIT');
      return value;
    } catch (error) {
      try {
        if (this.database.isTransaction) this.database.exec('ROLLBACK');
      } catch {
        // SQLite уже откатил сам; причина важнее.
      }
      throw error;
    }
  }
}
