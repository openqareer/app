import type { DatabaseSync } from 'node:sqlite';
import type { VerificationWrite } from './userAccountStore';

/** Единственное место, где SQLite-строка подтверждения почты записывается при регистрации. */
export function writeVerificationSync(database: DatabaseSync, write: VerificationWrite): void {
  if (write.kind === 'verified') {
    database
      .prepare(
        `INSERT INTO email_verifications
          (candidate_id, code_hash, expires_at, attempts, last_sent_at, verified_at)
         VALUES (?, NULL, NULL, 0, NULL, ?)
         ON CONFLICT(candidate_id) DO UPDATE SET
           code_hash = NULL, expires_at = NULL, attempts = 0,
           last_sent_at = NULL, verified_at = excluded.verified_at`,
      )
      .run(write.candidateId, write.verifiedAt);
    return;
  }
  database
    .prepare(
      `INSERT INTO email_verifications
        (candidate_id, code_hash, expires_at, attempts, last_sent_at, verified_at)
       VALUES (?, ?, ?, 0, NULL, NULL)
       ON CONFLICT(candidate_id) DO UPDATE SET
         code_hash = excluded.code_hash, expires_at = excluded.expires_at,
         attempts = 0, last_sent_at = NULL, verified_at = NULL`,
    )
    .run(write.candidateId, write.codeHash, write.expiresAt);
}
