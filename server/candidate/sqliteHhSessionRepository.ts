import { randomUUID } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import {
  HH_LATE_SENT_MS,
  HH_WINDOW_LEFT_OPEN_FAILURES,
  type HhApplyOutcome,
  type HhResumeSnapshot,
} from '../../shared/hhCandidateSession';
import { SealedText } from '../data/sealedText';
import { applySqliteBusyTimeout } from '../data/sqliteBusyTimeout';
import type { HhResumeConfirmation } from '../domain/hhResumeConfirmation';

/**
 * B704: что прочитано в сессии кандидата hh.ru и какие отклики ушли от его имени.
 * Только новые таблицы. Резюме — персональные данные, хранятся запечатанными; в учёте
 * откликов — номера вакансии и резюме, исход и время.
 */
export const HH_SESSION_SCHEMA = `
CREATE TABLE IF NOT EXISTS hh_resume_snapshots (
  candidate_id TEXT PRIMARY KEY REFERENCES candidates(id) ON DELETE CASCADE,
  snapshot_cipher TEXT NOT NULL,
  read_at TEXT NOT NULL
) STRICT;
CREATE TABLE IF NOT EXISTS hh_apply_attempts (
  id TEXT PRIMARY KEY,
  candidate_id TEXT NOT NULL REFERENCES candidates(id) ON DELETE CASCADE,
  vacancy_id TEXT NOT NULL,
  resume_id TEXT NOT NULL,
  outcome TEXT,
  failure_code TEXT,
  started_at TEXT NOT NULL,
  finished_at TEXT
) STRICT;
CREATE INDEX IF NOT EXISTS hh_apply_attempts_candidate
  ON hh_apply_attempts (candidate_id, started_at);
CREATE TABLE IF NOT EXISTS hh_apply_attempt_cards (
  attempt_id TEXT PRIMARY KEY REFERENCES hh_apply_attempts(id) ON DELETE CASCADE,
  card_id TEXT NOT NULL
) STRICT;
CREATE TABLE IF NOT EXISTS hh_resume_confirmations (
  candidate_id TEXT NOT NULL REFERENCES candidates(id) ON DELETE CASCADE,
  resume_id TEXT NOT NULL,
  text_mark TEXT NOT NULL,
  experience_mark TEXT NOT NULL,
  confirmed_at TEXT NOT NULL,
  PRIMARY KEY (candidate_id, resume_id)
) STRICT;
`;

/** Отклик без исхода дольше этого считается брошенным: приложение закрыли посреди отклика. */
export const HH_ATTEMPT_STALE_MS = 5 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

export interface HhAttemptRow {
  readonly id: string;
  readonly vacancyId: string;
  readonly resumeId: string;
  readonly outcome: HhApplyOutcome | null;
  readonly failureCode: string | null;
  readonly startedAt: string;
  readonly finishedAt: string | null;
}

interface AttemptRow {
  id: string;
  vacancy_id: string;
  resume_id: string;
  outcome: string | null;
  failure_code: string | null;
  started_at: string;
  finished_at: string | null;
}

function toAttempt(row: AttemptRow): HhAttemptRow {
  return {
    id: row.id,
    vacancyId: row.vacancy_id,
    resumeId: row.resume_id,
    outcome: (row.outcome as HhApplyOutcome | null) ?? null,
    failureCode: row.failure_code ?? null,
    startedAt: row.started_at,
    finishedAt: row.finished_at ?? null,
  };
}

/** Связанные данные снимка резюме hh.ru; выгрузка открывает снимок тем же ключом (B738 · 8). */
export function hhResumeSnapshotScope(candidateId: string): string {
  return `hh-resumes:${candidateId}`;
}

export class SqliteHhSessionRepository {
  private readonly database: DatabaseSync;
  private readonly sealedText: SealedText;

  constructor(options: { databasePath: string; encryptionKey: Buffer }) {
    this.database = new DatabaseSync(options.databasePath);
    this.sealedText = new SealedText(options.encryptionKey);
    this.database.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
    applySqliteBusyTimeout(this.database);
    this.database.exec(HH_SESSION_SCHEMA);
  }

  close(): void {
    this.database.close();
  }

  private scope(candidateId: string): string {
    return hhResumeSnapshotScope(candidateId);
  }

