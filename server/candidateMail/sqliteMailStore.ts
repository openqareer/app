import { randomUUID } from 'node:crypto';
import { dirname } from 'node:path';
import type { DatabaseSync, SQLInputValue } from 'node:sqlite';
import type { CabinetLanguage } from '../../shared/i18n/language';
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
import { freeBytesAt, RawLetterFiles } from './rawLetterFiles';
import { inTransaction, openMailDatabase } from './sqliteMailSchema';

export interface SqliteMailLimits {
  readonly box: RawLimits;
  /** Исходники всех ящиков вместе: на одном диске с письмами живёт вся остальная база. */
  readonly totalBytes: number;
  /** Доля писем, которые целиком не пересылаются: остальное место всегда ждёт писем с кодами и от работодателей. */
  readonly sharedBytes: number;
  readonly minFreeBytes: number;
  readonly freeBytes: (directory: string) => number;
}
const LIMITS: SqliteMailLimits = { box: RAW_BYTES, totalBytes: 1_000_000_000, sharedBytes: 500_000_000, minFreeBytes: 8_000_000_000, freeBytes: freeBytesAt };

/** `text` — исходник не хранится, хватит текста; `text_no_space` — то же, но потому что место кончилось на сервере. */
type Room = 'raw' | 'text' | 'text_no_space' | 'full';
type Input = SQLInputValue | Date;
interface SealedUpdate extends ClaimUpdate {
  readonly sealed: string | null;
}

/** Письма в своём файле SQLite, исходники — зашифрованными файлами рядом. Шифрование и файлы — вне транзакций. */
export class SqliteMailStore implements CandidateMailStore {
  private opened: DatabaseSync | null = null;
  private closed = false;
  private readonly files: RawLetterFiles;
  private readonly limits: SqliteMailLimits;

  constructor(private readonly path: string, private readonly seal: MailSeal, limits: Partial<SqliteMailLimits> = {}) {
    // Имя папки знает и ночная копия: `mail_raw` в deploy/openqareer-db-backup.
    this.files = new RawLetterFiles(`${path.replace(/\.db$/u, '')}-raw`);
    this.limits = { ...LIMITS, ...limits };
  }

  /** Файл открывается при первом обращении: сбой писем не мешает серверу запуститься. */
  private get database(): DatabaseSync {
    if (this.closed) throw new Error('candidate_mail_store_closed');
    this.opened ??= openMailDatabase(this.path);
    return this.opened;
  }

  private all<T>(sql: string, ...values: Input[]): T[] {
    const inputs = values.map((value) => (value instanceof Date ? value.getTime() : value));
    return this.database.prepare(sql).all(...inputs) as T[];
  }

  private run(sql: string, ...values: Input[]): number {
    const inputs = values.map((value) => (value instanceof Date ? value.getTime() : value));
    return Number(this.database.prepare(sql).run(...inputs).changes);
  }

  private transaction<T>(body: () => T): T {
    return inTransaction(this.database, body);
  }

  /** Запись, после которой часть исходников не нужна: файлы стираются, когда строки уже сохранены. */
  private async change<T>(body: (dropRaw: (where: string, ...values: Input[]) => void) => T): Promise<T> {
    const files: string[] = [];
    const result = this.transaction(() =>
      body((where, ...values) => {
        const rows = this.all<{ raw_file: string }>(`SELECT raw_file FROM candidate_mail_letters WHERE raw_file IS NOT NULL AND ${where}`, ...values);
        files.push(...rows.map((row) => row.raw_file));
        this.run(`UPDATE candidate_mail_letters SET raw_file = NULL, raw_bytes = 0 WHERE raw_file IS NOT NULL AND ${where}`, ...values);
      }),
    );
    await this.discard(files);
    return result;
  }

  /** Запись уже состоялась, и ошибкой её не назвать: файл без строки сотрёт ближайший `expire`. */
  private async discard(files: readonly string[]): Promise<void> {
    await this.files.remove(files).catch(() => undefined);
  }

  async mailbox(candidateId: string): Promise<Mailbox | null> {
    return mailboxOf(this.all<BoxRow>('SELECT * FROM candidate_mail_boxes WHERE candidate_id = ?', candidateId)[0], this.seal);
  }

