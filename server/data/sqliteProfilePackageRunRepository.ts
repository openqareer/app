import { randomUUID } from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';

/**
 * Кто собирает пакет. Во время выката работают два сервера, поэтому владение лежит в базе: сборку,
 * чей сервер остановился, подхватывает другой, а вдвоём один пакет не собирают.
 * Отдельная таблица, а не колонки: прежний выпуск её не знает и не ломается.
 */
const PROFILE_PACKAGE_RUN_MIGRATION = `
CREATE TABLE IF NOT EXISTS profile_package_runs (
  package_id TEXT PRIMARY KEY REFERENCES profile_packages(id) ON DELETE CASCADE,
  candidate_id TEXT NOT NULL REFERENCES candidates(id) ON DELETE CASCADE,
  owner TEXT,
  claimed_until TEXT NOT NULL,
  restarts INTEGER NOT NULL
) STRICT;
CREATE INDEX IF NOT EXISTS profile_packages_preparing
  ON profile_packages (updated_at) WHERE status = 'preparing';
`;

/** Сервер продлевает владение, пока жив; молчит дольше — сборка брошена. */
const CLAIM_MS = 60_000;
/** Пакет без записи о владельце начал прежний выпуск: его слот ещё может работать. */
const UNKNOWN_OWNER_MS = 2 * 60_000;
/** Давно брошенное само не оживает: кандидат ушёл, у него есть «Повторить». */
const RESUME_WITHIN_MS = 60 * 60_000;
const MAX_RESTARTS = 1;
const MAX_CLAIMED_AT_ONCE = 5;

const ago = (ms: number): string => new Date(Date.now() - ms).toISOString();

interface PackageRun {
  readonly candidateId: string;
  readonly packageId: string;
}

interface AbandonedRow {
  readonly id: string;
  readonly candidate_id: string;
  readonly created_at: string;
  /** 1 — запись о владельце есть. */
  readonly known: number;
  readonly restarts: number;
}

export class SqliteProfilePackageRunRepository {
  private readonly owner = randomUUID();
  private handedOver = false;
  /** Что собирается здесь прямо сейчас. Сборка упала — владение больше не продлевается. */
  private readonly active = new Set<string>();

  constructor(
    private readonly database: DatabaseSync,
    private readonly transaction: <T>(operation: () => T) => T,
  ) {
    this.database.exec(PROFILE_PACKAGE_RUN_MIGRATION);
  }

  /** Новая сборка. Останавливающийся сервер её не берёт: запись ждёт другого. */
  begin(candidateId: string, packageId: string): boolean {
    this.database
      .prepare(
        `INSERT INTO profile_package_runs (package_id, candidate_id, owner, claimed_until, restarts)
         VALUES (?, ?, ?, ?, 0)`,
      )
      .run(packageId, candidateId, this.handedOver ? null : this.owner, ago(-CLAIM_MS));
    if (!this.handedOver) this.active.add(packageId);
    return !this.handedOver;
  }

  /** Сборка закончена. `false` — её уже ведёт другой сервер, свой результат надо отбросить. */
  finish(packageId: string): boolean {
    const { changes } = this.database
      .prepare('DELETE FROM profile_package_runs WHERE package_id = ? AND owner = ?')
      .run(packageId, this.owner);
    return Number(changes) > 0;
  }

  /** До какого времени сборка точно кем-то ведётся. */
  claimedUntil(packageId: string): string | undefined {
    const row = this.database
      .prepare(
        'SELECT claimed_until FROM profile_package_runs WHERE package_id = ? AND owner IS NOT NULL',
      )
      .get(packageId) as { claimed_until: string } | undefined;
    return row?.claimed_until;
  }

  /** Продлевает свои сборки. Без них в базу не пишет: общая блокировка записи нужна другим. */
  keepAlive(): void {
    if (this.active.size === 0) return;
    this.database
      .prepare(
        `UPDATE profile_package_runs SET claimed_until = ?
         WHERE owner = ? AND package_id IN (SELECT value FROM json_each(?))`,
      )
      .run(ago(-CLAIM_MS), this.owner, JSON.stringify([...this.active]));
  }