  getSnapshot(candidateId: string): HhResumeSnapshot | null {
    const row = this.database
      .prepare('SELECT snapshot_cipher FROM hh_resume_snapshots WHERE candidate_id = ?')
      .get(candidateId) as { snapshot_cipher: string } | undefined;
    if (!row) return null;
    try {
      return JSON.parse(this.sealedText.open(row.snapshot_cipher, this.scope(candidateId))) as HhResumeSnapshot;
    } catch {
      // Повреждённый снимок равен отсутствию: кандидат прочитает резюме заново.
      return null;
    }
  }

  saveSnapshot(candidateId: string, snapshot: HhResumeSnapshot): void {
    this.database
      .prepare(
        `INSERT INTO hh_resume_snapshots (candidate_id, snapshot_cipher, read_at) VALUES (?, ?, ?)
         ON CONFLICT(candidate_id) DO UPDATE SET snapshot_cipher = excluded.snapshot_cipher, read_at = excluded.read_at`,
      )
      .run(candidateId, this.sealedText.seal(JSON.stringify(snapshot), this.scope(candidateId)), snapshot.readAt);
  }

  /** B982: резюме, подтверждённые кандидатом для автооткликов; новое чтение hh.ru их не стирает. */
  resumeConfirmations(candidateId: string): readonly HhResumeConfirmation[] {
    return this.database
      .prepare(
        `SELECT resume_id AS resumeId, text_mark AS textMark, experience_mark AS experienceMark, confirmed_at AS confirmedAt
         FROM hh_resume_confirmations WHERE candidate_id = ? ORDER BY confirmed_at, resume_id`,
      )
      .all(candidateId) as unknown as HhResumeConfirmation[];
  }

  confirmResume(candidateId: string, confirmation: HhResumeConfirmation): void {
    const { resumeId, textMark, experienceMark, confirmedAt } = confirmation;
    this.database
      .prepare(
        `INSERT INTO hh_resume_confirmations (candidate_id, resume_id, text_mark, experience_mark, confirmed_at)
         VALUES (?, ?, ?, ?, ?)
         ON CONFLICT(candidate_id, resume_id) DO UPDATE SET text_mark = excluded.text_mark,
           experience_mark = excluded.experience_mark, confirmed_at = excluded.confirmed_at`,
      )
      .run(candidateId, resumeId, textMark, experienceMark, confirmedAt);
  }

  withdrawResume(candidateId: string, resumeId: string): void {
    this.database
      .prepare('DELETE FROM hh_resume_confirmations WHERE candidate_id = ? AND resume_id = ?')
      .run(candidateId, resumeId);
  }

  /** Отклики кандидата за последние сутки, новые первыми. */
  recentAttempts(candidateId: string, now: Date): readonly HhAttemptRow[] {
    const since = new Date(now.getTime() - DAY_MS).toISOString();
    return (
      this.database
        .prepare(
          `SELECT id, vacancy_id, resume_id, outcome, failure_code, started_at, finished_at FROM hh_apply_attempts
           WHERE candidate_id = ? AND started_at >= ? ORDER BY started_at DESC`,
        )
        .all(candidateId, since) as unknown as AttemptRow[]
    ).map(toAttempt);
  }

  /** Отклики кандидата на эту вакансию за всё время. */
  attemptsFor(candidateId: string, vacancyId: string): readonly HhAttemptRow[] {
    return (
      this.database
        .prepare(
          `SELECT id, vacancy_id, resume_id, outcome, failure_code, started_at, finished_at FROM hh_apply_attempts
           WHERE candidate_id = ? AND vacancy_id = ? ORDER BY started_at DESC`,
        )
        .all(candidateId, vacancyId) as unknown as AttemptRow[]
    ).map(toAttempt);
  }

  /** Резюме, которыми с этой карточки уже отправляли отклик, чем бы он ни закончился. */
  attemptedResumeIds(candidateId: string, cardId: string): ReadonlySet<string> {
    const rows = this.database
      .prepare(
        `SELECT DISTINCT a.resume_id FROM hh_apply_attempts a JOIN hh_apply_attempt_cards c ON c.attempt_id = a.id
         WHERE a.candidate_id = ? AND c.card_id = ?`,
      )
      .all(candidateId, cardId) as unknown as { resume_id: string }[];
    return new Set(rows.map((row) => row.resume_id));
  }

