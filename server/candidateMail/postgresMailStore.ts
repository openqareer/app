import { randomUUID } from 'node:crypto';
import type { CabinetLanguage } from '../../shared/i18n/language';
import type { PgPool, PgSession } from '../data/postgres/pgPool';
import { newMailAddress } from './mailAddress';
import { accountOf, claimOf, letterOf, mailboxOf, type AccountRow, type BoxRow, type ClaimRow, type LetterRow } from './mailRows';
import {
  ADDRESS_ATTEMPTS, DAY_MS, FORWARD_TRIED_MS, LETTER_KEPT_MS, LETTERS_SHOWN, RAW_BYTES, RAW_KEPT_MS, rawLimitOf,
  UNLOCK_ATTEMPTS, UNLOCK_CODES_PER_DAY, UNLOCK_PAUSE_MS, type RawLimits,
} from './mailRules';
import type { MailSeal } from './mailSeal';
import type {
  CandidateMailStore, ClaimUpdate, DueForward, Mailbox, MailClaim, MailLetter, MailUsage, NewClaim, NewLetter,
  SaveOutcome, SiteAccount, TakenForward,
} from './mailStore';

export class PostgresMailStore implements CandidateMailStore {
  constructor(
    private readonly pool: PgPool,
    private readonly seal: MailSeal,
    private readonly rawBytes: RawLimits = RAW_BYTES,
  ) {}

  async mailbox(candidateId: string): Promise<Mailbox | null> {
    const [row] = await this.pool.query<BoxRow>('SELECT * FROM candidate_mail_boxes WHERE candidate_id = $1', [candidateId]);
    return mailboxOf(row, this.seal);
  }

  async mailboxByAddress(address: string): Promise<Mailbox | null> {
    const hash = this.seal.fingerprint('address', address);
    const [row] = await this.pool.query<BoxRow>('SELECT * FROM candidate_mail_boxes WHERE address_hash = $1', [hash]);
    return mailboxOf(row, this.seal);
  }

  async openMailbox(input: Parameters<CandidateMailStore['openMailbox']>[0], now: Date): Promise<Mailbox> {
    for (let attempt = 0; attempt < ADDRESS_ATTEMPTS; attempt += 1) {
      const existing = await this.mailbox(input.candidateId);
      if (existing) return existing;
      const address = newMailAddress(input.displayName);
      const hash = this.seal.fingerprint('address', address);
      await this.pool.transaction(async (tx) => {
        const issued = await tx.query('INSERT INTO candidate_mail_issued (address_hash) VALUES ($1) ON CONFLICT DO NOTHING RETURNING address_hash', [hash]);
        if (issued.length === 0) return;
        await tx.query(
          `INSERT INTO candidate_mail_boxes (candidate_id, address_hash, address_sealed, personal_email_sealed, language, created_at)
           VALUES ($1, $2, $3, $4, $5, $6) ON CONFLICT (candidate_id) DO NOTHING`,
          [
            input.candidateId, hash, this.seal.seal(address, `address:${input.candidateId}`),
            this.seal.seal(input.personalEmail, `email:${input.candidateId}`), input.language, now,
          ],
        );
      });
    }
    const opened = await this.mailbox(input.candidateId);
    if (!opened) throw new Error('candidate_mail_address_not_issued');
    return opened;
  }

  async refreshMailbox(candidateId: string, personalEmail: string, language: CabinetLanguage): Promise<void> {
    await this.pool.query(
      'UPDATE candidate_mail_boxes SET personal_email_sealed = $2, language = $3 WHERE candidate_id = $1 AND locked_at IS NULL',
      [candidateId, this.seal.seal(personalEmail, `email:${candidateId}`), language],
    );
  }

