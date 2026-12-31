import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CLUSTER_SPLIT_TABLES } from '../data/clusterSplitSchema';
import type { DiskCapacitySnapshot } from '../vacancies/diskCapacity';
import { isPackedEvidence, packEvidence, type StorePackMode } from './packedFields';
import { scheduleStorePack, STORE_PACK_DISK_MB } from './storePackSchedule';

let folder: string;
let db: DatabaseSync;
beforeEach(() => {
  folder = mkdtempSync(join(tmpdir(), 'oq-store-pack-schedule-'));
  db = new DatabaseSync(join(folder, 'a.db'));
  db.exec(`PRAGMA journal_mode = WAL; CREATE TABLE freehire_company_source_candidates (
    slug TEXT PRIMARY KEY, evidence TEXT NOT NULL, fetched_at TEXT NOT NULL) STRICT; ${CLUSTER_SPLIT_TABLES}`);
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
  if (db.isOpen) db.close();
  rmSync(folder, { recursive: true, force: true });
});

const card = (index: number): string =>
  JSON.stringify({ name: `Компания ${index}`, about: 'описание '.repeat(200) });
function seed(rows: number, packed = false): void {
  for (let index = 0; index < rows; index += 1)
    db.prepare('INSERT INTO freehire_company_source_candidates VALUES (?, ?, ?)').run(
      `c${index}`,
      packed ? packEvidence(card(index)) : card(index),
      'x',
    );
}
const packedRows = (): number =>
  (
    db.prepare('SELECT evidence FROM freehire_company_source_candidates').all() as {
      evidence: string;
    }[]
  ).filter((row) => isPackedEvidence(row.evidence)).length;

const roomy: DiskCapacitySnapshot = {
  dbSizeMb: 1,
  walSizeMb: 0,
  diskFreeMb: STORE_PACK_DISK_MB + 100,
  diskFreePct: 50,
  diskLow: false,
};
function start(mode: StorePackMode, disk: Partial<DiskCapacitySnapshot> = {}, load?: string) {
  const info = vi.fn();
  const error = vi.fn();
  const capacity = { ...roomy, ...disk };
  const stop = scheduleStorePack(
    db,
    mode,
    { info, error },
    { disk: () => capacity, load: () => load },
  );
  const told = (message: string) =>
    info.mock.calls.filter(([, name]) => name === message).map(([details]) => details);
  return { stop, info, error, told, capacity };
}
const minutes = (count: number) => vi.advanceTimersByTime(count * 60_000);

describe('расписание сжатия (B878)', () => {
  it('без ключа ничего не делает', () => {
    seed(3);
    const { info, error } = start('off');
    minutes(60);
    expect([packedRows(), info.mock.calls, error.mock.calls]).toEqual([0, [], []]);
  });

  it('dry пишет в журнал число и не трогает строки', () => {
    seed(120);
    const { told } = start('dry');
    minutes(10);
    expect(packedRows()).toBe(0);
    expect(told('store-pack-done')).toMatchObject([
      {
        mode: 'dry',
        tallies: { freehire_company_source_candidates: { rows: 120, converted: 120 } },
      },
    ]);
  });

  it('on доходит до конца порциями, потом back возвращает', () => {
    seed(120);
    const first = start('on');
    minutes(4);
    expect(packedRows()).toBe(50);
    minutes(5);
    expect(packedRows()).toBe(120);
    expect(first.told('store-pack-done')).toHaveLength(1);
    first.stop();
    const second = start('back');
    minutes(10);
    expect(packedRows()).toBe(0);
    expect(second.told('store-pack-measured')).toHaveLength(1);
    expect(second.told('store-pack-done')).toHaveLength(1);
  });

  it.each([
    ['wal', { walSizeMb: 257 }],
    ['disk', { diskFreeMb: STORE_PACK_DISK_MB - 1 }],
  ])('стоит, пока %s за порогом, и продолжает после', (reason, disk) => {
    seed(3);
    const { told, capacity } = start('on', disk);
    minutes(10);
    expect(packedRows()).toBe(0);
    expect(told('store-pack-waiting')).toMatchObject([{ reason }]);
    // Ниже 256 МБ файл WAL после сброса не становится: на этом размере проход обязан идти.
    Object.assign(capacity, roomy, { walSizeMb: 256 });
    minutes(2);
    expect(packedRows()).toBe(3);
  });

  it('уступает сайту', () => {
    seed(3);
    const { told } = start('on', {}, 'site');
    minutes(10);
    expect(packedRows()).toBe(0);
    expect(told('store-pack-waiting')).toMatchObject([{ reason: 'site' }]);
  });

  it('back не начинает запись, если развёрнутое не помещается сверх 12 ГБ', () => {
    seed(1_500, true);
    const { told, capacity } = start('back', { diskFreeMb: STORE_PACK_DISK_MB + 1 });
    minutes(10);
    expect(packedRows()).toBe(1_500);
    const [{ reason, needMb }] = told('store-pack-waiting');
    expect(reason).toBe('disk');
    expect(needMb).toBeGreaterThan(3);
    capacity.diskFreeMb = STORE_PACK_DISK_MB + needMb;
    minutes(10);
    expect(packedRows()).toBe(0);
  });

  it('занятая база — короткая пауза, не ошибка', () => {
    seed(3);
    const other = new DatabaseSync(join(folder, 'a.db'));
    const { told, error } = start('on');
    other.exec('BEGIN IMMEDIATE');
    minutes(4);
    expect(told('store-pack-busy').length).toBeGreaterThan(0);
    other.exec('COMMIT');
    other.close();
    minutes(1);
    expect(packedRows()).toBe(3);
    expect(error).not.toHaveBeenCalled();
  });

  it('после остановки порция не начинается', () => {
    seed(3);
    start('on').stop();
    minutes(60);
    expect(packedRows()).toBe(0);
  });
});