  /** Сборка здесь кончилась, чем бы ни кончилась: незаписанную заберут, когда истечёт срок. */
  leave(packageId: string): void {
    this.active.delete(packageId);
  }

  /** Сервер останавливается: его сборки сразу свободны, результат он больше не запишет. */
  handOver(): void {
    this.handedOver = true;
    this.database
      .prepare('UPDATE profile_package_runs SET owner = NULL WHERE owner = ?')
      .run(this.owner);
  }

  /** Забирает брошенные сборки себе. Повторить можно один раз, дальше пакет считается несобранным. */
  claimAbandoned(): PackageRun[] {
    if (this.handedOver) return [];
    const rows = this.abandoned();
    if (rows.length === 0) return [];
    // Вместе или никак: сбой на втором пакете не оставит первый за нами без сборки.
    const claimed = this.transaction(() =>
      rows.filter((row) => {
        const resumable = row.restarts < MAX_RESTARTS && row.created_at >= ago(RESUME_WITHIN_MS);
        if (!resumable) this.giveUp(row.id);
        return resumable && this.claim(row);
      }),
    );
    claimed.forEach(({ id }) => this.active.add(id));
    return claimed.map((row) => ({ candidateId: row.candidate_id, packageId: row.id }));
  }

  private abandoned(): AbandonedRow[] {
    return this.database
      .prepare(
        `SELECT package.id, package.candidate_id, package.created_at,
                run.package_id IS NOT NULL AS known, COALESCE(run.restarts, 0) AS restarts
         FROM profile_packages AS package
         LEFT JOIN profile_package_runs AS run ON run.package_id = package.id
         WHERE package.status = 'preparing'
           AND CASE WHEN run.package_id IS NULL THEN package.updated_at < ?
                    ELSE run.owner IS NULL OR run.claimed_until < ? END
         ORDER BY package.updated_at LIMIT ${MAX_CLAIMED_AT_ONCE}`,
      )
      .all(ago(UNKNOWN_OWNER_MS), ago(0)) as unknown as AbandonedRow[];
  }

  /** Условие повторяется в самой записи: из двух серверов строку получает один. */
  private claim({ id, known }: AbandonedRow): boolean {
    return this.transaction(() => {
      const { changes } = known
        ? this.database
            .prepare(
              `UPDATE profile_package_runs SET owner = ?, claimed_until = ?, restarts = restarts + 1
               WHERE package_id = ? AND restarts < ${MAX_RESTARTS}
                 AND (owner IS NULL OR claimed_until < ?)`,
            )
            .run(this.owner, ago(-CLAIM_MS), id, ago(0))
        : this.database
            .prepare(
              `INSERT OR IGNORE INTO profile_package_runs
                 (package_id, candidate_id, owner, claimed_until, restarts)
               SELECT id, candidate_id, ?, ?, 1 FROM profile_packages
               WHERE id = ? AND status = 'preparing'`,
            )
            .run(this.owner, ago(-CLAIM_MS), id);
      if (Number(changes) === 0) return false;
      // Отсчёт «готовлю» на экране начинается заново.
      this.database
        .prepare("UPDATE profile_packages SET updated_at = ? WHERE id = ? AND status = 'preparing'")
        .run(ago(0), id);
      return true;
    });
  }

  private giveUp(packageId: string): void {
    this.transaction(() => {
      this.database
        .prepare(
          `DELETE FROM profile_package_runs
           WHERE package_id = ? AND (owner IS NULL OR claimed_until < ?)`,
        )
        .run(packageId, ago(0));
      this.database
        .prepare(
          `UPDATE profile_packages SET status = 'failed', updated_at = ?
           WHERE id = ? AND status = 'preparing'
             AND NOT EXISTS (SELECT 1 FROM profile_package_runs WHERE package_id = ?)`,
        )
        .run(ago(0), packageId, packageId);
    });
  }
}
