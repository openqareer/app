import type { DatabaseSync } from 'node:sqlite';
import type { Actor } from './adminAccessStore';
import { assertBlockAllowed, assertDeleteAllowed, assertRoleChangeAllowed } from './adminUserRules';
import { getUser, listAudit, listUsers, recordAdminAudit } from './adminUserManager';
import { USER_NOT_FOUND, type AdminUserPersistence } from './adminUserStore';
import type { AdminAuditQuery, AdminUserPage, AdminUserQuery, AdminUserRecord, AdminUserUpdateInput, UserRole } from './authTypes';
import { deleteCapabilityConsentsForUser } from './capabilityConsentStore';
import { dropUserPasskeys } from './passkeySchema';

const OTHER_ACTIVE_ADMINS = `SELECT COUNT(*) AS count FROM users
  WHERE role = 'admin' AND role_override IS NULL AND blocked_at IS NULL AND id <> ?`;

function updateValues(input: AdminUserUpdateInput, fallbackExpiresAt: string | null) {
  return [
    input.email ?? null,
    input.displayName ?? null,
    input.headline ?? null,
    input.location ?? null,
    input.workMode ?? null,
    input.subscriptionTier ?? null,
    input.subscriptionStatus ?? null,
    input.subscriptionExpiresAt !== undefined ? input.subscriptionExpiresAt : fallbackExpiresAt,
    input.subscriptionNotes ?? null,
    input.timezone ?? null,
  ];
}

/**
 * SQLite-реализация управления пользователями. Работает на соединении службы входа: запись — `BEGIN IMMEDIATE`
 * с синхронным телом, поэтому проверка «последнего администратора» и запись не разделены чужим запросом.
 */
export class SqliteAdminUserPersistence implements AdminUserPersistence {
  constructor(private readonly database: DatabaseSync) {}

  async listUsers(query: AdminUserQuery): Promise<AdminUserPage> {
    return listUsers(this.database, query);
  }

  async getUser(userId: string): Promise<AdminUserRecord | null> {
    return getUser(this.database, userId);
  }

  async listAudit(query?: AdminAuditQuery) {
    return listAudit(this.database, query);
  }

  async changeRole(targetUserId: string, newRole: UserRole, actor: Actor | undefined, newCandidateId: string | null) {
    return this.inTransaction(() => {
      const user = this.require(targetUserId);
      if (user.role === newRole) return { record: user, applied: false };
      assertRoleChangeAllowed(user, newRole, actor?.userId, this.otherActiveAdmins(targetUserId));
      this.database
        .prepare('DELETE FROM career_partner_assignments WHERE partner_user_id = ? OR candidate_user_id = ?')
        .run(targetUserId, targetUserId);
      const now = new Date().toISOString();
      if (newRole !== 'candidate') {
        this.database
          .prepare(
            `UPDATE users SET role = 'admin', role_override = ?, candidate_id = NULL,
               admin_permissions_json = NULL, updated_at = ? WHERE id = ?`,
          )
          .run(newRole === 'CareerPartner' ? 'CareerPartner' : null, now, targetUserId);
      } else {
        this.database
          .prepare(
            `UPDATE users SET role = 'candidate', role_override = NULL, candidate_id = ?,
               admin_permissions_json = NULL, updated_at = ? WHERE id = ?`,
          )
          .run(newCandidateId, now, targetUserId);
      }
      this.audit(actor, 'change_user_role', user, `Role changed from ${user.role} to ${newRole}`);
      return { record: this.require(targetUserId), applied: true };
    });
  }

  async setBlocked(targetUserId: string, blocked: boolean, actor: Actor | undefined): Promise<AdminUserRecord> {
    return this.inTransaction(() => {
      const user = this.require(targetUserId);
      assertBlockAllowed(user, blocked, actor?.userId, this.otherActiveAdmins(targetUserId));
      const now = new Date().toISOString();
      this.database
        .prepare('UPDATE users SET blocked_at = ?, updated_at = ? WHERE id = ?')
        .run(blocked ? now : null, now, targetUserId);
      if (blocked) this.database.prepare('DELETE FROM sessions WHERE user_id = ?').run(targetUserId);
      this.audit(
        actor,
        blocked ? 'block_user' : 'unblock_user',
        user,
        blocked ? 'Account blocked and sessions revoked' : 'Account unblocked',
      );
      return this.require(targetUserId);
    });
  }

  async updateProfile(targetUserId: string, input: AdminUserUpdateInput, actor: Actor | undefined) {
    return this.inTransaction(() => {
      const user = this.require(targetUserId);
      this.database
        .prepare(
          `UPDATE users
           SET email = COALESCE(?, email), display_name = COALESCE(?, display_name),
               headline = COALESCE(?, headline), location = COALESCE(?, location),
               work_mode = COALESCE(?, work_mode), subscription_tier = COALESCE(?, subscription_tier),
               subscription_status = COALESCE(?, subscription_status), subscription_expires_at = ?,
               subscription_notes = COALESCE(?, subscription_notes), timezone = COALESCE(?, timezone),
               updated_at = ?
           WHERE id = ?`,
        )
        .run(...updateValues(input, user.subscriptionExpiresAt), new Date().toISOString(), targetUserId);
      this.audit(actor, 'update_user_profile', user, JSON.stringify(input));
      return this.require(targetUserId);
    });
  }

  async setPassword(targetUserId: string, passwordHash: string, passwordSalt: string, actor: Actor | undefined) {
    this.inTransaction(() => {
      const user = this.require(targetUserId);
      this.database
        .prepare('UPDATE users SET password_hash = ?, password_salt = ?, updated_at = ? WHERE id = ?')
        .run(passwordHash, passwordSalt, new Date().toISOString(), targetUserId);
      this.database.prepare('DELETE FROM sessions WHERE user_id = ?').run(targetUserId);
      dropUserPasskeys(this.database, targetUserId);
      this.audit(actor, 'reset_user_password', user, 'Password reset by admin; active sessions revoked');
    });
  }

  async deleteUser(targetUserId: string, actor: Actor | undefined, snapshot: AdminUserRecord) {
    this.inTransaction(() => {
      const current = getUser(this.database, targetUserId);
      if (current) assertDeleteAllowed(current, actor?.userId, this.otherActiveAdmins(targetUserId));
      deleteCapabilityConsentsForUser(this.database, targetUserId);
      this.database.prepare('DELETE FROM users WHERE id = ?').run(targetUserId);
      this.audit(actor, 'delete_user', snapshot, 'User account and candidate dossier deleted');
    });
  }

  private require(userId: string): AdminUserRecord {
    const user = getUser(this.database, userId);
    if (!user) throw new Error(USER_NOT_FOUND);
    return user;
  }

  private otherActiveAdmins(targetUserId: string): number {
    return (this.database.prepare(OTHER_ACTIVE_ADMINS).get(targetUserId) as { count: number }).count;
  }

  private audit(actor: Actor | undefined, action: string, subject: AdminUserRecord, detail: string): void {
    if (!actor) return;
    recordAdminAudit(this.database, {
      actorUserId: actor.userId,
      actorUsername: actor.username,
      action,
      subjectUserId: subject.id,
      subjectUsername: subject.username,
      detail,
    });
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
