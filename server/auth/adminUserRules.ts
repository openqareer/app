import type { AdminUserRecord, UserRole } from './authTypes';

/** Действующий суперадминистратор: роль `admin` без подмены и не заблокирован. */
export function isActiveSuperAdmin(user: Pick<AdminUserRecord, 'role' | 'blockedAt'>): boolean {
  return user.role === 'admin' && !user.blockedAt;
}

const LAST_ADMIN_SELF_ROLE = 'Последний суперадминистратор не может менять свою роль.';
const LAST_ADMIN_REMOVED = 'Последний суперадминистратор не может быть снят.';

/**
 * B859: «последний действующий администратор» проверяется при любом снятии, не только при самоснятии.
 * `otherActiveAdmins` — сколько действующих суперадминистраторов останется без цели. Вызывается внутри
 * транзакции под замком состава администраторов: два запроса не увидят одно и то же число.
 */
export function assertRoleChangeAllowed(
  user: AdminUserRecord,
  newRole: UserRole,
  actorUserId: string | undefined,
  otherActiveAdmins: number,
): void {
  if (!isActiveSuperAdmin(user) || newRole === 'admin' || otherActiveAdmins > 0) return;
  throw new Error(actorUserId === user.id ? LAST_ADMIN_SELF_ROLE : LAST_ADMIN_REMOVED);
}

export function assertBlockAllowed(
  user: AdminUserRecord,
  blocked: boolean,
  actorUserId: string | undefined,
  otherActiveAdmins: number,
): void {
  if (actorUserId === user.id && blocked) throw new Error('Администратор не может заблокировать сам себя.');
  if (blocked && isActiveSuperAdmin(user) && otherActiveAdmins === 0) throw new Error(LAST_ADMIN_REMOVED);
}

export function assertDeleteAllowed(
  user: AdminUserRecord,
  actorUserId: string | undefined,
  otherActiveAdmins: number,
): void {
  if (actorUserId === user.id) throw new Error('Администратор не может удалить собственный аккаунт.');
  if (isActiveSuperAdmin(user) && otherActiveAdmins === 0) throw new Error(LAST_ADMIN_REMOVED);
}