  async createClaim(claim: NewClaim, now: Date, expiresAt: Date): Promise<MailClaim> {
    const rows = await this.pool.transaction(async (tx) => {
      await this.lockBox(tx, claim.candidateId);
      await tx.query(
        `UPDATE candidate_mail_claims SET state = 'closed', secret_sealed = NULL WHERE candidate_id = $1 AND host = $2 AND state <> 'closed'`,
        [claim.candidateId, claim.host],
      );
      return tx.query<ClaimRow>(
        `INSERT INTO candidate_mail_claims (id, candidate_id, device_hash, host, company, platform, state, created_at, expires_at)
         VALUES ($1, $2, $3, $4, $5, $6, 'waiting', $7, $8) RETURNING *`,
        [randomUUID(), claim.candidateId, claim.deviceHash, claim.host, claim.company, claim.platform, now, expiresAt],
      );
    });
    return claimOf(rows[0], this.seal);
  }

  /** Все решения по заявкам одного кандидата идут по очереди: два письма сразу не дадут два «найдено». */
  private async lockBox(tx: PgSession, candidateId: string): Promise<void> {
    await tx.query('SELECT candidate_id FROM candidate_mail_boxes WHERE candidate_id = $1 FOR UPDATE', [candidateId]);
  }

  async claim(candidateId: string, claimId: string): Promise<MailClaim | null> {
    const [row] = await this.pool.query<ClaimRow>('SELECT * FROM candidate_mail_claims WHERE id = $1 AND candidate_id = $2', [claimId, candidateId]);
    return row ? claimOf(row, this.seal) : null;
  }

  async claims(candidateId: string): Promise<readonly MailClaim[]> {
    const rows = await this.pool.query<ClaimRow>('SELECT * FROM candidate_mail_claims WHERE candidate_id = $1 ORDER BY created_at', [candidateId]);
    return rows.map((row) => claimOf(row, this.seal));
  }

  async openClaims(candidateId: string, now: Date): Promise<readonly MailClaim[]> {
    const rows = await this.pool.query<ClaimRow>(
      `SELECT * FROM candidate_mail_claims WHERE candidate_id = $1 AND state <> 'closed' AND expires_at > $2 ORDER BY created_at`,
      [candidateId, now],
    );
    return rows.map((row) => claimOf(row, this.seal));
  }

  async acceptReview(candidateId: string, claimId: string, now: Date, forwardAfter: Date): Promise<boolean> {
    return this.pool.transaction(async (tx) => {
      const [claim] = await tx.query<{ letter_id: string | null }>(
        `UPDATE candidate_mail_claims SET state = 'found' WHERE id = $1 AND candidate_id = $2 AND state = 'review' AND expires_at > $3 RETURNING letter_id`,
        [claimId, candidateId, now],
      );
      if (!claim) return false;
      await tx.query(
        `UPDATE candidate_mail_letters SET forward = 'full', forward_after = $2, forward_attempts = 0
         WHERE id = $1 AND deleted_at IS NULL AND raw_sealed IS NOT NULL`,
        [claim.letter_id, forwardAfter],
      );
      return true;
    });
  }

  async finishClaim(claim: MailClaim, created: boolean, now: Date): Promise<void> {
    // Домен, которого кандидат не подтвердил, доверенным не становится.
    const senderDomain = claim.state === 'found' ? claim.senderDomain : null;
    await this.pool.transaction(async (tx) => {
      await tx.query(`UPDATE candidate_mail_claims SET state = 'closed', secret_sealed = NULL WHERE id = $1`, [claim.id]);
      if (!created) return;
      const [account] = await tx.query<{ id: string }>(
        `INSERT INTO candidate_mail_accounts (id, candidate_id, host, company, sender_domain, created_at) VALUES ($1, $2, $3, $4, $5, $6)
         ON CONFLICT (candidate_id, host, company) DO UPDATE SET sender_domain = COALESCE(EXCLUDED.sender_domain, candidate_mail_accounts.sender_domain)
         RETURNING id`,
        [randomUUID(), claim.candidateId, claim.host, claim.company, senderDomain, now],
      );
      if (!claim.letterId || claim.state !== 'found') return;
      // Письмо с этим кодом приложение уже использовало: пересылать его незачем.
      await tx.query(
        `UPDATE candidate_mail_letters SET account_id = $2, raw_sealed = NULL,
           forward = CASE WHEN forward IN ('full', 'notice') THEN 'none' ELSE forward END WHERE id = $1`,
        [claim.letterId, account.id],
      );
    });
  }

