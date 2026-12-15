import type { AdminPermission } from '../../shared/roleMatrix';
import type { AuthPrincipal } from './authTypes';
import { AdminAccessStore, type AdminAccessPersistence } from './adminAccessStore';

/** Методы админ-доступа службы входа; хранение — SQLite на её соединении или PostgreSQL (B859). */
export function createAdminAccessMethods(storage: AdminAccessPersistence) {
  const store = new AdminAccessStore(storage);
  return {
    getAdminPermissionSnapshot: (userId: string) => store.getAdminPermissionSnapshot(userId),
    setAdminPermission: (
      targetUserId: string,
      permission: AdminPermission,
      enabled: boolean,
      actorPrincipal: AuthPrincipal,
    ) => store.setAdminPermission(targetUserId, permission, enabled, actorPrincipal),
    listCareerPartnerCandidates: (partnerUserId: string, limit: number, offset: number) =>
      store.listCareerPartnerCandidates(partnerUserId, limit, offset),
    getAssignedCareerPartnerCandidate: (partnerUserId: string, candidateUserId: string) =>
      store.getAssignedCareerPartnerCandidate(partnerUserId, candidateUserId),
    assignCandidateToPartner: (partnerUserId: string, candidateUserId: string, actorPrincipal: AuthPrincipal) =>
      store.assignCandidateToPartner(partnerUserId, candidateUserId, actorPrincipal),
    removeCandidateFromPartner: (partnerUserId: string, candidateUserId: string, actorPrincipal: AuthPrincipal) =>
      store.removeCandidateFromPartner(partnerUserId, candidateUserId, actorPrincipal),
  };
}
