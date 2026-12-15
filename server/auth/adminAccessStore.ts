import {
  ADMIN_PERMISSION_KEYS,
  DEFAULT_ADMIN_PERMISSIONS,
  resolveAdminPermissions,
  type AdminPermission,
  type AdminPermissionOverrides,
} from '../../shared/roleMatrix';
import type { AuthPrincipal, CareerPartnerCandidate, CareerPartnerCandidatePage, UserRole } from './authTypes';

/** Строка прав пользователя: роль с учётом подмены и разбор прав хранятся текстом. */
export interface PermissionRow {
  readonly role: UserRole;
  readonly admin_permissions_json: string | null;
}

export type PermissionDecision =
  | { readonly changed: false }
  | { readonly changed: true; readonly json: string | null; readonly detail: string };

export interface CandidateAssignmentRow {
  readonly user_id: string;
  readonly candidate_id: string;
  readonly display_name: string | null;
  readonly headline: string | null;
  readonly location: string | null;
}

export interface Actor {
  readonly userId: string;
  readonly username: string;
}

export const PARTNER_NOT_FOUND = 'Партнёр или кандидат не найден.';

/**
 * Админ-доступ (B859): права администраторов и закрепление кандидатов за карьерными партнёрами.
 * SQLite и PostgreSQL за одним интерфейсом и одним контрактным набором. Операции, которые читают
 * и пишут, выполняются целиком внутри одной транзакции хранилища: параллельные запросы идут по очереди.
 */
export interface AdminAccessPersistence {
  getPermissionRow(userId: string): Promise<PermissionRow | null>;
  /**
   * Читает права под блокировкой, спрашивает `decide` и, если нужно, записывает и пишет журнал —
   * всё одной транзакцией. `null` — пользователя нет. Ошибка из `decide` откатывает транзакцию.
   */
  changePermission(
    targetUserId: string,
    actor: Actor,
    permission: AdminPermission,
    enabled: boolean,
    decide: (row: PermissionRow, activeAdmins: number) => PermissionDecision,
  ): Promise<PermissionRow | null>;
  listAssigned(partnerUserId: string, limit: number, offset: number): Promise<{ total: number; rows: CandidateAssignmentRow[] }>;
  getAssigned(partnerUserId: string, candidateUserId: string): Promise<CandidateAssignmentRow | null>;
  /** `false`, если закрепление уже было. Нет партнёра или кандидата — ошибка `PARTNER_NOT_FOUND`. */
  assign(partnerUserId: string, candidateUserId: string, actor: Actor): Promise<boolean>;
  remove(partnerUserId: string, candidateUserId: string, actor: Actor): Promise<boolean>;
}

function deniedOverrides(): AdminPermissionOverrides {
  return { can_view_candidates: false, can_edit_campaigns: false, can_manage_pool: false, can_view_audit: false };
}

export function parsePermissionOverrides(value: string | null): AdminPermissionOverrides {
  if (!value) return {};
  try {
    const parsed: unknown = JSON.parse(value);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return deniedOverrides();
    const source = parsed as Record<string, unknown>;
    return Object.fromEntries(
      ADMIN_PERMISSION_KEYS.flatMap((key) => (typeof source[key] === 'boolean' ? [[key, source[key]]] : [])),
    ) as AdminPermissionOverrides;
  } catch {
    return deniedOverrides();
  }
}

function snapshotOf(row: PermissionRow) {
  const overrides = parsePermissionOverrides(row.admin_permissions_json);
  return { role: row.role, overrides, permissions: resolveAdminPermissions(row.role, overrides) };
}

function toCandidate(row: CandidateAssignmentRow): CareerPartnerCandidate {
  return {
    userId: row.user_id,
    candidateId: row.candidate_id,
    displayName: row.display_name,
    headline: row.headline,
    location: row.location,
  };
}

export class AdminAccessStore {
  constructor(private readonly storage: AdminAccessPersistence) {}

  async getAdminPermissionSnapshot(userId: string) {
    const row = await this.storage.getPermissionRow(userId);
    return row ? snapshotOf(row) : null;
  }

  async setAdminPermission(
    targetUserId: string,
    permission: AdminPermission,
    enabled: boolean,
    actor: AuthPrincipal,
  ) {
    if (actor.role !== 'admin') throw new Error('Недостаточно прав.');
    const after = await this.storage.changePermission(
      targetUserId,
      { userId: actor.userId, username: actor.username },
      permission,
      enabled,
      (row, activeAdmins) => {
        const current = snapshotOf(row);
        if (current.permissions[permission] === enabled) return { changed: false };
        if (actor.userId === targetUserId && activeAdmins <= 1) {
          throw new Error('Последний суперадминистратор не может менять свои права.');
        }
        const overrides: Partial<Record<AdminPermission, boolean>> = { ...current.overrides };
        if (DEFAULT_ADMIN_PERMISSIONS[current.role][permission] === enabled) delete overrides[permission];
        else overrides[permission] = enabled;
        return {
          changed: true,
          json: Object.keys(overrides).length ? JSON.stringify(overrides) : null,
          detail: JSON.stringify({ permission, enabled }),
        };
      },
    );
    if (!after) throw new Error('Пользователь не найден.');
    return snapshotOf(after);
  }

  async listCareerPartnerCandidates(partnerUserId: string, limit = 20, offset = 0): Promise<CareerPartnerCandidatePage> {
    const { total, rows } = await this.storage.listAssigned(partnerUserId, limit, offset);
    const items = rows.map(toCandidate);
    return { total, items, nextOffset: offset + items.length < total ? offset + items.length : null };
  }

  async getAssignedCareerPartnerCandidate(partnerUserId: string, candidateUserId: string) {
    const row = await this.storage.getAssigned(partnerUserId, candidateUserId);
    return row ? toCandidate(row) : null;
  }

  assignCandidateToPartner(partnerUserId: string, candidateUserId: string, actor: AuthPrincipal): Promise<boolean> {
    return this.storage.assign(partnerUserId, candidateUserId, { userId: actor.userId, username: actor.username });
  }

  removeCandidateFromPartner(partnerUserId: string, candidateUserId: string, actor: AuthPrincipal): Promise<boolean> {
    return this.storage.remove(partnerUserId, candidateUserId, { userId: actor.userId, username: actor.username });
  }
}
