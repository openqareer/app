import { DatabaseSync } from 'node:sqlite';
import { SealedText } from '../server/data/sealedText';
import { SqliteResumeRepository } from '../server/data/sqliteResumeRepository';
import { memoryAssociatedData } from '../server/data/store/shared';
import { discrepanciesOf, totalsOf, type FactDiscrepancies } from './profileFactsCensus';

/**
 * B930: сколько записей памяти разошлось с профилем до исправления. Только чтение (база открывается
 * readOnly), на выходе одни числа. Ключ берётся из окружения процесса и нигде не печатается.
 * Запуск на сервере: `node server.mjs --profile-facts-census` с окружением службы.
 */
const key = process.env.OPENQAREER_DATA_ENCRYPTION_KEY;
if (!key) throw new Error('OPENQAREER_DATA_ENCRYPTION_KEY is not set');
const path = process.env.OPENQAREER_DATABASE_PATH ?? '/var/lib/openqareer/openqareer.db';
const database = new DatabaseSync(path, { readOnly: true });
const sealed = new SealedText(Buffer.from(key, 'base64'));
const resumes = new SqliteResumeRepository(database, sealed);
const readErrors = { count: 0 };

/** Строки мест, которые «История» помнит удалёнными. */
function removedLineIds(candidateId: string): Set<string> {
  const rows = database
    .prepare(
      `SELECT id, previous_cipher, applied_cipher FROM profile_change_log
       WHERE candidate_id = ? AND section = 'experience' AND kind = 'value' AND reverted_at IS NULL`,
    )
    .all(candidateId) as { id: string; previous_cipher: string; applied_cipher: string }[];
  const open = (id: string, field: string, cipher: string) =>
    sealed.open(cipher, `candidate:${candidateId}:profile-change:${id}:${field}`);
  return new Set(
    rows.flatMap((row) => {
      if (open(row.id, 'applied', row.applied_cipher) !== '') return [];
      const place = JSON.parse(open(row.id, 'previous', row.previous_cipher)) as {
        bulletMemoryIds?: string[];
      };
      return place.bulletMemoryIds ?? [];
    }),
  );
}

function* discrepancies(dataClass: 'personal' | 'synthetic'): Generator<FactDiscrepancies> {
  const owners = database
    .prepare(
      `SELECT r.candidate_id AS id FROM resume_drafts AS r
       JOIN candidates AS c ON c.id = r.candidate_id WHERE c.data_class = ?`,
    )
    .all(dataClass) as { id: string }[];
  const memory = database.prepare(
    `SELECT id, statement_cipher FROM memory
     WHERE candidate_id = ? AND kind = 'fact' AND status IN ('confirmed', 'corrected')`,
  );
  for (const { id: candidateId } of owners) {
    try {
      const draft = resumes.get(candidateId)?.draft;
      if (!draft) continue;
      const rows = memory.all(candidateId) as { id: string; statement_cipher: string }[];
      const facts = rows.map((row) => ({
        id: row.id,
        statement: sealed.open(row.statement_cipher, memoryAssociatedData(candidateId, row.id)),
      }));
      yield discrepanciesOf(draft, facts, removedLineIds(candidateId));
    } catch {
      readErrors.count += 1;
    }
  }
}

const report = {
  candidates: totalsOf(discrepancies('personal')),
  test: totalsOf(discrepancies('synthetic')),
};
process.stdout.write(`${JSON.stringify({ ...report, readErrors: readErrors.count })}\n`);
database.close();
