import type { InterfaceLanguage } from '../../shared/i18n/language';
import type { DatabaseSync } from 'node:sqlite';
import { writeBriefly } from '../data/sqliteBriefLock';
import { BACKGROUND_BUSY_RETRY_MS, retryOnSqliteBusy } from '../data/sqliteBusyRetry';
import type {
  AccountOpsStore,
  AuditWrite,
  CandidateContact,
  CandidateLanguageChoice,
  ConsentWrite,
  ProfileWrite,
  RevokeSessionResult,
  SeedAccountWrite,
} from './accountOpsStore';
import { recordAdminAudit } from './adminUserManager';
import type { SessionRow } from './authServiceCoreQueries';
import {
  listConsents,
  purgeExpiredRetention,
  recordLegalConsent,
  stampContractEnd,
  stampContractEndByCandidate,
  clearContractEndByCandidate,
  type LegalConsentRecord,
  type RetentionSweepResult,
} from './legalConsentStore';
import { revokeAccountSessionForUser, revokeSessionsOfCandidate } from './revokeAccountSession';
import { labelSessionDevice, recordSessionIp } from './sessionRepository';

/** SQLite-реализация на соединении службы входа: тело каждой операции синхронное, поэтому она атомарна. */
export class SqliteAccountOpsStore implements AccountOpsStore {
  constructor(private readonly database: DatabaseSync) {}

  async mirrorCandidate(): Promise<void> {
    // Кандидаты и пользователи в одной базе SQLite: запись уже есть.
  }

  async forgetCandidate(): Promise<void> {
    // Хранилище кандидатов удаляет свою строку, пользователь уходит каскадом.
  }

  async upsertSeedAccount(seed: SeedAccountWrite): Promise<void> {
    this.database
      .prepare(
        `INSERT INTO users
          (id, username, role, password_salt, password_hash, candidate_id, is_test, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, 1, ?, ?)
         ON CONFLICT(username) DO UPDATE SET
           role = excluded.role, password_salt = excluded.password_salt, password_hash = excluded.password_hash,
           candidate_id = excluded.candidate_id, is_test = 1, updated_at = excluded.updated_at`,
      )
      .run(seed.id, seed.username, seed.role, seed.passwordSalt, seed.passwordHash, seed.candidateId, seed.createdAt, seed.now);
  }

  async revokeCandidateSessions(candidateId: string): Promise<number> {
    return revokeSessionsOfCandidate(this.database, candidateId);
  }

  async labelSession(tokenHash: string, label: string): Promise<void> {
    labelSessionDevice(this.database, tokenHash, label);
  }

  async recordSessionIp(tokenHash: string, ip: string): Promise<void> {
    recordSessionIp(this.database, tokenHash, ip);
  }

  async listSessions(userId: string, now: string): Promise<SessionRow[]> {
    return this.database
      .prepare(
        `SELECT token_hash, expires_at, created_at, last_seen_at, device_id_hash, device_label, ip
         FROM sessions WHERE user_id = ? AND expires_at > ?
         ORDER BY last_seen_at DESC, created_at DESC`,
      )
      .all(userId, now) as unknown as SessionRow[];
  }

  async updateProfile(userId: string, profile: ProfileWrite): Promise<void> {
    this.database
      .prepare(
        `UPDATE users SET email = ?, display_name = ?, headline = ?, location = ?,
           work_mode = ?, timezone = ?, profile_updated_at = ?, updated_at = ? WHERE id = ?`,
      )
      .run(
        profile.email,
        profile.displayName,
        profile.headline,
        profile.location,
        profile.workMode,
        profile.timezone,
        profile.now,
        profile.now,
        userId,
      );
  }

  async saveInterfaceLanguage(userId: string, language: InterfaceLanguage, now: string): Promise<void> {
    this.database
      .prepare('UPDATE users SET interface_language = ?, updated_at = ? WHERE id = ?')
      .run(language, now, userId);
  }

  async revokeOtherSessions(userId: string, keepTokenHash: string): Promise<number> {
    const result = this.database
      .prepare('DELETE FROM sessions WHERE user_id = ? AND token_hash <> ?')
      .run(userId, keepTokenHash);
    return Number(result.changes);
  }

  async revokeAccountSession(
    userId: string,
    currentTokenHash: string,
    sessionId: string,
  ): Promise<RevokeSessionResult> {
    return revokeAccountSessionForUser(this.database, userId, currentTokenHash, sessionId);
  }

  async candidateTimezone(candidateId: string): Promise<string | null> {
    const row = this.database
      .prepare(
        `SELECT timezone FROM users WHERE candidate_id = ? AND role = 'candidate'
         ORDER BY created_at DESC LIMIT 1`,
      )
      .get(candidateId) as { timezone: string | null } | undefined;
    return row?.timezone ?? null;
  }

  async candidateLanguage(candidateId: string): Promise<CandidateLanguageChoice | null> {
    const row = this.database
      .prepare(
        `SELECT username, interface_language AS "interfaceLanguage" FROM users
         WHERE candidate_id = ? AND role = 'candidate' ORDER BY created_at DESC LIMIT 1`,
      )
      .get(candidateId) as unknown as CandidateLanguageChoice | undefined;
    return row ? { ...row } : null;
  }

  async candidateContact(candidateId: string): Promise<CandidateContact | null> {
    return (
      (this.database
        .prepare(
          `SELECT candidate_id, email, display_name, role, is_test, created_at
           FROM users WHERE candidate_id = ? AND role = 'candidate' AND blocked_at IS NULL AND email IS NOT NULL
           ORDER BY created_at DESC LIMIT 1`,
        )
        .get(candidateId) as CandidateContact | undefined) ?? null
    );
  }

  async recordConsent(input: ConsentWrite): Promise<void> {
    recordLegalConsent(this.database, { ...input });
  }

  async listConsents(userId: string): Promise<readonly LegalConsentRecord[]> {
    return listConsents(this.database, userId);
  }

  async stampContractEnd(userId: string, endedAt: string): Promise<void> {
    stampContractEnd(this.database, userId, endedAt);
  }

  async stampContractEndByCandidate(candidateId: string, endedAt: string): Promise<void> {
    stampContractEndByCandidate(this.database, candidateId, endedAt);
  }

  async clearContractEndByCandidate(candidateId: string): Promise<void> {
    clearContractEndByCandidate(this.database, candidateId);
  }

  async recordAudit(entry: AuditWrite): Promise<void> {
    recordAdminAudit(this.database, entry);
  }

  async purgeExpiredRetention(now: string, limit: number): Promise<RetentionSweepResult> {
    // Уборка стартует вместе с вебом, пока обслуживание пишет: ждём вне потока (B702).
    return retryOnSqliteBusy(
      () => writeBriefly(this.database, () => purgeExpiredRetention(this.database, now, limit)),
      { delaysMs: BACKGROUND_BUSY_RETRY_MS },
    );
  }
}
