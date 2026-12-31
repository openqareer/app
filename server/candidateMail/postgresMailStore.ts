import { randomUUID } from 'node:crypto';
import type { CabinetLanguage } from '../../shared/i18n/language';
import type { PgPool, PgSession } from '../data/postgres/pgPool';
import { newMailAddress } from './mailAddress';
import type { MailSeal } from './mailSeal';
import type {
  CandidateMailStore, ClaimState, ClaimUpdate, DueForward, LetterContent, LetterKind, Mailbox, MailClaim, MailLetter,
  MailPulse, MailUsage, NewClaim, NewLetter, SecretKind, SiteAccount,
} from './mailStore';

const DAY_MS = 86_400_000;
const LETTER_KEPT_MS = 365 * DAY_MS;
const RAW_KEPT_MS = 30 * DAY_MS;
const FORWARD_TRIED_MS = 7 * DAY_MS;
/** Сколько исходников держим на один ящик. Сверх предела остаётся текст письма, а база не переполняется. */
const RAW_BYTES = { unverified: 50_000_000, verified: 200_000_000, full: 500_000_000 } as const;
const LETTERS_SHOWN = 500;
const UNLOCK_ATTEMPTS = 5;
const UNLOCK_CODES_PER_DAY = 5;
const UNLOCK_PAUSE_MS = 60_000;
const ADDRESS_ATTEMPTS = 5;

interface BoxRow {
  candidate_id: string;
  address_sealed: string;
  personal_email_sealed: string;
  language: string;
  locked_at: Date | null;
}
interface ClaimRow {
  id: string;
  candidate_id: string;
  device_hash: string;
  host: string;
  company: string;
  platform: string;
  state: ClaimState;
  sender_domain: string | null;
  secret_kind: SecretKind | null;
  secret_sealed: string | null;
  letter_id: string | null;
  created_at: Date;
  expires_at: Date;
}
interface LetterRow {
  id: string;
  kind: LetterKind;
  verified: boolean;
  account_id: string | null;
  content_sealed: string;
  received_at: Date;
}

const iso = (value: Date): string => new Date(value).toISOString();

export class PostgresMailStore implements CandidateMailStore {
  constructor(
    private readonly pool: PgPool,
    private readonly seal: MailSeal,
    private readonly rawBytes: Readonly<Record<keyof typeof RAW_BYTES, number>> = RAW_BYTES,
  ) {}

  async mailbox(candidateId: string): Promise<Mailbox | null> {
    return this.toMailbox(await this.pool.query<BoxRow>('SELECT * FROM candidate_mail_boxes WHERE candidate_id = $1', [candidateId]));
  }

  async mailboxByAddress(address: string): Promise<Mailbox | null> {
    return this.toMailbox(
      await this.pool.query<BoxRow>('SELECT * FROM candidate_mail_boxes WHERE address_hash = $1', [this.seal.fingerprint('address', address)]),
    );
  }

  private toMailbox([row]: readonly BoxRow[]): Mailbox | null {
    if (!row) return null;
    const owner = row.candidate_id;
    return {
      candidateId: owner,
      address: this.seal.open(row.address_sealed, `address:${owner}`),
      personalEmail: this.seal.open(row.personal_email_sealed, `email:${owner}`),
      language: row.language as CabinetLanguage,
      locked: row.locked_at !== null,
    };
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
    return this.toClaim(rows[0]);
  }

  /** Все решения по заявкам одного кандидата идут по очереди: два письма сразу не дадут два «найдено». */
  private async lockBox(tx: PgSession, candidateId: string): Promise<void> {
    await tx.query('SELECT candidate_id FROM candidate_mail_boxes WHERE candidate_id = $1 FOR UPDATE', [candidateId]);
  }

  private toClaim(row: ClaimRow): MailClaim {
    return {
      id: row.id,
      candidateId: row.candidate_id,
      deviceHash: row.device_hash,
      host: row.host,
      company: row.company,
      platform: row.platform,
      state: row.state,
      senderDomain: row.sender_domain,
      secret: row.secret_kind && row.secret_sealed ? { kind: row.secret_kind, value: this.seal.open(row.secret_sealed, `claim:${row.id}`) } : null,
      letterId: row.letter_id,
      createdAt: iso(row.created_at),
      expiresAt: iso(row.expires_at),
    };
  }