  async mailboxByAddress(address: string): Promise<Mailbox | null> {
    const hash = this.seal.fingerprint('address', address);
    return mailboxOf(this.all<BoxRow>('SELECT * FROM candidate_mail_boxes WHERE address_hash = ?', hash)[0], this.seal);
  }

  async openMailbox(input: Parameters<CandidateMailStore['openMailbox']>[0], now: Date): Promise<Mailbox> {
    const { candidateId } = input;
    for (let attempt = 0; attempt < ADDRESS_ATTEMPTS; attempt += 1) {
      const existing = await this.mailbox(candidateId);
      if (existing) return existing;
      const address = newMailAddress(input.displayName);
      const hash = this.seal.fingerprint('address', address);
      const addressSealed = this.seal.seal(address, `address:${candidateId}`);
      const emailSealed = this.seal.seal(input.personalEmail, `email:${candidateId}`);
      this.transaction(() => {
        if (this.run('INSERT INTO candidate_mail_issued (address_hash) VALUES (?) ON CONFLICT DO NOTHING', hash) === 0) return;
        this.run(
          `INSERT INTO candidate_mail_boxes (candidate_id, address_hash, address_sealed, personal_email_sealed, language, created_at)
           VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT (candidate_id) DO NOTHING`,
          candidateId, hash, addressSealed, emailSealed, input.language, now,
        );
      });
    }
    const opened = await this.mailbox(candidateId);
    if (!opened) throw new Error('candidate_mail_address_not_issued');
    return opened;
  }

  async refreshMailbox(candidateId: string, personalEmail: string, language: CabinetLanguage): Promise<void> {
    const sealed = this.seal.seal(personalEmail, `email:${candidateId}`);
    this.run('UPDATE candidate_mail_boxes SET personal_email_sealed = ?, language = ? WHERE candidate_id = ? AND locked_at IS NULL', sealed, language, candidateId);
  }

  async createClaim(claim: NewClaim, now: Date, expiresAt: Date): Promise<MailClaim> {
    const [row] = this.transaction(() => {
      this.run(
        `UPDATE candidate_mail_claims SET state = 'closed', secret_sealed = NULL WHERE candidate_id = ? AND host = ? AND state <> 'closed'`,
        claim.candidateId, claim.host,
      );
      return this.all<ClaimRow>(
        `INSERT INTO candidate_mail_claims (id, candidate_id, device_hash, host, company, platform, state, created_at, expires_at)
         VALUES (?, ?, ?, ?, ?, ?, 'waiting', ?, ?) RETURNING *`,
        randomUUID(), claim.candidateId, claim.deviceHash, claim.host, claim.company, claim.platform, now, expiresAt,
      );
    });
    return claimOf(row, this.seal);
  }

  async claim(candidateId: string, claimId: string): Promise<MailClaim | null> {
    const [row] = this.all<ClaimRow>('SELECT * FROM candidate_mail_claims WHERE id = ? AND candidate_id = ?', claimId, candidateId);
    return row ? claimOf(row, this.seal) : null;
  }

  async claims(candidateId: string): Promise<readonly MailClaim[]> {
    const rows = this.all<ClaimRow>('SELECT * FROM candidate_mail_claims WHERE candidate_id = ? ORDER BY created_at', candidateId);
    return rows.map((row) => claimOf(row, this.seal));
  }

  async openClaims(candidateId: string, now: Date): Promise<readonly MailClaim[]> {
    const rows = this.all<ClaimRow>(
      `SELECT * FROM candidate_mail_claims WHERE candidate_id = ? AND state <> 'closed' AND expires_at > ? ORDER BY created_at`,
      candidateId, now,
    );
    return rows.map((row) => claimOf(row, this.seal));
  }