  async accounts(candidateId: string): Promise<readonly SiteAccount[]> {
    const rows = await this.pool.query<AccountRow>(
      'SELECT id, host, company, sender_domain, created_at FROM candidate_mail_accounts WHERE candidate_id = $1 ORDER BY created_at DESC',
      [candidateId],
    );
    return rows.map(accountOf);
  }

  async deleteAccount(candidateId: string, accountId: string): Promise<boolean> {
    const rows = await this.pool.query('DELETE FROM candidate_mail_accounts WHERE id = $1 AND candidate_id = $2 RETURNING id', [accountId, candidateId]);
    return rows.length === 1;
  }

  async usage(candidateId: string, since: Date, verified: boolean): Promise<MailUsage> {
    const [row] = await this.pool.query<{ letters: number; text_bytes: number }>(
      `SELECT (count(*) FILTER (WHERE stored_at > $2 AND verified = $3))::int AS letters,
         COALESCE(sum(octet_length(content_sealed)), 0)::float8 AS text_bytes
       FROM candidate_mail_letters WHERE candidate_id = $1`,
      [candidateId, since, verified],
    );
    return { letters: row.letters, textBytes: row.text_bytes };
  }

  async saveLetter(letter: NewLetter, updates: readonly ClaimUpdate[], now: Date): Promise<SaveOutcome> {
    const id = randomUUID();
    return this.pool.transaction(async (tx) => {
      await this.lockBox(tx, letter.candidateId);
      const saved = await tx.query(
        `INSERT INTO candidate_mail_letters
           (id, candidate_id, raw_hash, kind, verified, account_id, content_sealed, raw_sealed, received_at, stored_at, forward, forward_after)
         VALUES ($1, $2, $3, $4, $5, $6, $7,
           CASE WHEN (SELECT COALESCE(sum(octet_length(raw_sealed)), 0) FROM candidate_mail_letters WHERE candidate_id = $2 AND verified = $5)
             + octet_length($8::bytea) <= $13 THEN $8::bytea END,
           $9, $10, $11, $12) ON CONFLICT (candidate_id, raw_hash) DO NOTHING RETURNING id`,
        [
          id, letter.candidateId, letter.rawHash, letter.kind, letter.verified, letter.accountId,
          this.seal.seal(JSON.stringify(letter.content), `letter:${id}`),
          this.seal.sealBytes(letter.raw, `raw:${id}`),
          letter.receivedAt, now, letter.forward, letter.forwardAfter,
          rawLimitOf(this.rawBytes, letter),
        ],
      );
      if (saved.length === 0) return 'duplicate';
      for (const update of updates) await this.applyToClaim(tx, update, id);
      return 'stored';
    });
  }

  /** Второе подходящее письмо не заменяет первое: заявка останавливается, выбирает человек. */
  private async applyToClaim(tx: PgSession, update: ClaimUpdate, letterId: string): Promise<void> {
    const secret = update.secret ? this.seal.seal(update.secret.value, `claim:${update.claimId}`) : null;
    const taken = await tx.query(
      `UPDATE candidate_mail_claims SET state = $2, sender_domain = $3, secret_kind = $4, secret_sealed = $5, letter_id = $6
       WHERE id = $1 AND state = 'waiting' RETURNING id`,
      [update.claimId, update.state, update.senderDomain, update.secret?.kind ?? null, secret, letterId],
    );
    if (taken.length === 1) return;
    await tx.query(
      `UPDATE candidate_mail_claims SET state = 'conflict', secret_kind = NULL, secret_sealed = NULL WHERE id = $1 AND state IN ('review', 'found')`,
      [update.claimId],
    );
  }

