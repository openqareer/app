import type { DatabaseSync } from 'node:sqlite';

/**
 * B969: what each company's platform answered, one row per company. The totals are summed from
 * here, so a restart neither loses them nor counts a company twice.
 */
const TABLE = `
CREATE TABLE IF NOT EXISTS board_name_answer (
  company_key TEXT PRIMARY KEY,
  provider TEXT NOT NULL,
  board TEXT NOT NULL,
  kind TEXT NOT NULL,
  name TEXT,
  namesake TEXT,
  rows INTEGER NOT NULL DEFAULT 0,
  bytes INTEGER NOT NULL DEFAULT 0,
  answered_ms INTEGER NOT NULL
) STRICT`;

export interface StoredAnswer {
  readonly companyKey: string;
  readonly provider: string;
  readonly board: string;
  readonly kind: 'name' | 'mixed' | 'none';
  readonly name: string | null;
  readonly namesake: string | null;
  readonly rows: number;
  readonly bytes: number;
}

export interface AnswerTotals {
  readonly named: number;
  readonly mixed: number;
  readonly unnamed: number;
  readonly namesakes: number;
  readonly rows: number;
  readonly bytes: number;
}

export function prepareBoardNameAnswers(db: DatabaseSync): void {
  db.exec(TABLE);
}

export function saveAnswer(db: DatabaseSync, answer: StoredAnswer, nowMs: number): void {
  db.prepare(
    `INSERT OR REPLACE INTO board_name_answer
       (company_key, provider, board, kind, name, namesake, rows, bytes, answered_ms)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    answer.companyKey,
    answer.provider,
    answer.board,
    answer.kind,
    answer.name,
    answer.namesake,
    answer.rows,
    answer.bytes,
    nowMs,
  );
}

/** Not to be asked again: in count mode every answered company, in on mode those with no name. */
export function answeredKeys(db: DatabaseSync, mode: 'count' | 'on'): ReadonlySet<string> {
  const rows = db
    .prepare("SELECT company_key FROM board_name_answer WHERE ?1 = 'count' OR kind <> 'name'")
    .all(mode) as unknown as { company_key: string }[];
  return new Set(rows.map((row) => row.company_key));
}

export function answerTotals(db: DatabaseSync): AnswerTotals {
  const row = db
    .prepare(
      `SELECT count(*) FILTER (WHERE kind = 'name') AS named,
              count(*) FILTER (WHERE kind = 'mixed') AS mixed,
              count(*) FILTER (WHERE kind = 'none') AS unnamed,
              count(namesake) AS namesakes,
              coalesce(sum(rows), 0) AS rows,
              coalesce(sum(bytes), 0) AS bytes
         FROM board_name_answer`,
    )
    .get() as unknown as AnswerTotals;
  return { ...row };
}