  async acceptReview(candidateId: string, claimId: string, now: Date, forwardAfter: Date): Promise<boolean> {
    return this.transaction(() => {
      const [claim] = this.all<{ letter_id: string | null }>(
        `UPDATE candidate_mail_claims SET state = 'found' WHERE id = ? AND candidate_id = ? AND state = 'review' AND expires_at > ? RETURNING letter_id`,
        claimId, candidateId, now,
      );
      if (!claim) return false;
      this.run(
        `UPDATE candidate_mail_letters SET forward = 'full', forward_after = ?, forward_attempts = 0
         WHERE id = ? AND deleted_at IS NULL AND raw_file IS NOT NULL`,
        forwardAfter, claim.letter_id,
      );
      return true;
    });
  }

  async finishClaim(claim: MailClaim, created: boolean, now: Date): Promise<void> {
    // Домен, которого кандидат не подтвердил, доверенным не становится.
    const senderDomain = claim.state === 'found' ? claim.senderDomain : null;
    await this.change((dropRaw) => {
      this.run(`UPDATE candidate_mail_claims SET state = 'closed', secret_sealed = NULL WHERE id = ?`, claim.id);
      if (!created) return;
      const [account] = this.all<{ id: string }>(
        `INSERT INTO candidate_mail_accounts (id, candidate_id, host, company, sender_domain, created_at) VALUES (?, ?, ?, ?, ?, ?)
         ON CONFLICT (candidate_id, host, company) DO UPDATE SET sender_domain = COALESCE(excluded.sender_domain, candidate_mail_accounts.sender_domain)
         RETURNING id`,
        randomUUID(), claim.candidateId, claim.host, claim.company, senderDomain, now,
      );
      if (!claim.letterId || claim.state !== 'found') return;
      // Письмо с этим кодом приложение уже использовало: пересылать его незачем.
      this.run(
        `UPDATE candidate_mail_letters SET account_id = ?, forward = CASE WHEN forward IN ('full', 'notice') THEN 'none' ELSE forward END WHERE id = ?`,
        account.id, claim.letterId,
      );
      dropRaw('id = ?', claim.letterId);
    });
  }

  async accounts(candidateId: string): Promise<readonly SiteAccount[]> {
    return this.all<AccountRow>(
      'SELECT id, host, company, sender_domain, created_at FROM candidate_mail_accounts WHERE candidate_id = ? ORDER BY created_at DESC',
      candidateId,
    ).map(accountOf);
  }

  async deleteAccount(candidateId: string, accountId: string): Promise<boolean> {
    return this.run('DELETE FROM candidate_mail_accounts WHERE id = ? AND candidate_id = ?', accountId, candidateId) === 1;
  }

  async usage(candidateId: string, since: Date, verified: boolean): Promise<MailUsage> {
    const [row] = this.all<{ letters: number; text_bytes: number }>(
      `SELECT count(*) FILTER (WHERE stored_at > ? AND verified = ?) AS letters, COALESCE(sum(content_bytes), 0) AS text_bytes
       FROM candidate_mail_letters WHERE candidate_id = ?`,
      since, Number(verified), candidateId,
    );
    return { letters: row.letters, textBytes: row.text_bytes };
  }

  /** Сначала файл, потом строка: строка без файла потеряла бы вложения, файл без строки сотрёт `expire`. */
  async saveLetter(letter: NewLetter, updates: readonly ClaimUpdate[], now: Date): Promise<SaveOutcome> {
    const known = this.all('SELECT 1 FROM candidate_mail_letters WHERE candidate_id = ? AND raw_hash = ?', letter.candidateId, letter.rawHash);
    if (known.length > 0) return 'duplicate';
    const expected = this.roomFor(letter, letter.raw.length);
    if (expected === 'full') return 'full';

    const id = randomUUID();
    const content = this.seal.seal(JSON.stringify(letter.content), `letter:${id}`);
    const sealedUpdates = updates.map((update): SealedUpdate => ({
      ...update,
      sealed: update.secret ? this.seal.seal(update.secret.value, `claim:${update.claimId}`) : null,
    }));
    const raw = expected === 'raw' ? this.seal.sealBytes(letter.raw, `raw:${id}`) : null;
    let isFileUsed = false;
    try {
      if (raw) await this.files.write(id, raw);
      return this.transaction((): SaveOutcome => {
        // Пока писался файл, место мог занять второй процесс.
        const room = raw ? this.roomFor(letter, raw.length) : expected;
        if (room === 'full') return 'full';
        const keep = raw && room === 'raw' ? raw.length : null;
        if (!this.insertLetter(id, letter, content, keep, now)) return 'duplicate';
        for (const update of sealedUpdates) this.applyToClaim(update, id);
        isFileUsed = keep !== null;
        return room === 'text_no_space' ? 'stored_text' : 'stored';
      });
    } catch (error) {
      isFileUsed = false;
      throw error;
    } finally {
      if (raw && !isFileUsed) await this.discard([id, `${id}.tmp`]);
    }
  }

