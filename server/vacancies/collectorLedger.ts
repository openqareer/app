/**
 * B934: отметки приёма в ОСНОВНОЙ базе. `collector_applied` — номер последнего
 * применённого результата своей эпохи буфера; `collector_source_read` — когда
 * данные источника читали, чтобы старое из буфера не перезаписало новое.
 * Неудачный опрос данных не приносит и отметку не двигает.
 */
import type { DatabaseSync } from 'node:sqlite';
import type { ResultKind, StoredResult } from './collectorResult';

export type AppliedMark = Pick<StoredResult, 'seq' | 'sourceId' | 'readAtMs' | 'kind'>;

export interface CollectorLedger {
  appliedSeq(epoch: string): number;
  /** Вызывать внутри той же транзакции, что меняет счётчики источника. */
  markApplied(epoch: string, result: AppliedMark): void;
  /** Отметка чтения, записанного мимо буфера. */
  markRead(sourceId: string, readAtMs: number, kind: ResultKind): void;
  /** Данные источника уже читали позже этого результата. */
  isStale(sourceId: string, readAtMs: number): boolean;
}

export function collectorLedger(database: DatabaseSync): CollectorLedger {
  database.exec(`
    CREATE TABLE IF NOT EXISTS collector_applied (
      epoch TEXT PRIMARY KEY, seq INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS collector_source_read (
      source_id TEXT PRIMARY KEY, read_ms INTEGER NOT NULL
    )`);
  const applied = database.prepare('SELECT seq FROM collector_applied WHERE epoch = ?');
  const advance = database.prepare(
    `INSERT INTO collector_applied (epoch, seq) VALUES (?, ?)
     ON CONFLICT(epoch) DO UPDATE SET seq = max(seq, excluded.seq)`,
  );
  const note = database.prepare(
    `INSERT INTO collector_source_read (source_id, read_ms) VALUES (?, ?)
     ON CONFLICT(source_id) DO UPDATE SET read_ms = max(read_ms, excluded.read_ms)`,
  );
  const read = database.prepare(
    'SELECT read_ms AS readMs FROM collector_source_read WHERE source_id = ?',
  );
  const markRead = (sourceId: string, readAtMs: number, kind: ResultKind): void => {
    if (kind !== 'error') note.run(sourceId, readAtMs);
  };

  return {
    appliedSeq: (epoch) => (applied.get(epoch) as { seq: number } | undefined)?.seq ?? 0,
    markApplied(epoch, result) {
      advance.run(epoch, result.seq);
      markRead(result.sourceId, result.readAtMs, result.kind);
    },
    markRead,
    isStale: (sourceId, readAtMs) =>
      ((read.get(sourceId) as { readMs: number } | undefined)?.readMs ?? 0) > readAtMs,
  };
}