  async letters(candidateId: string, scope: 'recent' | 'all' = 'recent'): Promise<readonly MailLetter[]> {
    const rows = await this.pool.query<LetterRow>(
      `SELECT id, kind, verified, account_id, content_sealed, received_at FROM candidate_mail_letters
       WHERE candidate_id = $1 AND deleted_at IS NULL ORDER BY received_at DESC LIMIT $2`,
      [candidateId, scope === 'all' ? null : LETTERS_SHOWN],
    );
    return rows.map((row) => letterOf(row, this.seal));
  }

  /** Строка без содержимого остаётся: повтор того же письма не вернёт удалённое. */
  async deleteLetter(candidateId: string, letterId: string, now: Date): Promise<boolean> {
    const rows = await this.pool.query(
      `UPDATE candidate_mail_letters SET deleted_at = $3, content_sealed = NULL, raw_sealed = NULL,
         forward = CASE WHEN forward IN ('full', 'notice') THEN 'none' ELSE forward END
       WHERE id = $1 AND candidate_id = $2 AND deleted_at IS NULL RETURNING id`,
      [letterId, candidateId, now],
    );
    return rows.length === 1;
  }

  async takeForwards(now: Date, retryAt: Date, limit: number): Promise<readonly DueForward[]> {
    const rows = await this.pool.query<{ id: string; candidate_id: string; forward: 'full' | 'notice'; forward_attempts: number; raw_sealed: Uint8Array | null }>(
      `UPDATE candidate_mail_letters SET forward_after = $2, forward_attempts = forward_attempts + 1
       WHERE id IN (
         SELECT letter.id FROM candidate_mail_letters letter
         JOIN candidate_mail_boxes box ON box.candidate_id = letter.candidate_id AND box.locked_at IS NULL
         WHERE letter.forward IN ('full', 'notice') AND letter.forward_after <= $1
         ORDER BY letter.forward_after LIMIT $3 FOR UPDATE OF letter SKIP LOCKED
       ) RETURNING id, candidate_id, forward, forward_attempts, raw_sealed`,
      [now, retryAt, limit],
    );
    return rows.map((row) => ({
      letterId: row.id,
      candidateId: row.candidate_id,
      mode: row.forward,
      attempts: row.forward_attempts,
      raw: row.raw_sealed ? this.seal.openBytes(Buffer.from(row.raw_sealed), `raw:${row.id}`) : null,
    }));
  }

  async finishForward(due: TakenForward, sent: boolean): Promise<void> {
    await this.pool.query(
      `UPDATE candidate_mail_letters SET forward = $2, raw_sealed = CASE WHEN forward = 'full' AND $2 = 'sent' THEN NULL ELSE raw_sealed END
       WHERE id = $1 AND forward = $3 AND forward_attempts = $4`,
      [due.letterId, sent ? 'sent' : 'failed', due.mode, due.attempts],
    );
  }

  async retryForward(due: TakenForward, retryAt: Date): Promise<void> {
    await this.pool.query('UPDATE candidate_mail_letters SET forward_after = $2 WHERE id = $1 AND forward = $3 AND forward_attempts = $4', [
      due.letterId, retryAt, due.mode, due.attempts,
    ]);
  }

  async expire(now: Date): Promise<void> {
    await this.pool.query(`UPDATE candidate_mail_claims SET state = 'closed', secret_sealed = NULL WHERE expires_at <= $1 AND state <> 'closed'`, [now]);
    await this.pool.query(`DELETE FROM candidate_mail_claims WHERE expires_at <= $1`, [new Date(now.getTime() - DAY_MS)]);
    await this.pool.query(`UPDATE candidate_mail_letters SET forward = 'failed' WHERE stored_at <= $1 AND forward IN ('full', 'notice')`, [
      new Date(now.getTime() - FORWARD_TRIED_MS),
    ]);
    await this.pool.query('UPDATE candidate_mail_letters SET raw_sealed = NULL WHERE stored_at <= $1 AND raw_sealed IS NOT NULL', [
      new Date(now.getTime() - RAW_KEPT_MS),
    ]);
    await this.pool.query('DELETE FROM candidate_mail_letters WHERE received_at <= $1', [new Date(now.getTime() - LETTER_KEPT_MS)]);
  }