  /** Суммы берутся из указателя исходников: сами письма при этом не читаются. */
  private roomFor(letter: NewLetter, bytes: number): Room {
    const source = 'FROM candidate_mail_letters INDEXED BY candidate_mail_letters_raw WHERE raw_file IS NOT NULL';
    const [own] = this.all<{ bytes: number }>(
      `SELECT COALESCE(sum(raw_bytes), 0) AS bytes ${source} AND candidate_id = ? AND verified = ?`,
      letter.candidateId, Number(letter.verified),
    );
    if (own.bytes + bytes > rawLimitOf(this.limits.box, letter)) return 'text';
    const [all] = this.all<{ bytes: number }>(`SELECT COALESCE(sum(raw_bytes), 0) AS bytes ${source}`);
    const limit = letter.forward === 'full' ? this.limits.totalBytes : this.limits.sharedBytes;
    const fits = all.bytes + bytes <= limit && this.limits.freeBytes(dirname(this.path)) >= this.limits.minFreeBytes;
    if (fits) return 'raw';
    return letter.forward === 'full' ? 'full' : 'text_no_space';
  }

  private insertLetter(id: string, letter: NewLetter, content: string, rawBytes: number | null, now: Date): boolean {
    return this.run(
      `INSERT INTO candidate_mail_letters
         (id, candidate_id, raw_hash, kind, verified, account_id, content_sealed, content_bytes, raw_file, raw_bytes, received_at, stored_at, forward, forward_after)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT (candidate_id, raw_hash) DO NOTHING`,
      id, letter.candidateId, letter.rawHash, letter.kind, Number(letter.verified), letter.accountId, content, content.length,
      rawBytes === null ? null : id, rawBytes ?? 0, letter.receivedAt, now, letter.forward, letter.forwardAfter,
    ) === 1;
  }

  /** Второе подходящее письмо не заменяет первое: заявка останавливается, выбирает человек. */
  private applyToClaim(update: SealedUpdate, letterId: string): void {
    const taken = this.run(
      `UPDATE candidate_mail_claims SET state = ?, sender_domain = ?, secret_kind = ?, secret_sealed = ?, letter_id = ? WHERE id = ? AND state = 'waiting'`,
      update.state, update.senderDomain, update.secret?.kind ?? null, update.sealed, letterId, update.claimId,
    );
    if (taken === 1) return;
    this.run(
      `UPDATE candidate_mail_claims SET state = 'conflict', secret_kind = NULL, secret_sealed = NULL WHERE id = ? AND state IN ('review', 'found')`,
      update.claimId,
    );
  }

  async letters(candidateId: string, scope: 'recent' | 'all' = 'recent'): Promise<readonly MailLetter[]> {
    const rows = this.all<LetterRow>(
      `SELECT id, kind, verified, account_id, content_sealed, received_at FROM candidate_mail_letters
       WHERE candidate_id = ? AND deleted_at IS NULL ORDER BY received_at DESC LIMIT ?`,
      candidateId, scope === 'all' ? -1 : LETTERS_SHOWN,
    );
    return rows.map((row) => letterOf(row, this.seal));
  }

  /** Строка без содержимого остаётся: повтор того же письма не вернёт удалённое. */
  async deleteLetter(candidateId: string, letterId: string, now: Date): Promise<boolean> {
    return this.change((dropRaw) => {
      const deleted = this.run(
        `UPDATE candidate_mail_letters SET deleted_at = ?, content_sealed = NULL, content_bytes = 0,
           forward = CASE WHEN forward IN ('full', 'notice') THEN 'none' ELSE forward END
         WHERE id = ? AND candidate_id = ? AND deleted_at IS NULL`,
        now, letterId, candidateId,
      );
      if (deleted === 0) return false;
      dropRaw('id = ?', letterId);
      return true;
    });
  }

