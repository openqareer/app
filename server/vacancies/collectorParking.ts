/** B934: результаты, которые приём не смог применить (`result_failed`). */
import type { DatabaseSync } from 'node:sqlite';
import type { CollectorLog } from './collectorBuffer';
import type { ParkedResult } from './collectorResult';

const MAX_ATTEMPTS = 3;

export interface ParkedStore {
  /** Неудача приёма; после третьей результат уходит в `result_failed`. */
  fail(seq: number, reason: string): 'retry' | 'parked';
  parked(): ParkedResult[];
  /** Повтор после исправления. Перекрытое более новым полным списком отбрасывается. */
  requeue(isSuperseded: (sourceId: string, readAtMs: number) => boolean): {
    readonly requeued: number;
    readonly dropped: number;
  };
}

const COLUMNS = 'source_id, read_ms, kind, error, payload, bytes';

export function collectorParking(database: DatabaseSync, log: CollectorLog, limitBytes: number) {
  const attempt = database.prepare(
    'UPDATE result SET attempts = attempts + 1 WHERE seq = ? RETURNING attempts, source_id AS sourceId',
  );
  const move = database.prepare(
    `INSERT INTO result_failed (seq, ${COLUMNS}, reason)
     SELECT seq, ${COLUMNS}, ? FROM result WHERE seq = ? RETURNING source_id AS sourceId`,
  );
  const remove = database.prepare('DELETE FROM result WHERE seq = ?');
  const list = database.prepare(
    `SELECT seq, source_id AS sourceId, read_ms AS readAtMs, kind, reason
       FROM result_failed ORDER BY seq`,
  );
  const parked = (): ParkedResult[] => list.all() as unknown as ParkedResult[];
  const trim = trimmer(database, log, limitBytes);

  const park = (seq: number, reason: string): void => {
    const moved = move.get(reason, seq) as { sourceId: string } | undefined;
    remove.run(seq);
    log.warn({ sourceId: moved?.sourceId, seq, reason }, 'collector-result-parked');
    trim();
  };

  const store: ParkedStore = {
    fail(seq, reason) {
      const row = attempt.get(seq) as { attempts: number } | undefined;
      if (row && row.attempts < MAX_ATTEMPTS) return 'retry';
      park(seq, reason);
      return 'parked';
    },
    parked,
    requeue: requeuer(database, log, parked),
  };
  return { park, store };
}

/** Предел `result_failed`: свежая запись остаётся, даже если одна она больше предела. */
function trimmer(database: DatabaseSync, log: CollectorLog, limitBytes: number): () => void {
  const size = database.prepare(
    'SELECT coalesce(sum(bytes), 0) AS bytes, count(*) AS n FROM result_failed',
  );
  const evict = database.prepare(
    `DELETE FROM result_failed WHERE seq = (SELECT min(seq) FROM result_failed)
     RETURNING source_id AS sourceId, reason`,
  );
  return () => {
    for (;;) {
      const { bytes, n } = size.get() as { bytes: number; n: number };
      if (bytes <= limitBytes || n <= 1) return;
      log.warn({ ...(evict.get() as object) }, 'collector-parked-evicted');
    }
  };
}

function requeuer(
  database: DatabaseSync,
  log: CollectorLog,
  parked: () => ParkedResult[],
): ParkedStore['requeue'] {
  const back = database.prepare(
    `INSERT INTO result (${COLUMNS}) SELECT ${COLUMNS} FROM result_failed WHERE seq = ?`,
  );
  const forget = database.prepare('DELETE FROM result_failed WHERE seq = ?');
  return (isSuperseded) => {
    let requeued = 0;
    let dropped = 0;
    for (const item of parked()) {
      if (isSuperseded(item.sourceId, item.readAtMs)) dropped += 1;
      else {
        // Новый номер: старый уже ниже отметки `applied`, и приём счёл бы его применённым.
        back.run(item.seq);
        requeued += 1;
      }
      forget.run(item.seq);
    }
    log.info({ requeued, dropped }, 'collector-requeued');
    return { requeued, dropped };
  };
}
