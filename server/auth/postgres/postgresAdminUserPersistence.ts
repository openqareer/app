import { randomUUID } from 'node:crypto';
import type { PgPool, PgSession } from '../../data/postgres/pgPool';
import type { Actor } from '../adminAccessStore';
import { assertBlockAllowed, assertDeleteAllowed, assertRoleChangeAllowed } from '../adminUserRules';
import { likePattern, toAdminUserRecord, type AdminUserRow, type AuditRow } from '../adminUserManager';
import { USER_NOT_FOUND, type AdminUserPersistence } from '../adminUserStore';
import type {
  AdminAuditPage,
  AdminAuditQuery,
  AdminUserPage,
  AdminUserQuery,
  AdminUserRecord,
  AdminUserUpdateInput,
  UserRole,
} from '../authTypes';
import { ADMIN_SET_LOCK_ID } from './postgresAdminAccessPersistence';

const USER_COLUMNS = `
  users.id, users.username, COALESCE(users.role_override, users.role) AS role, users.is_test, users.candidate_id,
  users.email, users.display_name, users.headline, users.location, users.work_mode, users.blocked_at,
  users.subscription_tier, users.subscription_status, users.subscription_expires_at, users.subscription_notes,
  users.timezone, users.created_at,
  COUNT(sessions.token_hash)::int AS active_sessions, MAX(sessions.last_seen_at) AS last_seen_at`;
const USER_FROM = `FROM users LEFT JOIN sessions ON sessions.user_id = users.id AND sessions.expires_at > $1`;

const ORDER_COLUMNS = {
  name: 'lower(COALESCE(users.display_name, users.username))',
  role: 'users.role',
  tier: "COALESCE(users.subscription_tier, 'free')",
  created: 'users.created_at',
  sessions: 'active_sessions',
} as const;

/** PostgreSQL-реализация управления пользователями: запись идёт под общим замком состава администраторов. */
export class PostgresAdminUserPersistence implements AdminUserPersistence {
  constructor(private readonly pool: PgPool) {}

  async listUsers(input: AdminUserQuery): Promise<AdminUserPage> {
    const params: Array<string | number> = [new Date().toISOString()];
    const where: string[] = [];
    const push = (value: string | number) => `$${params.push(value)}`;
    const needle = input.query?.trim();
    if (needle) {
      const columns = {
        all: ['users.username', "COALESCE(users.email, '')", "COALESCE(users.display_name, '')"],
        username: ['users.username'],
        email: ["COALESCE(users.email, '')"],
        displayName: ["COALESCE(users.display_name, '')"],
      }[input.searchField ?? 'all'];
      const pattern = push(likePattern(needle));
      where.push(`(${columns.map((column) => `${column} ILIKE ${pattern} ESCAPE '\\'`).join(' OR ')})`);
    }
    if (input.role) where.push(`COALESCE(users.role_override, users.role) = ${push(input.role)}`);
    if (input.tier) where.push(`COALESCE(users.subscription_tier, 'free') = ${push(input.tier)}`);
    if (input.blocked !== undefined) where.push(input.blocked ? 'users.blocked_at IS NOT NULL' : 'users.blocked_at IS NULL');
    const condition = where.length ? `WHERE ${where.join(' AND ')}` : '';
    const direction = input.sortDirection === 'asc' ? 'ASC' : 'DESC';
    const total = await this.pool.query<{ total: number }>(
      `SELECT COUNT(*)::int AS total FROM users ${condition.replaceAll(/\$(\d+)/gu, (_m, n: string) => `$${Number(n) - 1}`)}`,
      params.slice(1),
    );
    const limit = push(input.limit);
    const offset = push(input.offset);
    const rows = await this.pool.query<AdminUserRow>(
      `SELECT ${USER_COLUMNS} ${USER_FROM} ${condition} GROUP BY users.id
       ORDER BY ${ORDER_COLUMNS[input.sortBy ?? 'created']} ${direction}, users.id ASC LIMIT ${limit} OFFSET ${offset}`,
      params,
    );
    return { total: Number(total[0]?.total ?? 0), users: rows.map((row) => toAdminUserRecord(normalize(row))) };
  }

  async getUser(userId: string): Promise<AdminUserRecord | null> {
    return this.readUser(this.pool, userId);
  }