  async takeForwards(now: Date, retryAt: Date, limit: number): Promise<readonly DueForward[]> {
    const rows = this.transaction(() =>
      this.all<{ id: string; candidate_id: string; forward: 'full' | 'notice'; forward_attempts: number; raw_file: string | null }>(
        `UPDATE candidate_mail_letters SET forward_after = ?, forward_attempts = forward_attempts + 1
         WHERE id IN (
           SELECT letter.id FROM candidate_mail_letters letter
           JOIN candidate_mail_boxes box ON box.candidate_id = letter.candidate_id AND box.locked_at IS NULL
           WHERE letter.forward IN ('full', 'notice') AND letter.forward_after <= ?
           ORDER BY letter.forward_after LIMIT ?
         ) RETURNING id, candidate_id, forward, forward_attempts, raw_file`,
        retryAt, now, limit,
      ),
    );
    const taken: DueForward[] = [];
    for (const row of rows) {
      const sealed = row.forward === 'full' && row.raw_file ? await this.files.read(row.raw_file) : null;
      // Файл мог исчезнуть вместе с письмом, которое кандидат удалил в эту же секунду.
      if (!sealed && row.raw_file && !this.isDue(row.id)) continue;
      taken.push({
        letterId: row.id,
        candidateId: row.candidate_id,
        mode: row.forward,
        attempts: row.forward_attempts,
        raw: sealed ? this.seal.openBytes(sealed, `raw:${row.id}`) : null,
      });
    }
    return taken;
  }

  private isDue(letterId: string): boolean {
    return this.all(`SELECT 1 FROM candidate_mail_letters WHERE id = ? AND forward IN ('full', 'notice')`, letterId).length > 0;
  }

  async finishForward(due: TakenForward, sent: boolean): Promise<void> {
    const taken = [due.letterId, due.mode, due.attempts] as const;
    await this.change((dropRaw) => {
      if (sent && due.mode === 'full') dropRaw('id = ? AND forward = ? AND forward_attempts = ?', ...taken);
      this.run('UPDATE candidate_mail_letters SET forward = ? WHERE id = ? AND forward = ? AND forward_attempts = ?', sent ? 'sent' : 'failed', ...taken);
    });
  }

  async retryForward(due: TakenForward, retryAt: Date): Promise<void> {
    this.run(
      'UPDATE candidate_mail_letters SET forward_after = ? WHERE id = ? AND forward = ? AND forward_attempts = ?',
      retryAt, due.letterId, due.mode, due.attempts,
    );
  }

  async expire(now: Date): Promise<void> {
    const before = (ms: number) => new Date(now.getTime() - ms);
    await this.change((dropRaw) => {
      this.run(`UPDATE candidate_mail_claims SET state = 'closed', secret_sealed = NULL WHERE expires_at <= ? AND state <> 'closed'`, now);
      this.run('DELETE FROM candidate_mail_claims WHERE expires_at <= ?', before(DAY_MS));
      this.run(`UPDATE candidate_mail_letters SET forward = 'failed' WHERE stored_at <= ? AND forward IN ('full', 'notice')`, before(FORWARD_TRIED_MS));
      dropRaw('(stored_at <= ? OR received_at <= ?)', before(RAW_KEPT_MS), before(LETTER_KEPT_MS));
      this.run('DELETE FROM candidate_mail_letters WHERE received_at <= ?', before(LETTER_KEPT_MS));
    });
    const kept = this.all<{ raw_file: string }>('SELECT raw_file FROM candidate_mail_letters WHERE raw_file IS NOT NULL');
    await this.files.removeOrphans(new Set(kept.map((row) => row.raw_file)), now);
  }

  async lock(candidateId: string, now: Date): Promise<void> {
    this.transaction(() => {
      this.run('UPDATE candidate_mail_boxes SET locked_at = COALESCE(locked_at, ?), unlock_hash = NULL WHERE candidate_id = ?', now, candidateId);
      this.run(`UPDATE candidate_mail_claims SET state = 'closed', secret_sealed = NULL WHERE candidate_id = ?`, candidateId);
    });
  }

