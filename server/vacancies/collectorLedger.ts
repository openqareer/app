/**
 * B934: отметки приёма в ОСНОВНОЙ базе. `collector_applied` — номер последнего
 * применённого результата своей эпохи буфера; `collector_source_read` — когда
 * источник читали, чтобы старое из буфера не перезаписало новое.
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
  /** Источник уже читали позже этого результата. */
  isStale(sourceId: string, readAtMs: number): boolean;
  /** Позже принят полный список: отложенный результат повторять незачем. */
  isSuperseded(sourceId: string, readAtMs: number): boolean;
}

export function collectorLedger(database: DatabaseSync): CollectorLedger {
  database.exec(`
    CREATE TABLE IF NOT EXISTS collector_applied (
      epoch TEXT PRIMARY KEY, seq INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS collector_source_read (
      source_id TEXT PRIMARY KEY, read_ms INTEGER NOT NULL, full_read_ms INTEGER NOT NULL DEFAULT 0
    )`);
  const applied = database.prepare('SELECT seq FROM collector_applied WHERE epoch = ?');
  const advance = database.prepare(
    `INSERT INTO collector_applied (epoch, seq) VALUES (?, ?)
     ON CONFLICT(epoch) DO UPDATE SET seq = max(seq, excluded.seq)`,
  );
  const note = database.prepare(
    `INSERT INTO collector_source_read (source_id, read_ms, full_read_ms) VALUES (?, ?, ?)
     ON CONFLICT(source_id) DO UPDATE SET
       read_ms = max(read_ms, excluded.read_ms),
       full_read_ms = max(full_read_ms, excluded.full_read_ms)`,
  );
  const read = database.prepare(
    'SELECT read_ms AS readMs, full_read_ms AS fullMs FROM collector_source_read WHERE source_id = ?',
  );
  const marks = (sourceId: string) =>
    read.get(sourceId) as { readMs: number; fullMs: number } | undefined;
  const markRead = (sourceId: string, readAtMs: number, kind: ResultKind): void =>
    void note.run(sourceId, readAtMs, kind === 'full' ? readAtMs : 0);

  return {
    appliedSeq: (epoch) => (applied.get(epoch) as { seq: number } | undefined)?.seq ?? 0,
    markApplied(epoch, result) {
      advance.run(epoch, result.seq);
      markRead(result.sourceId, result.readAtMs, result.kind);
    },
    markRead,
    isStale: (sourceId, readAtMs) => (marks(sourceId)?.readMs ?? 0) > readAtMs,
    isSuperseded: (sourceId, readAtMs) => (marks(sourceId)?.fullMs ?? 0) > readAtMs,
  };
}