  async listAudit(query?: AdminAuditQuery): Promise<AdminAuditPage> {
    const limit = Math.min(query?.limit ?? 50, 100);
    const offset = query?.offset ?? 0;
    const params: Array<string | number> = [];
    const where: string[] = [];
    const push = (value: string | number) => `$${params.push(value)}`;
    if (query?.query) {
      const p = push(likePattern(query.query));
      where.push(`(actor_username ILIKE ${p} ESCAPE '\\' OR COALESCE(subject_username, '') ILIKE ${p} ESCAPE '\\'
        OR COALESCE(detail, '') ILIKE ${p} ESCAPE '\\' OR action ILIKE ${p} ESCAPE '\\')`);
    }
    if (query?.action === 'block_user') where.push(`action IN (${push('block_user')}, ${push('unblock_user')})`);
    else if (query?.action) where.push(`action = ${push(query.action)}`);
    const condition = where.length ? `WHERE ${where.join(' AND ')}` : '';
    const direction = query?.sortDirection === 'asc' ? 'ASC' : 'DESC';
    const total = await this.pool.query<{ total: number }>(`SELECT COUNT(*)::int AS total FROM admin_audit ${condition}`, params);
    const rows = await this.pool.query<AuditRow>(
      `SELECT * FROM admin_audit ${condition} ORDER BY created_at ${direction}, id ASC LIMIT ${push(limit)} OFFSET ${push(offset)}`,
      params,
    );
    return {
      total: Number(total[0]?.total ?? 0),
      records: rows.map((r) => ({
        id: r.id,
        actorUserId: r.actor_user_id,
        actorUsername: r.actor_username,
        action: r.action,
        subjectUserId: r.subject_user_id,
        subjectUsername: r.subject_username,
        detail: r.detail,
        createdAt: r.created_at,
      })),
    };
  }

  async changeRole(targetUserId: string, newRole: UserRole, actor: Actor | undefined, newCandidateId: string | null) {
    return this.locked(targetUserId, async (tx, user) => {
      if (user.role === newRole) return { record: user, applied: false };
      assertRoleChangeAllowed(user, newRole, actor?.userId, await this.otherActiveAdmins(tx, targetUserId));
      await tx.query('DELETE FROM career_partner_assignments WHERE partner_user_id = $1 OR candidate_user_id = $1', [targetUserId]);
      const now = new Date().toISOString();
      if (newRole !== 'candidate') {
        await tx.query(
          `UPDATE users SET role = 'admin', role_override = $1, candidate_id = NULL, admin_permissions_json = NULL, updated_at = $2 WHERE id = $3`,
          [newRole === 'CareerPartner' ? 'CareerPartner' : null, now, targetUserId],
        );
      } else {
        await tx.query(
          `UPDATE users SET role = 'candidate', role_override = NULL, candidate_id = $1, admin_permissions_json = NULL, updated_at = $2 WHERE id = $3`,
          [newCandidateId, now, targetUserId],
        );
      }
      await this.audit(tx, actor, 'change_user_role', user, `Role changed from ${user.role} to ${newRole}`);
      return { record: await this.mustRead(tx, targetUserId), applied: true };
    });
  }

  async setBlocked(targetUserId: string, blocked: boolean, actor: Actor | undefined): Promise<AdminUserRecord> {
    return this.locked(targetUserId, async (tx, user) => {
      assertBlockAllowed(user, blocked, actor?.userId, await this.otherActiveAdmins(tx, targetUserId));
      const now = new Date().toISOString();
      await tx.query('UPDATE users SET blocked_at = $1, updated_at = $2 WHERE id = $3', [blocked ? now : null, now, targetUserId]);
      if (blocked) await tx.query('DELETE FROM sessions WHERE user_id = $1', [targetUserId]);
      await this.audit(
        tx,
        actor,
        blocked ? 'block_user' : 'unblock_user',
        user,
        blocked ? 'Account blocked and sessions revoked' : 'Account unblocked',
      );
      return this.mustRead(tx, targetUserId);
    });
  }

  async updateProfile(targetUserId: string, input: AdminUserUpdateInput, actor: Actor | undefined) {
    return this.locked(targetUserId, async (tx, user) => {
      await tx.query(
        `UPDATE users SET email = COALESCE($1, email), display_name = COALESCE($2, display_name),
           headline = COALESCE($3, headline), location = COALESCE($4, location), work_mode = COALESCE($5, work_mode),
           subscription_tier = COALESCE($6, subscription_tier), subscription_status = COALESCE($7, subscription_status),
           subscription_expires_at = $8, subscription_notes = COALESCE($9, subscription_notes),
           timezone = COALESCE($10, timezone), updated_at = $11 WHERE id = $12`,
        [
          input.email ?? null,
          input.displayName ?? null,
          input.headline ?? null,
          input.location ?? null,
          input.workMode ?? null,
          input.subscriptionTier ?? null,
          input.subscriptionStatus ?? null,
          input.subscriptionExpiresAt !== undefined ? input.subscriptionExpiresAt : user.subscriptionExpiresAt,
          input.subscriptionNotes ?? null,
          input.timezone ?? null,
          new Date().toISOString(),
          targetUserId,
        ],
      );
      await this.audit(tx, actor, 'update_user_profile', user, JSON.stringify(input));
      return this.mustRead(tx, targetUserId);
    });
  }

