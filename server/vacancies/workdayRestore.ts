import type { DatabaseSync } from 'node:sqlite';
import { createPassCursor } from '../maintenance/passCursor';

const CHUNK = 10;
const PAUSE_MS = 1_000;

export interface WorkdayRestoreDeps {
  /** Возвращает снятую запись в пул и пишет ей адрес с именем доски. */
  restore(id: string, url: string): void;
  readonly entries: ReadonlyArray<readonly [string, string]>;
  log(event: Record<string, unknown>): void;
  later?: (task: () => void) => void;
}

const isCount = (value: unknown): value is number => typeof value === 'number';

/** Разовый проход короткими порциями; после конца курсор не даёт повторить. */
export function scheduleWorkdayRestore(database: DatabaseSync, deps: WorkdayRestoreDeps): void {
  const cursor = createPassCursor(database, {
    name: 'b878-workday-restore',
    version: '2026-12-22',
    accepts: isCount,
  });
  const gone = database.prepare(
    'SELECT 1 FROM vacancy_pool WHERE id = ? AND expired_at IS NOT NULL',
  );
  const later = deps.later ?? ((task) => setTimeout(task, PAUSE_MS).unref());
  let restored = 0;
  const step = () => {
    const done = cursor.load() ?? 0;
    const chunk = deps.entries.slice(done, done + CHUNK);
    if (chunk.length === 0) return;
    try {
      for (const [id, url] of chunk) {
        if (gone.get(id) === undefined) continue;
        deps.restore(id, url);
        restored += 1;
      }
      cursor.save(done + chunk.length);
    } catch (error) {
      // Порция повторится на следующем старте: курсор не сдвинут.
      deps.log({ event: 'workday_restore_failed', error: String(error) });
      return;
    }
    if (done + chunk.length >= deps.entries.length) {
      deps.log({ event: 'workday_restore_done', restored, listed: deps.entries.length });
    } else later(step);
  };
  later(step);
}
