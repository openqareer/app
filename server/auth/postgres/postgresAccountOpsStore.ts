import type { InterfaceLanguage } from '../../../shared/i18n/language';
import { randomBytes, randomUUID } from 'node:crypto';
import type { PgPool } from '../../data/postgres/pgPool';
import type {
  AccountOpsStore,
  AuditWrite,
  CandidateContact,
  CandidateLanguageChoice,
  ConsentWrite,
  ProfileWrite,
  RevokeSessionResult,
  SeedAccountWrite,
} from '../accountOpsStore';
import type { SessionRow } from '../authServiceCoreQueries';
import { retentionCutoffFor } from '../../domain/dataRetention';
import type { LegalConsentRecord, RetentionSweepResult } from '../legalConsentStore';

/** Документы хранятся строкой JSON; повреждённая строка не роняет чтение. */
function parseDocuments(raw: string): readonly string[] {
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === 'string') : [];
  } catch {
    return [];
  }
}

/** PostgreSQL-реализация: одна операция — один запрос или одна транзакция на одном соединении. */
export class PostgresAccountOpsStore implements AccountOpsStore {
  constructor(private readonly pool: PgPool) {}

  async mirrorCandidate(candidate: { id: string; dataClass: 'synthetic' | 'personal'; locale: 'ru-RU' | 'en-US' }): Promise<void> {
    const now = new Date().toISOString();
    await this.pool.query(
      `INSERT INTO candidates (id, token_hash, data_class, locale, created_at, updated_at)
       VALUES ($1, $2, $3, $4, $5, $5) ON CONFLICT (id) DO NOTHING`,
      [candidate.id, randomBytes(32).toString('hex'), candidate.dataClass, candidate.locale, now],
    );
  }

  async forgetCandidate(candidateId: string): Promise<void> {
    await this.pool.query('DELETE FROM candidates WHERE id = $1', [candidateId]);
  }

  async upsertSeedAccount(seed: SeedAccountWrite): Promise<void> {
    await this.pool.query(
      `INSERT INTO users
        (id, username, role, password_salt, password_hash, candidate_id, is_test, created_at, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, 1, $7, $8)
       ON CONFLICT (username) DO UPDATE SET
         role = excluded.role, password_salt = excluded.password_salt, password_hash = excluded.password_hash,
         candidate_id = excluded.candidate_id, is_test = 1, updated_at = excluded.updated_at`,
      [seed.id, seed.username, seed.role, seed.passwordSalt, seed.passwordHash, seed.candidateId, seed.createdAt, seed.now],
    );
  }

  async revokeCandidateSessions(candidateId: string): Promise<number> {
    const rows = await this.pool.query(
      'DELETE FROM sessions WHERE user_id IN (SELECT id FROM users WHERE candidate_id = $1) RETURNING token_hash',
      [candidateId],
    );
    return rows.length;
  }

  async labelSession(tokenHash: string, label: string): Promise<void> {
    await this.pool.query('UPDATE sessions SET device_label = $1 WHERE token_hash = $2 AND device_label IS NULL', [
      label,
      tokenHash,
    ]);
  }

  async recordSessionIp(tokenHash: string, ip: string): Promise<void> {
    await this.pool.query(
      'UPDATE sessions SET ip = $1 WHERE token_hash = $2 AND ip IS NULL AND impersonated_by IS NULL',
      [ip, tokenHash],
    );
  }

  async listSessions(userId: string, now: string): Promise<SessionRow[]> {
    const rows = await this.pool.query<SessionRow>(
      `SELECT token_hash, expires_at, created_at, last_seen_at, device_id_hash, device_label, ip
       FROM sessions WHERE user_id = $1 AND expires_at > $2
       ORDER BY last_seen_at DESC, created_at DESC`,
      [userId, now],
    );
    return [...rows];
  }

  async updateProfile(userId: string, profile: ProfileWrite): Promise<void> {
    await this.pool.query(
      `UPDATE users SET email = $1, display_name = $2, headline = $3, location = $4,
         work_mode = $5, timezone = $6, profile_updated_at = $7, updated_at = $7 WHERE id = $8`,
      [profile.email, profile.displayName, profile.headline, profile.location, profile.workMode, profile.timezone, profile.now, userId],
    );
  }

  async saveInterfaceLanguage(userId: string, language: InterfaceLanguage, now: string): Promise<void> {
    await this.pool.query('UPDATE users SET interface_language = $1, updated_at = $2 WHERE id = $3', [language, now, userId]);
  }

  async revokeOtherSessions(userId: string, keepTokenHash: string): Promise<number> {
    const rows = await this.pool.query(
      'DELETE FROM sessions WHERE user_id = $1 AND token_hash <> $2 RETURNING token_hash',
      [userId, keepTokenHash],
    );
    return rows.length;
  }

  async revokeAccountSession(
    userId: string,
    currentTokenHash: string,
    sessionId: string,
    now: string,
  ): Promise<RevokeSessionResult> {
    return this.pool.transaction(async (tx) => {
      const match = await tx.query<{ token_hash: string; device_id_hash: string | null }>(
        `SELECT token_hash, device_id_hash FROM sessions
         WHERE user_id = $1 AND expires_at > $2 AND substr(token_hash, 1, 16) = $3 FOR UPDATE`,
        [userId, now, sessionId],
      );
      const target = match[0];
      if (match.length !== 1 || !target) return 'not_found';
      if (target.token_hash === currentTokenHash) return 'current';
      if (target.device_id_hash) {
        await tx.query('DELETE FROM sessions WHERE user_id = $1 AND device_id_hash = $2', [userId, target.device_id_hash]);
      } else {
        await tx.query('DELETE FROM sessions WHERE user_id = $1 AND token_hash = $2', [userId, target.token_hash]);
      }
      return 'revoked';
    });
  }