  /** Вакансия hh.ru, на которую прямо сейчас уходит отклик с этой карточки. */
  vacancyInProgress(candidateId: string, cardId: string, now: Date): string | null {
    const row = this.database
      .prepare(
        `SELECT a.vacancy_id FROM hh_apply_attempts a JOIN hh_apply_attempt_cards c ON c.attempt_id = a.id
         WHERE a.candidate_id = ? AND a.started_at > ? AND a.outcome IS NULL AND c.card_id = ?
         ORDER BY a.started_at DESC LIMIT 1`,
      )
      .get(candidateId, new Date(now.getTime() - HH_ATTEMPT_STALE_MS).toISOString(), cardId) as
      { vacancy_id: string } | undefined;
    return row?.vacancy_id ?? null;
  }

  startAttempt(
    candidateId: string,
    input: { id?: string; vacancyId: string; resumeId: string; cardId?: string; now: Date },
  ): string {
    const id = input.id ?? randomUUID();
    this.database
      .prepare(
        `INSERT INTO hh_apply_attempts (id, candidate_id, vacancy_id, resume_id, started_at)
         VALUES (?, ?, ?, ?, ?)`,
      )
      .run(id, candidateId, input.vacancyId, input.resumeId, input.now.toISOString());
    if (input.cardId) {
      this.database
        .prepare('INSERT INTO hh_apply_attempt_cards (attempt_id, card_id) VALUES (?, ?)')
        .run(id, input.cardId);
    }
    return id;
  }

  getAttempt(candidateId: string, attemptId: string): HhAttemptRow | null {
    const row = this.database
      .prepare(
        `SELECT id, vacancy_id, resume_id, outcome, failure_code, started_at, finished_at FROM hh_apply_attempts
         WHERE candidate_id = ? AND id = ?`,
      )
      .get(candidateId, attemptId) as unknown as AttemptRow | undefined;
    return row ? toAttempt(row) : null;
  }

  /** B922: до hh.ru не дошло — попытки не было. Записанный исход остаётся. */
  discardAttempt(candidateId: string, attemptId: string): void {
    this.database
      .prepare('DELETE FROM hh_apply_attempts WHERE candidate_id = ? AND id = ? AND outcome IS NULL')
      .run(candidateId, attemptId);
  }

  /** Исход записывается один раз: повторная запись не меняет уже записанный. */
  finishAttempt(
    candidateId: string,
    attemptId: string,
    input: { outcome: HhApplyOutcome; failureCode: string | null; now: Date },
  ): boolean {
    const result = this.database
      .prepare(
        `UPDATE hh_apply_attempts SET outcome = ?, failure_code = ?, finished_at = ?
         WHERE candidate_id = ? AND id = ? AND outcome IS NULL`,
      )
      .run(input.outcome, input.failureCode, input.now.toISOString(), candidateId, attemptId);
    return Number(result.changes) === 1;
  }

  /** B922: неизвестный исход автоотклика узнан: отправлен или нет (`knownCode`). */
  confirmAttempt(
    candidateId: string,
    attemptId: string,
    input: { outcome: HhApplyOutcome; failureCode: string; knownCode?: string; now: Date },
  ): void {
    this.database
      .prepare(
        `UPDATE hh_apply_attempts SET outcome = ?, failure_code = ?, finished_at = ?
         WHERE candidate_id = ? AND id = ? AND outcome = 'failed' AND failure_code = ?`,
      )
      .run(input.outcome, input.knownCode ?? null, input.now.toISOString(), candidateId, attemptId, input.failureCode);
  }

  /**
   * B708: кандидат завершил отклик в том же окне hh.ru после неуспешной попытки. Код сбоя
   * остаётся: на нём держится пауза площадки после проверки.
   */
  markSentLater(candidateId: string, attemptId: string, input: { vacancyId: string; now: Date }): boolean {
    const since = new Date(input.now.getTime() - HH_LATE_SENT_MS).toISOString();
    const codes = HH_WINDOW_LEFT_OPEN_FAILURES.map(() => '?').join(', ');
    const result = this.database
      .prepare(
        `UPDATE hh_apply_attempts SET outcome = 'sent', finished_at = ?
         WHERE candidate_id = ? AND id = ? AND vacancy_id = ? AND outcome = 'failed'
           AND finished_at >= ? AND failure_code IN (${codes})`,
      )
      .run(
        input.now.toISOString(),
        candidateId,
        attemptId,
        input.vacancyId,
        since,
        ...HH_WINDOW_LEFT_OPEN_FAILURES,
      );
    return Number(result.changes) === 1;
  }
}
