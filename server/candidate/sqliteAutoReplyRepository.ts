import { DatabaseSync } from 'node:sqlite';
import type { SentAutoReply } from '../../shared/applicationChat';
import { SealedText } from '../data/sealedText';
import { applySqliteBusyTimeout } from '../data/sqliteBusyTimeout';
import type { AutoReplyAnswer, AutoReplyPlan } from '../domain/autoReply';

/**
 * B947: журнал ответов по поручению. Одна строка на вопрос: по ней второй ответ не ставится ни
 * после сбоя, ни после перезапуска. Вопросы и ответы хранятся запечатанными.
 */
export const AUTO_REPLY_SCHEMA = `
CREATE TABLE IF NOT EXISTS application_auto_replies (
  candidate_id TEXT NOT NULL REFERENCES candidates(id) ON DELETE CASCADE,
  application_id TEXT NOT NULL REFERENCES applications(id) ON DELETE CASCADE,
  asked_at TEXT NOT NULL,
  request_id TEXT,
  seen_until TEXT NOT NULL,
  answers_cipher TEXT NOT NULL,
  created_at TEXT NOT NULL,
  sent_at TEXT,
  PRIMARY KEY (candidate_id, application_id, asked_at)
) STRICT;
`;

interface Row {
  candidate_id: string;
  application_id: string;
  asked_at: string;
  seen_until: string;
  answers_cipher: string;
  created_at: string;
  sent_at: string | null;
}

export interface QueuedAutoReply {
  readonly applicationId: string;
  readonly seenUntil: string;
}

export class SqliteAutoReplyRepository {
  private readonly database: DatabaseSync;
  private readonly ownsDatabase: boolean;
  private readonly sealedText: SealedText;

  constructor(
    options: DatabaseSync | { databasePath: string; encryptionKey: Buffer },
    key?: Buffer,
  ) {
    this.ownsDatabase = !(options instanceof DatabaseSync);
    this.database =
      options instanceof DatabaseSync ? options : new DatabaseSync(options.databasePath);
    const encryptionKey = options instanceof DatabaseSync ? key : options.encryptionKey;
    if (!encryptionKey) throw new Error('auto_reply_encryption_key_missing');
    this.sealedText = new SealedText(encryptionKey);
    if (this.ownsDatabase) {
      this.database.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
    }
    applySqliteBusyTimeout(this.database);
    this.database.exec(AUTO_REPLY_SCHEMA);
  }

  close(): void {
    if (this.ownsDatabase) this.database.close();
  }

  private scope(candidateId: string, applicationId: string, askedAt: string): string {
    return `auto-reply:${candidateId}:${applicationId}:${askedAt}`;
  }

  has(candidateId: string, applicationId: string, askedAt: string): boolean {
    return Boolean(
      this.database
        .prepare(
          `SELECT 1 FROM application_auto_replies
           WHERE candidate_id = ? AND application_id = ? AND asked_at = ?`,
        )
        .get(candidateId, applicationId, askedAt),
    );
  }

  /** Журнал пишется раньше очереди: ответ без пометки «по поручению» появиться не может. */
  add(candidateId: string, applicationId: string, requestId: string, plan: AutoReplyPlan): void {
    const cipher = this.sealedText.seal(
      JSON.stringify(plan.answers),
      this.scope(candidateId, applicationId, plan.askedAt),
    );
    this.database
      .prepare(
        `INSERT OR IGNORE INTO application_auto_replies
           (candidate_id, application_id, asked_at, request_id, seen_until, answers_cipher,
            created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        candidateId,
        applicationId,
        plan.askedAt,
        requestId,
        plan.seenUntil,
        cipher,
        new Date().toISOString(),
      );
  }

  byRequest(candidateId: string, requestId: string): QueuedAutoReply | null {
    const row = this.database
      .prepare(
        `SELECT * FROM application_auto_replies
         WHERE candidate_id = ? AND request_id = ? AND sent_at IS NULL`,
      )
      .get(candidateId, requestId) as unknown as Row | undefined;
    return row ? { applicationId: row.application_id, seenUntil: row.seen_until } : null;
  }

  /**
   * Защита от круга с роботом работодателя: тот же ответ в чат второй раз не уходит, и в сутки
   * не больше `perDay` ответов. Дальше вопрос ждёт человека.
   */
  withinLimits(
    candidateId: string,
    applicationId: string,
    answers: readonly AutoReplyAnswer[],
    perDay: number,
    now: Date,
  ): boolean {
    const rows = this.database
      .prepare(
        'SELECT * FROM application_auto_replies WHERE candidate_id = ? AND application_id = ?',
      )
      .all(candidateId, applicationId) as unknown as Row[];
    const since = new Date(now.getTime() - 24 * 60 * 60 * 1000).toISOString();
    const given = JSON.stringify(answers.map((item) => item.answer));
    return (
      rows.filter((row) => row.created_at > since).length < perDay &&
      rows.every((row) => JSON.stringify(this.answers(row).map((item) => item.answer)) !== given)
    );
  }

  /** Кандидат взял отправку на себя: строка остаётся, чтобы вопрос не получил второй ответ. */
  detach(candidateId: string, requestId: string): void {
    this.database
      .prepare(
        `UPDATE application_auto_replies SET request_id = NULL
         WHERE candidate_id = ? AND request_id = ? AND sent_at IS NULL`,
      )
      .run(candidateId, requestId);
  }

  markSent(candidateId: string, requestId: string, now: Date): boolean {
    const result = this.database
      .prepare(
        `UPDATE application_auto_replies SET sent_at = ?
         WHERE candidate_id = ? AND request_id = ? AND sent_at IS NULL`,
      )
      .run(now.toISOString(), candidateId, requestId);
    return result.changes === 1;
  }

  sent(candidateId: string, applicationId: string): readonly SentAutoReply[] {
    const rows = this.database
      .prepare(
        `SELECT * FROM application_auto_replies
         WHERE candidate_id = ? AND application_id = ? AND sent_at IS NOT NULL ORDER BY sent_at`,
      )
      .all(candidateId, applicationId) as unknown as Row[];
    return rows.flatMap((row) =>
      this.answers(row).map((item) => ({ ...item, sentAt: row.sent_at! })),
    );
  }

  /** Выгрузка данных кандидата: отправленное и ждущее. */
  exportAll(candidateId: string) {
    const rows = this.database
      .prepare('SELECT * FROM application_auto_replies WHERE candidate_id = ? ORDER BY asked_at')
      .all(candidateId) as unknown as Row[];
    return rows.map((row) => ({
      applicationId: row.application_id,
      askedAt: row.asked_at,
      sentAt: row.sent_at,
      answers: this.answers(row),
    }));
  }

  private answers(row: Row): readonly AutoReplyAnswer[] {
    return JSON.parse(
      this.sealedText.open(
        row.answers_cipher,
        this.scope(row.candidate_id, row.application_id, row.asked_at),
      ),
    ) as AutoReplyAnswer[];
  }
}
