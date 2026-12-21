/**
 * Прод 10.12: `GET /salaries/:role` держал цикл событий 4,4 с и 1,1 с — синхронное чтение строки
 * из базы в 52 ГБ при 8 ГБ памяти (давление ввода-вывода хоста ~28 %), страница каждый раз
 * открывала соединение. Сто срезов весят 1,8 МБ: поток читает их раз в 5 минут, страница
 * берёт готовое из памяти; нет в памяти — прежнее чтение по ключу.
 */
import type { DatabaseSync } from 'node:sqlite';
import type {
  SalaryMarketIndexEntry,
  SalaryMarketSnapshot,
} from '../../shared/salaryMarketSnapshot';
import { readSalaryMarketSnapshot } from './salaryMarketSnapshot';

export type PublicSnapshot = Omit<SalaryMarketSnapshot, 'countrySlices'>;

let snapshots: ReadonlyMap<string, PublicSnapshot> | null = null;
let index: readonly SalaryMarketIndexEntry[] | null = null;

/** Без срезов стран: они нужны анкете отклика, странице только добавили бы вес. */
export function toPublicSnapshot(snapshot: SalaryMarketSnapshot): PublicSnapshot {
  const { countrySlices: _countrySlices, ...shown } = snapshot;
  return shown;
}

/** Поток: все опубликованные срезы одной выборкой (роль → срез без срезов стран). */
export function readPublicSalarySnapshots(database: DatabaseSync): Map<string, PublicSnapshot> {
  const result = new Map<string, PublicSnapshot>();
  const hasTable = database
    .prepare(
      "SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'salary_market_snapshots'",
    )
    .get();
  if (!hasTable) return result;
  const roles = database.prepare('SELECT role FROM salary_market_snapshots').all() as Array<{
    role: string;
  }>;
  for (const { role } of roles) {
    const snapshot = readSalaryMarketSnapshot(database, role);
    if (snapshot) result.set(role, toPublicSnapshot(snapshot));
  }
  return result;
}

export function setPublicSalaryCache(
  nextSnapshots: ReadonlyMap<string, PublicSnapshot>,
  nextIndex: readonly SalaryMarketIndexEntry[],
): void {
  // Пустая выборка не стирает известное: таблицу мог ещё не записать процесс обслуживания.
  if (nextSnapshots.size > 0) snapshots = nextSnapshots;
  if (nextIndex.length > 0)
    index = nextIndex.map((entry) =>
      nextSnapshots.get(entry.role)?.cityMarket?.cities.length
        ? { ...entry, cityPage: true }
        : entry,
    );
}

/** undefined — роли нет в памяти (читать из базы), как раньше. */
export function cachedPublicSalarySnapshot(role: string): PublicSnapshot | undefined {
  return snapshots?.get(role);
}

export function cachedPublicSalaryIndex(): readonly SalaryMarketIndexEntry[] | undefined {
  return index ?? undefined;
}

/** Test seam. */
export function resetPublicSalaryCache(): void {
  snapshots = null;
  index = null;
}
