/**
 * B916: черновик долгого расчёта — свой файл SQLite рядом с базой. Прод 22.12: выкатки перезапускают
 * обслуживание каждые 22 минуты, а расчёты зарплат идут часами: с сохранённой отметкой перезапуск
 * продолжает, а не начинает заново. Черновик старше срока или с другой схемой начинается заново.
 */
import { rmSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';

export interface ScratchPlan {
  /** Хвост имени файла: `openqareer.db.<name>`. */
  readonly name: string;
  readonly shape: string;
  readonly nowMs: number;
  readonly maxAgeMs: number;
}

export interface Scratch {
  readonly db: DatabaseSync;
  /** Когда черновик начат: расчёт берёт окно данных от этого времени. */
  readonly startedMs: number;
}

const IN_MEMORY = ':memory:';

function scratchPath(database: DatabaseSync, name: string): string {
  const path = database.location();
  return path ? `${path}.${name}` : IN_MEMORY;
}

function remove(path: string): void {
  if (path === IN_MEMORY) return;
  rmSync(path, { force: true });
  // Чужой журнал SQLite применил бы к новому файлу.
  rmSync(`${path}-journal`, { force: true });
}

/** Черновик восстановим и пишется одним расчётом, поэтому без fsync на каждую порцию. */
const NO_FSYNC = 'PRAGMA synchronous = OFF';

function savedStart(db: DatabaseSync, shape: string): number | undefined {
  try {
    db.exec(NO_FSYNC);
    const row = db.prepare('SELECT shape, started_ms FROM scratch_meta').get() as
      { shape: string; started_ms: number } | undefined;
    return row?.shape === shape ? row.started_ms : undefined;
  } catch {
    // Таблицы ещё нет или файл испорчен: черновик создаётся заново.
    return undefined;
  }
}

function create(path: string, plan: ScratchPlan): Scratch {
  const db = new DatabaseSync(path);
  db.exec(NO_FSYNC);
  db.exec('BEGIN');
  db.exec('CREATE TABLE scratch_meta (shape TEXT NOT NULL, started_ms INTEGER NOT NULL)');
  db.exec(plan.shape);
  db.prepare('INSERT INTO scratch_meta VALUES (?, ?)').run(plan.shape, plan.nowMs);
  db.exec('COMMIT');
  return { db, startedMs: plan.nowMs };
}

export function openScratch(database: DatabaseSync, plan: ScratchPlan): Scratch {
  const path = scratchPath(database, plan.name);
  const existing = new DatabaseSync(path);
  const startedMs = savedStart(existing, plan.shape);
  if (startedMs !== undefined && plan.nowMs - startedMs < plan.maxAgeMs) {
    return { db: existing, startedMs };
  }
  existing.close();
  remove(path);
  return create(path, plan);
}

export function dropScratch(database: DatabaseSync, name: string): void {
  remove(scratchPath(database, name));
}
