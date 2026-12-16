import { reportAuthError } from './authErrorLog';
import { randomBytes, scrypt as scryptCallback } from 'node:crypto';
import { promisify } from 'node:util';
import type {
  AdminAuditPage,
  AdminAuditQuery,
  AdminUserPage,
  AdminUserQuery,
  AdminUserRecord,
  AdminUserUpdateInput,
  AuthPrincipal,
  UserRole,
} from './authTypes';
import type { Actor } from './adminAccessStore';

const scrypt = promisify(scryptCallback);
export const USER_NOT_FOUND = 'Пользователь не найден.';

/**
 * Управление пользователями администратором (B859): SQLite и PostgreSQL за одним интерфейсом и одним
 * контрактным набором. Каждая запись — одна транзакция: проверка «остаётся хотя бы один действующий
 * администратор», изменение и строка журнала. Состав администраторов блокируется на время решения.
 */
export interface AdminUserPersistence {
  listUsers(query: AdminUserQuery): Promise<AdminUserPage>;
  getUser(userId: string): Promise<AdminUserRecord | null>;
  listAudit(query?: AdminAuditQuery): Promise<AdminAuditPage>;
  /** `applied = false` — роль уже такая, ничего не менялось. Карточку для роли «кандидат» создаёт вызывающий заранее. */
  changeRole(
    targetUserId: string,
    newRole: UserRole,
    actor: Actor | undefined,
    newCandidateId: string | null,
  ): Promise<{ readonly record: AdminUserRecord; readonly applied: boolean }>;
  setBlocked(targetUserId: string, blocked: boolean, actor: Actor | undefined): Promise<AdminUserRecord>;
  updateProfile(targetUserId: string, input: AdminUserUpdateInput, actor: Actor | undefined): Promise<AdminUserRecord>;
  setPassword(
    targetUserId: string,
    passwordHash: string,
    passwordSalt: string,
    actor: Actor | undefined,
  ): Promise<void>;
  /** Строку пользователя могло уже снять каскадом удаления карточки кандидата: журнал пишется по снимку. */
  deleteUser(targetUserId: string, actor: Actor | undefined, snapshot: AdminUserRecord): Promise<void>;
}

/** Карточка кандидата живёт отдельно от пользователей: служба получает её через эти вызовы. */
export interface CandidateDossiers {
  create(): Promise<string>;
  discard(candidateId: string): Promise<void>;
  remove(candidateId: string): Promise<void>;
}

const toActor = (principal?: AuthPrincipal): Actor | undefined =>
  principal ? { userId: principal.userId, username: principal.username } : undefined;

export class AdminUserStore {
  constructor(
    private readonly storage: AdminUserPersistence,
    private readonly dossiers: () => CandidateDossiers,
  ) {}

  listUsers(query: AdminUserQuery): Promise<AdminUserPage> {
    return this.storage.listUsers(query);
  }

  getUser(userId: string): Promise<AdminUserRecord | null> {
    return this.storage.getUser(userId);
  }

  listAudit(query?: AdminAuditQuery): Promise<AdminAuditPage> {
    return this.storage.listAudit(query);
  }

  async setUserRole(targetUserId: string, newRole: UserRole, actor?: AuthPrincipal): Promise<AdminUserRecord> {
    const user = await this.storage.getUser(targetUserId);
    if (!user) throw new Error(USER_NOT_FOUND);
    if (user.role === newRole) return user;
    const dossiers = this.dossiers();
    const candidateId = newRole === 'candidate' ? await dossiers.create() : null;
    try {
      const { record, applied } = await this.storage.changeRole(targetUserId, newRole, toActor(actor), candidateId);
      if (!applied && candidateId) await dossiers.discard(candidateId);
      return record;
    } catch (error) {
      if (candidateId) await dossiers
          .discard(candidateId)
          .catch((discardError: unknown) => reportAuthError('auth-discard-candidate-failed', discardError));
      throw error;
    }
  }

  setUserBlocked(targetUserId: string, blocked: boolean, actor?: AuthPrincipal): Promise<AdminUserRecord> {
    return this.storage.setBlocked(targetUserId, blocked, toActor(actor));
  }

  updateUserByAdmin(targetUserId: string, input: AdminUserUpdateInput, actor?: AuthPrincipal): Promise<AdminUserRecord> {
    return this.storage.updateProfile(targetUserId, input, toActor(actor));
  }

  async adminSetUserPassword(targetUserId: string, newPassword: string, actor?: AuthPrincipal): Promise<void> {
    if (!(await this.storage.getUser(targetUserId))) throw new Error(USER_NOT_FOUND);
    if (newPassword.length < 8) throw new Error('Пароль должен быть не менее 8 символов.');
    const salt = randomBytes(16);
    const derived = (await scrypt(newPassword, salt, 64)) as Buffer;
    await this.storage.setPassword(targetUserId, derived.toString('hex'), salt.toString('hex'), toActor(actor));
  }

  async deleteUserByAdmin(targetUserId: string, actor?: AuthPrincipal): Promise<void> {
    const user = await this.storage.getUser(targetUserId);
    if (!user) throw new Error(USER_NOT_FOUND);
    if (actor && actor.userId === targetUserId) throw new Error('Администратор не может удалить собственный аккаунт.');
    // Карточка кандидата уходит первой и каскадом уносит пользователя; у администратора карточки кандидата нет, и он идёт через проверку «последнего».
    if (user.candidateId) await this.dossiers().remove(user.candidateId);
    await this.storage.deleteUser(targetUserId, toActor(actor), user);
  }
}
