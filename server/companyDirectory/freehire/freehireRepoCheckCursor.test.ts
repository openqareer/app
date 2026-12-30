import { DatabaseSync } from 'node:sqlite';
import { describe, expect, it, vi } from 'vitest';
import { takeStepTimes, watchSteps } from '../../maintenance/stallSteps';
import { PLACEMENT_TABLES } from '../placement/placementSchema';
import { checkRepoBoards } from './freehireRepoCheck';
import { readOffset, scheduleFreehireRepo } from './freehireRepoSchedule';

function database(ids: readonly string[]): DatabaseSync {
  const db = new DatabaseSync(':memory:');
  db.exec('CREATE TABLE company_directory (company_key TEXT PRIMARY KEY, ats_provider TEXT, ats_slug TEXT, source_type TEXT, updated_at TEXT, evidence TEXT, status TEXT)');
  db.exec(PLACEMENT_TABLES);
  const insert = db.prepare(
    `INSERT INTO company_placement (placement_id, company_key, type, provider, slug, url, priority, discovered_by, updated_at)
     VALUES (?, ?, 'ats', 'greenhouse', ?, NULL, 1, 'freehire', 0)`,
  );
  for (const id of ids) insert.run(`ats:${id}`, `c-${id}`, id);
  return db;
}

describe('проверка досок freehire идёт с наибольшего проверенного ключа (B901)', () => {
  it('берёт следующие по порядку, а новое размещение с меньшим ключом ждёт суточного прохода', async () => {
    const db = database(['b', 'c', 'd']);
    const counted: string[] = [];
    const count = async (_provider: string, slug: string) => {
      counted.push(slug);
      return 0;
    };
    const day = 86_400_000;

    await checkRepoBoards(db, count, 2, 100, () => 1_000);
    expect(counted).toEqual(['b', 'c']);

    db.prepare(
      `INSERT INTO company_placement (placement_id, company_key, type, provider, slug, url, priority, discovered_by, updated_at)
       VALUES ('ats:a', 'c-a', 'ats', 'greenhouse', 'a', NULL, 1, 'freehire', 0)`,
    ).run();
    await checkRepoBoards(db, count, 2, 100, () => 2_000);
    expect(counted).toEqual(['b', 'c', 'd']);

    await checkRepoBoards(db, count, 2, 100, () => 3_000);
    // Ключ ниже проверенных не берётся до суточного прохода с начала.
    expect(counted).toEqual(['b', 'c', 'd']);

    await checkRepoBoards(db, count, 2, 100, () => 3_000 + day);
    expect(counted).toEqual(['b', 'c', 'd', 'a']);
  });
});

describe('суточный проход с курсором (B901)', () => {
  it('50 новых размещений с ключами меньше максимума проверяются все за один проход', async () => {
    const old = Array.from({ length: 30 }, (_, i) => `m${String(i).padStart(3, '0')}`);
    const db = database(old);
    const counted: string[] = [];
    const count = async (_provider: string, slug: string) => {
      counted.push(slug);
      return 0;
    };
    const day = 86_400_000;
    // Всё старое проверено, метка прохода поставлена (первый проход после выкатки — через сутки).
    for (let i = 0; i < 3; i += 1) await checkRepoBoards(db, count, 20, 1_000, () => 1_000);
    expect(counted).toHaveLength(30);

    const insert = db.prepare(
      `INSERT INTO company_placement (placement_id, company_key, type, provider, slug, url, priority, discovered_by, updated_at)
       VALUES (?, ?, 'ats', 'greenhouse', ?, NULL, 1, 'freehire', 0)`,
    );
    const fresh = Array.from({ length: 50 }, (_, i) => `a${String(i).padStart(3, '0')}`);
    for (const id of fresh) insert.run(`ats:${id}`, `c-${id}`, id);
    counted.length = 0;

    // До суток новые с меньшим ключом ждут.
    await checkRepoBoards(db, count, 20, 1_000, () => 2_000);
    expect(counted).toEqual([]);

    // Проход идёт порциями по 20 и охватывает все 50, потом закрывается.
    for (let i = 0; i < 6; i += 1) await checkRepoBoards(db, count, 20, 1_000, () => 1_000 + day + i);
    expect([...counted].sort()).toEqual(fresh);
    counted.length = 0;
    await checkRepoBoards(db, count, 20, 1_000, () => 1_000 + day + 100);
    expect(counted).toEqual([]);
  });
});

describe('хвост таблицы после досок не перебирается (B878)', () => {
  it('поиск досок ограничен ключами `ats:` с обеих сторон', async () => {
    const db = database(['a']);
    const prepare = vi.spyOn(db, 'prepare');
    await checkRepoBoards(db, async () => 0, 2, 100, () => 1_000);
    const sql = prepare.mock.calls.map(([text]) => text).find((text) => text.includes('p.slug FROM'));
    prepare.mockRestore();

    const plan = db.prepare(`EXPLAIN QUERY PLAN ${sql}`).all('', 2) as { detail: string }[];
    expect(plan[0]?.detail).toContain('(placement_id>? AND placement_id<?)');
  });

  it('проверка досок идёт под своим именем в разборе стоянок', async () => {
    vi.useFakeTimers();
    const db = database([]);
    // Файл каталога уже разобран: запуск сразу идёт к проверке досок.
    readOffset(db);
    db.exec("INSERT INTO freehire_repo_state VALUES (1, 1000000000, '{}', '')");
    const log = { info: vi.fn(), error: vi.fn() };
    const unwatch = watchSteps();
    const stop = scheduleFreehireRepo(db, log, {});
    let clock = 0;
    const now = vi.spyOn(performance, 'now').mockImplementation(() => (clock += 5));
    await vi.advanceTimersByTimeAsync(11 * 60_000);
    const names = takeStepTimes().map((step) => step.name);
    now.mockRestore();
    unwatch();
    stop();
    vi.useRealTimers();
    expect(log.error).not.toHaveBeenCalled();
    expect(names).toContain('runFreehireRepo');
  });
});
