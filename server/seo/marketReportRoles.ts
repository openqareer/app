/**
 * B901: счётчики ролей обхода — своя таблица, дописываемая приращениями. В позиции обхода они
 * занимали 113 МБ из 113 (1,1 млн названий, прод 23.12) и переписывались целиком каждые 30 с.
 */
import type { DatabaseSync } from 'node:sqlite';
import type { ReportPause } from './marketReportPause';

export interface RoleCount {
  readonly slug: string;
  readonly label: string;
  readonly count: number;
}

export type RoleDeltas = ReadonlyMap<string, { label: string; count: number }>;

/** Строк на один запрос при чтении и удалении: между ними цикл событий свободен. */
const PORTION = 5_000;

const nextTurn = () => new Promise<void>((resolve) => setImmediate(resolve));

const byPopularity = (a: RoleCount, b: RoleCount): number =>
  b.count - a.count || a.slug.localeCompare(b.slug);

/** Повторяет шаг, пока он возвращает истину: между шагами такт и пауза отчёта. */
async function inPortions(step: () => boolean, pause?: ReportPause): Promise<void> {
  while (step()) {
    await nextTurn();
    await pause?.();
  }
}

export function openRoleTable(database: DatabaseSync, year: string) {
  database.exec(`CREATE TABLE IF NOT EXISTS market_report_roles (
    year TEXT NOT NULL,
    slug TEXT NOT NULL,
    label TEXT NOT NULL,
    count INTEGER NOT NULL,
    PRIMARY KEY (year, slug)
  ) STRICT, WITHOUT ROWID`);
  const add = database.prepare(
    `INSERT INTO market_report_roles (year, slug, label, count) VALUES (?, ?, ?, ?)
     ON CONFLICT(year, slug) DO UPDATE SET count = count + excluded.count`,
  );
  const boundary = database.prepare(
    `SELECT slug FROM market_report_roles WHERE year = ? AND slug > ?
      ORDER BY slug LIMIT 1 OFFSET ${PORTION - 1}`,
  );
  const range = database.prepare(
    `SELECT slug, label, count FROM market_report_roles
      WHERE year = ? AND slug > ? AND slug <= ? AND count >= ?`,
  );
  const tail = database.prepare(
    `SELECT slug, label, count FROM market_report_roles WHERE year = ? AND slug > ? AND count >= ?`,
  );
  const remove = database.prepare(
    `DELETE FROM market_report_roles WHERE year = ?1 AND slug IN
       (SELECT slug FROM market_report_roles WHERE year = ?1 LIMIT ${PORTION})`,
  );
  return {
    /** Вызывается внутри транзакции, которая пишет и позицию обхода. */
    add(deltas: RoleDeltas): void {
      for (const [slug, role] of deltas) add.run(year, slug, role.label, role.count);
    },
    /** Самые частые роли не реже `min` раз. */
    async top(min: number, limit: number): Promise<RoleCount[]> {
      let best: RoleCount[] = [];
      let after = '';
      for (;;) {
        const last = (boundary.get(year, after) as { slug: string } | undefined)?.slug;
        const found = (last === undefined
          ? tail.all(year, after, min)
          : range.all(year, after, last, min)) as unknown as RoleCount[];
        best = [...best, ...found].sort(byPopularity).slice(0, limit);
        if (last === undefined) return best;
        after = last;
        await nextTurn();
      }
    },
    clear: (pause?: ReportPause) =>
      inPortions(() => Number(remove.run(year).changes) === PORTION, pause),
  };
}