  async lock(candidateId: string, now: Date): Promise<void> {
    await this.pool.transaction(async (tx) => {
      await tx.query('UPDATE candidate_mail_boxes SET locked_at = COALESCE(locked_at, $2), unlock_hash = NULL WHERE candidate_id = $1', [candidateId, now]);
      await tx.query(`UPDATE candidate_mail_claims SET state = 'closed', secret_sealed = NULL WHERE candidate_id = $1`, [candidateId]);
    });
  }

  async startUnlock(candidateId: string, codeHash: string, now: Date, expiresAt: Date): Promise<boolean> {
    const rows = await this.pool.query(
      `UPDATE candidate_mail_boxes SET unlock_hash = $2, unlock_expires_at = $4, unlock_attempts = 0, unlock_sent_at = $3,
         unlock_day_codes = CASE WHEN unlock_day_from > $5 THEN unlock_day_codes + 1 ELSE 1 END,
         unlock_day_from = CASE WHEN unlock_day_from > $5 THEN unlock_day_from ELSE $3 END
       WHERE candidate_id = $1 AND locked_at IS NOT NULL
         AND (unlock_sent_at IS NULL OR unlock_sent_at <= $6)
         AND (unlock_day_from IS NULL OR unlock_day_from <= $5 OR unlock_day_codes < $7)
       RETURNING candidate_id`,
      [candidateId, codeHash, now, expiresAt, new Date(now.getTime() - DAY_MS), new Date(now.getTime() - UNLOCK_PAUSE_MS), UNLOCK_CODES_PER_DAY],
    );
    return rows.length === 1;
  }

  async finishUnlock(candidateId: string, codeHash: string, personalEmail: string, now: Date): Promise<boolean> {
    return this.pool.transaction(async (tx) => {
      const [attempt] = await tx.query<{ unlock_hash: string }>(
        `UPDATE candidate_mail_boxes SET unlock_attempts = unlock_attempts + 1
         WHERE candidate_id = $1 AND unlock_hash IS NOT NULL AND unlock_expires_at > $2 AND unlock_attempts < $3 RETURNING unlock_hash`,
        [candidateId, now, UNLOCK_ATTEMPTS],
      );
      if (attempt?.unlock_hash !== codeHash) return false;
      await tx.query(
        'UPDATE candidate_mail_boxes SET locked_at = NULL, unlock_hash = NULL, personal_email_sealed = $2 WHERE candidate_id = $1',
        [candidateId, this.seal.seal(personalEmail, `email:${candidateId}`)],
      );
      return true;
    });
  }

  async startProbe(probeId: string, now: Date, previousBefore: Date, alertAfter: Date): Promise<boolean> {
    const rows = await this.pool.query(
      `INSERT INTO candidate_mail_probe (slot, probe_id, sent_at, alert_after) VALUES (1, $1, $2, $3)
       ON CONFLICT (slot) DO UPDATE SET probe_id = excluded.probe_id, sent_at = excluded.sent_at, alert_after = excluded.alert_after
       WHERE candidate_mail_probe.sent_at <= $4 RETURNING slot`,
      [probeId, now, alertAfter, previousBefore],
    );
    return rows.length === 1;
  }

  async takeMissingProbe(now: Date, retryAt: Date): Promise<string | null> {
    const [row] = await this.pool.query<{ probe_id: string }>(
      'UPDATE candidate_mail_probe SET alert_after = $2 WHERE alert_after <= $1 RETURNING probe_id',
      [now, retryAt],
    );
    return row?.probe_id ?? null;
  }

  async settleProbe(probeId: string): Promise<void> {
    await this.pool.query('UPDATE candidate_mail_probe SET alert_after = NULL WHERE probe_id = $1', [probeId]);
  }

  async purge(candidateId: string): Promise<void> {
    await this.pool.query('DELETE FROM candidate_mail_boxes WHERE candidate_id = $1', [candidateId]);
  }

  close(): Promise<void> {
    return this.pool.end();
  }
}