  async startUnlock(candidateId: string, codeHash: string, now: Date, expiresAt: Date): Promise<boolean> {
    const dayAgo = new Date(now.getTime() - DAY_MS);
    return this.run(
      `UPDATE candidate_mail_boxes SET unlock_hash = ?, unlock_expires_at = ?, unlock_attempts = 0, unlock_sent_at = ?,
         unlock_day_codes = CASE WHEN unlock_day_from > ? THEN unlock_day_codes + 1 ELSE 1 END,
         unlock_day_from = CASE WHEN unlock_day_from > ? THEN unlock_day_from ELSE ? END
       WHERE candidate_id = ? AND locked_at IS NOT NULL
         AND (unlock_sent_at IS NULL OR unlock_sent_at <= ?)
         AND (unlock_day_from IS NULL OR unlock_day_from <= ? OR unlock_day_codes < ?)`,
      codeHash, expiresAt, now, dayAgo, dayAgo, now, candidateId, new Date(now.getTime() - UNLOCK_PAUSE_MS), dayAgo, UNLOCK_CODES_PER_DAY,
    ) === 1;
  }

  async finishUnlock(candidateId: string, codeHash: string, personalEmail: string, now: Date): Promise<boolean> {
    const sealed = this.seal.seal(personalEmail, `email:${candidateId}`);
    return this.transaction(() => {
      const [attempt] = this.all<{ unlock_hash: string }>(
        `UPDATE candidate_mail_boxes SET unlock_attempts = unlock_attempts + 1
         WHERE candidate_id = ? AND unlock_hash IS NOT NULL AND unlock_expires_at > ? AND unlock_attempts < ? RETURNING unlock_hash`,
        candidateId, now, UNLOCK_ATTEMPTS,
      );
      if (attempt?.unlock_hash !== codeHash) return false;
      this.run('UPDATE candidate_mail_boxes SET locked_at = NULL, unlock_hash = NULL, personal_email_sealed = ? WHERE candidate_id = ?', sealed, candidateId);
      return true;
    });
  }

  async startProbe(probeId: string, now: Date, previousBefore: Date, alertAfter: Date): Promise<boolean> {
    return this.run(
      `INSERT INTO candidate_mail_probe (slot, probe_id, sent_at, alert_after) VALUES (1, ?, ?, ?)
       ON CONFLICT (slot) DO UPDATE SET probe_id = excluded.probe_id, sent_at = excluded.sent_at, alert_after = excluded.alert_after
       WHERE candidate_mail_probe.sent_at <= ?`,
      probeId, now, alertAfter, previousBefore,
    ) === 1;
  }

  async takeMissingProbe(now: Date, retryAt: Date): Promise<string | null> {
    const [row] = this.all<{ probe_id: string }>('UPDATE candidate_mail_probe SET alert_after = ? WHERE alert_after <= ? RETURNING probe_id', retryAt, now);
    return row?.probe_id ?? null;
  }

  async settleProbe(probeId: string): Promise<void> {
    this.run('UPDATE candidate_mail_probe SET alert_after = NULL WHERE probe_id = ?', probeId);
  }

  async purge(candidateId: string): Promise<void> {
    const rawFiles = () =>
      this.all<{ raw_file: string }>('SELECT raw_file FROM candidate_mail_letters WHERE raw_file IS NOT NULL AND candidate_id = ?', candidateId)
        .map((row) => row.raw_file);
    for (;;) {
      const removed = new Set(rawFiles());
      await this.files.remove([...removed]);
      const isDone = this.transaction(() => {
        if (rawFiles().some((file) => !removed.has(file))) return false;
        this.run('DELETE FROM candidate_mail_boxes WHERE candidate_id = ?', candidateId);
        return true;
      });
      if (!isDone) continue;
      // Журнал SQLite ещё хранит стёртые строки, пусть и зашифрованными.
      this.database.exec('PRAGMA wal_checkpoint(TRUNCATE)');
      return;
    }
  }

  async close(): Promise<void> {
    this.closed = true;
    this.opened?.close();
    this.opened = null;
  }
}
