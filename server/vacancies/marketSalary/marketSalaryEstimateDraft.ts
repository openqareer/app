/**
 * B916: черновик прохода оценок зарплат: собранные середины вилок и номер следующей строки.
 * Удаляется, когда оценки записаны.
 */
import type { DatabaseSync } from 'node:sqlite';
import { dropScratch, openScratch } from '../../maintenance/scratchDb';

const DRAFT_NAME = 'estimates-scratch';
const DRAFT_MAX_AGE_MS = 48 * 60 * 60_000;
const DRAFT_SQL = `CREATE TABLE samples (key TEXT NOT NULL, unit TEXT NOT NULL, midpoint REAL NOT NULL);
  CREATE TABLE progress (scan TEXT PRIMARY KEY, next_row INTEGER NOT NULL)`;

export interface SalarySample {
  /** Ключ группы: направление, уровень и место. */
  readonly key: string;
  /** «валюта|период». */
  readonly unit: string;
  readonly midpoint: number;
}

export interface EstimateDraft {
  /** В порядке записи: от него зависит, какая валюта побеждает при равенстве. */
  samples(): Iterable<SalarySample>;
  nextRow(scan: string): number;
  save(scan: string, nextRow: number, samples: readonly SalarySample[]): void;
  close(): void;
}

export function openEstimateDraft(database: DatabaseSync, now: Date): EstimateDraft {
  const { db } = openScratch(database, {
    name: DRAFT_NAME,
    shape: DRAFT_SQL,
    nowMs: now.getTime(),
    maxAgeMs: DRAFT_MAX_AGE_MS,
  });
  const insert = db.prepare('INSERT INTO samples VALUES (?, ?, ?)');
  const mark = db.prepare('INSERT OR REPLACE INTO progress VALUES (?, ?)');
  return {
    samples: () =>
      db
        .prepare('SELECT key, unit, midpoint FROM samples ORDER BY rowid')
        .iterate() as unknown as Iterable<SalarySample>,
    nextRow: (scan) => {
      const row = db.prepare('SELECT next_row FROM progress WHERE scan = ?').get(scan) as
        { next_row: number } | undefined;
      return row?.next_row ?? 0;
    },
    save: (scan, nextRow, samples) => {
      db.exec('BEGIN');
      for (const { key, unit, midpoint } of samples) insert.run(key, unit, midpoint);
      mark.run(scan, nextRow);
      db.exec('COMMIT');
    },
    close: () => db.close(),
  };
}

export function dropEstimateDraft(database: DatabaseSync): void {
  dropScratch(database, DRAFT_NAME);
}