  async candidateTimezone(candidateId: string): Promise<string | null> {
    const rows = await this.pool.query<{ timezone: string | null }>(
      `SELECT timezone FROM users WHERE candidate_id = $1 AND role = 'candidate'
       ORDER BY created_at DESC LIMIT 1`,
      [candidateId],
    );
    return rows[0]?.timezone ?? null;
  }

  async candidateLanguage(candidateId: string): Promise<CandidateLanguageChoice | null> {
    const rows = await this.pool.query<CandidateLanguageChoice>(
      `SELECT username, interface_language AS "interfaceLanguage" FROM users
       WHERE candidate_id = $1 AND role = 'candidate' ORDER BY created_at DESC LIMIT 1`,
      [candidateId],
    );
    return rows[0] ?? null;
  }

  async candidateContact(candidateId: string): Promise<CandidateContact | null> {
    const rows = await this.pool.query<CandidateContact>(
      `SELECT candidate_id, email, display_name, role, is_test, created_at
       FROM users WHERE candidate_id = $1 AND role = 'candidate' AND blocked_at IS NULL AND email IS NOT NULL
       ORDER BY created_at DESC LIMIT 1`,
      [candidateId],
    );
    return rows[0] ?? null;
  }

  async recordConsent(input: ConsentWrite): Promise<void> {
    await this.pool.query(
      `INSERT INTO legal_consents (id, user_id, version_id, documents, accepted_at, contract_ended_at)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [
        randomUUID(),
        input.userId,
        input.versionId,
        JSON.stringify([...input.documents]),
        input.acceptedAt ?? new Date().toISOString(),
        input.contractEndedAt ?? null,
      ],
    );
  }

  async listConsents(userId: string): Promise<readonly LegalConsentRecord[]> {
    const rows = await this.pool.query<{
      version_id: string;
      documents: string;
      accepted_at: string;
      contract_ended_at: string | null;
    }>(
      `SELECT version_id, documents, accepted_at, contract_ended_at
       FROM legal_consents WHERE user_id = $1 ORDER BY accepted_at`,
      [userId],
    );
    return rows.map((row) => ({
      versionId: row.version_id,
      documents: parseDocuments(row.documents),
      acceptedAt: row.accepted_at,
      contractEndedAt: row.contract_ended_at,
    }));
  }

  async stampContractEnd(userId: string, endedAt: string): Promise<void> {
    await this.pool.query(
      'UPDATE legal_consents SET contract_ended_at = $1 WHERE user_id = $2 AND contract_ended_at IS NULL',
      [endedAt, userId],
    );
  }

  async stampContractEndByCandidate(candidateId: string, endedAt: string): Promise<void> {
    await this.pool.query(
      `UPDATE legal_consents SET contract_ended_at = $1
       WHERE user_id IN (SELECT id FROM users WHERE candidate_id = $2) AND contract_ended_at IS NULL`,
      [endedAt, candidateId],
    );
  }

  async clearContractEndByCandidate(candidateId: string): Promise<void> {
    await this.pool.query(
      `UPDATE legal_consents SET contract_ended_at = NULL
       WHERE user_id IN (SELECT id FROM users WHERE candidate_id = $1)`,
      [candidateId],
    );
  }

  async recordAudit(entry: AuditWrite): Promise<void> {
    await this.pool.query(
      `INSERT INTO admin_audit (id, actor_user_id, actor_username, action, subject_user_id, subject_username, detail, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [
        randomUUID(),
        entry.actorUserId,
        entry.actorUsername,
        entry.action,
        entry.subjectUserId ?? null,
        entry.subjectUsername ?? null,
        entry.detail ?? null,
        new Date().toISOString(),
      ],
    );
  }

  async purgeExpiredRetention(now: string, limit: number): Promise<RetentionSweepResult> {
    const consentCutoff = retentionCutoffFor('записи об акцепте юридических документов', now);
    const auditCutoff = retentionCutoffFor('журналы безопасности', now);
    return this.pool.transaction(async (tx) => {
      // Аккаунты, удалённые до уборщика: отметка ставится в момент первой уборки.
      await tx.query(
        `UPDATE legal_consents SET contract_ended_at = $1
         WHERE contract_ended_at IS NULL AND user_id NOT IN (SELECT id FROM users)`,
        [now],
      );
      let consents = 0;
      if (consentCutoff) {
        const removed = await tx.query(
          `DELETE FROM legal_consents WHERE id IN (
             SELECT id FROM legal_consents
             WHERE contract_ended_at IS NOT NULL AND contract_ended_at < $1 LIMIT $2
           ) RETURNING id`,
          [consentCutoff, limit],
        );
        consents = removed.length;
        // Согласия на возможности лежат в SQLite у данных кандидатов: их уборка идёт там (`capabilityConsentPurge`).
      }
      let securityLog = 0;
      if (auditCutoff) {
        const removed = await tx.query(
          'DELETE FROM admin_audit WHERE id IN (SELECT id FROM admin_audit WHERE created_at < $1 LIMIT $2) RETURNING id',
          [auditCutoff, limit],
        );
        securityLog = removed.length;
      }
      return { consents, securityLog };
    });
  }
}