  async setPassword(targetUserId: string, passwordHash: string, passwordSalt: string, actor: Actor | undefined) {
    await this.locked(targetUserId, async (tx, user) => {
      await tx.query('UPDATE users SET password_hash = $1, password_salt = $2, updated_at = $3 WHERE id = $4', [
        passwordHash,
        passwordSalt,
        new Date().toISOString(),
        targetUserId,
      ]);
      await tx.query('DELETE FROM sessions WHERE user_id = $1', [targetUserId]);
      await tx.query('DELETE FROM user_passkeys WHERE user_id = $1', [targetUserId]);
      await this.audit(tx, actor, 'reset_user_password', user, 'Password reset by admin; active sessions revoked');
    });
  }

  async deleteUser(targetUserId: string, actor: Actor | undefined, snapshot: AdminUserRecord) {
    await this.pool.transaction(async (tx) => {
      await tx.query('SELECT pg_advisory_xact_lock($1)', [ADMIN_SET_LOCK_ID]);
      const current = await this.readUser(tx, targetUserId, true);
      if (current) assertDeleteAllowed(current, actor?.userId, await this.otherActiveAdmins(tx, targetUserId));
      await tx.query('DELETE FROM candidate_capability_consents WHERE user_id = $1', [targetUserId]);
      await tx.query('DELETE FROM users WHERE id = $1', [targetUserId]);
      await this.audit(tx, actor, 'delete_user', snapshot, 'User account and candidate dossier deleted');
    });
  }

  /** Общий замок состава администраторов, затем строка пользователя: запросы на одного и того же идут по очереди. */
  private locked<T>(targetUserId: string, body: (tx: PgSession, user: AdminUserRecord) => Promise<T>): Promise<T> {
    return this.pool.transaction(async (tx) => {
      await tx.query('SELECT pg_advisory_xact_lock($1)', [ADMIN_SET_LOCK_ID]);
      const user = await this.readUser(tx, targetUserId, true);
      if (!user) throw new Error(USER_NOT_FOUND);
      return body(tx, user);
    });
  }

  private async readUser(session: PgSession, userId: string, lock = false): Promise<AdminUserRecord | null> {
    if (lock) await session.query('SELECT id FROM users WHERE id = $1 FOR UPDATE', [userId]);
    const rows = await session.query<AdminUserRow>(
      `SELECT ${USER_COLUMNS} ${USER_FROM} WHERE users.id = $2 GROUP BY users.id`,
      [new Date().toISOString(), userId],
    );
    return rows[0] ? toAdminUserRecord(normalize(rows[0])) : null;
  }

  private async mustRead(tx: PgSession, userId: string): Promise<AdminUserRecord> {
    const user = await this.readUser(tx, userId);
    if (!user) throw new Error(USER_NOT_FOUND);
    return user;
  }

  private async otherActiveAdmins(tx: PgSession, targetUserId: string): Promise<number> {
    const rows = await tx.query<{ n: number }>(
      `SELECT COUNT(*)::int AS n FROM users
       WHERE role = 'admin' AND role_override IS NULL AND blocked_at IS NULL AND id <> $1`,
      [targetUserId],
    );
    return Number(rows[0]?.n ?? 0);
  }

  private async audit(tx: PgSession, actor: Actor | undefined, action: string, subject: AdminUserRecord, detail: string) {
    if (!actor) return;
    await tx.query(
      `INSERT INTO admin_audit (id, actor_user_id, actor_username, action, subject_user_id, subject_username, detail, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [randomUUID(), actor.userId, actor.username, action, subject.id, subject.username, detail, new Date().toISOString()],
    );
  }
}

/** `pg` отдаёт счётчики числами, а `is_test` в базе — 0/1: приводим к виду строки SQLite. */
function normalize(row: AdminUserRow): AdminUserRow {
  return { ...row, is_test: Number(row.is_test), active_sessions: Number(row.active_sessions) };
}