  async claim(candidateId: string, claimId: string): Promise<MailClaim | null> {
    const [row] = await this.pool.query<ClaimRow>('SELECT * FROM candidate_mail_claims WHERE id = $1 AND candidate_id = $2', [claimId, candidateId]);
    return row ? this.toClaim(row) : null;
  }

  async claims(candidateId: string): Promise<readonly MailClaim[]> {
    const rows = await this.pool.query<ClaimRow>('SELECT * FROM candidate_mail_claims WHERE candidate_id = $1 ORDER BY created_at', [candidateId]);
    return rows.map((row) => this.toClaim(row));
  }

  async openClaims(candidateId: string, now: Date): Promise<readonly MailClaim[]> {
    const rows = await this.pool.query<ClaimRow>(
      `SELECT * FROM candidate_mail_claims WHERE candidate_id = $1 AND state <> 'closed' AND expires_at > $2 ORDER BY created_at`,
      [candidateId, now],
    );
    return rows.map((row) => this.toClaim(row));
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
    const rows = await this.pool.query<{ id: string; host: string; company: string; sender_domain: string | null; created_at: Date }>(
      'SELECT id, host, company, sender_domain, created_at FROM candidate_mail_accounts WHERE candidate_id = $1 ORDER BY created_at DESC',
      [candidateId],
    );
    return rows.map((row) => ({ id: row.id, host: row.host, company: row.company, senderDomain: row.sender_domain, createdAt: iso(row.created_at) }));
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

  async saveLetter(letter: NewLetter, updates: readonly ClaimUpdate[], now: Date): Promise<boolean> {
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
          this.rawBytes[letter.forward === 'full' ? 'full' : letter.verified ? 'verified' : 'unverified'],
        ],
      );
      if (saved.length === 0) return false;
      for (const update of updates) await this.applyToClaim(tx, update, id);
      return true;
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
    return rows.map((row) => ({
      ...(JSON.parse(this.seal.open(row.content_sealed, `letter:${row.id}`)) as LetterContent),
      id: row.id,
      kind: row.kind,
      verified: row.verified,
      accountId: row.account_id,
      receivedAt: iso(row.received_at),
    }));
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

  async finishForward(letterId: string, sent: boolean): Promise<void> {
    await this.pool.query(
      `UPDATE candidate_mail_letters SET forward = $2, raw_sealed = CASE WHEN forward = 'full' AND $2 = 'sent' THEN NULL ELSE raw_sealed END
       WHERE id = $1`,
      [letterId, sent ? 'sent' : 'failed'],
    );
  }

  async retryForward(letterId: string, retryAt: Date): Promise<void> {
    await this.pool.query('UPDATE candidate_mail_letters SET forward_after = $2 WHERE id = $1', [letterId, retryAt]);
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

  async recordPulse(pulse: MailPulse, now: Date): Promise<void> {
    await this.pool.query(
      `INSERT INTO candidate_mail_pulse (id, seen_at, waiting, oldest_at) VALUES (1, $1, $2, $3)
       ON CONFLICT (id) DO UPDATE SET seen_at = EXCLUDED.seen_at, waiting = EXCLUDED.waiting, oldest_at = EXCLUDED.oldest_at`,
      [now, pulse.waiting, pulse.oldestAt],
    );
  }

  async claimAlert(now: Date, limits: Parameters<CandidateMailStore['claimAlert']>[1]): Promise<boolean> {
    const rows = await this.pool.query(
      `UPDATE candidate_mail_pulse SET alerted_at = $1
       WHERE (seen_at < $2 OR oldest_at < $3) AND (alerted_at IS NULL OR alerted_at < $4) RETURNING id`,
      [now, limits.silentSince, limits.waitingSince, limits.alertedBefore],
    );
    return rows.length === 1;
  }

  async purge(candidateId: string): Promise<void> {
    await this.pool.query('DELETE FROM candidate_mail_boxes WHERE candidate_id = $1', [candidateId]);
  }

  close(): Promise<void> {
    return this.pool.end();
  }
}
