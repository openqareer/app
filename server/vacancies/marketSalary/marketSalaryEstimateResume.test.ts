import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { afterEach, describe, expect, it } from 'vitest';
import {
  computeMarketSalaryEstimates,
  writeMarketSalaryEstimates,
} from './marketSalaryEstimateJob';

// B916: перезапуск посреди прохода оценок продолжает с отметки.
const dirs: string[] = [];

afterEach(() => {
  for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});

function pool(rows: number): { database: DatabaseSync; draft: string } {
  const dir = mkdtempSync(join(tmpdir(), 'oq-estimates-resume-'));
  dirs.push(dir);
  const path = join(dir, 'db.sqlite');
  const database = new DatabaseSync(path);
  database.exec(`CREATE TABLE vacancy_pool_index (id TEXT PRIMARY KEY, is_active INTEGER NOT NULL, expired INTEGER NOT NULL);
    CREATE TABLE vacancy_semantic (id TEXT NOT NULL, function_code TEXT NOT NULL, level_rank INTEGER, PRIMARY KEY (id, function_code));
    CREATE TABLE vacancy_cluster_input (id TEXT PRIMARY KEY, cluster_json TEXT NOT NULL);
    CREATE TABLE vacancy_match_row (id TEXT PRIMARY KEY, pack TEXT NOT NULL);`);
  for (let i = 1; i <= rows; i += 1) {
    const salary = { from: 100_000 * i, to: 100_000 * i, currency: 'RUR' };
    const json = JSON.stringify({ location: 'Москва', salary });
    database.prepare('INSERT INTO vacancy_cluster_input VALUES (?, ?)').run(`v${i}`, json);
    database.prepare('INSERT INTO vacancy_pool_index VALUES (?, 1, 0)').run(`v${i}`);
    database.prepare("INSERT INTO vacancy_semantic VALUES (?, 'it-eng-mgmt', 4)").run(`v${i}`);
  }
  return { database, draft: `${path}.estimates-scratch` };
}

/** Пауза между порциями по одной строке; на `failAt`-й «процесс останавливается». */
function pauses(failAt = Number.POSITIVE_INFINITY) {
  let count = 0;
  const pause = async () => {
    count += 1;
    if (count >= failAt) throw new Error('stopped');
  };
  return { pause, count: () => count };
}

const run = (database: DatabaseSync, pause: () => Promise<void>) =>
  computeMarketSalaryEstimates(database, { sliceRows: 1, pause });

describe('оценки зарплат продолжают с отметки', () => {
  it('после остановки читает только остаток, а пройденное берёт из черновика', async () => {
    const whole = await run(pool(6).database, pauses().pause);
    const { database } = pool(6);
    await expect(run(database, pauses(3).pause)).rejects.toThrow('stopped');
    database.exec('DELETE FROM vacancy_cluster_input WHERE rowid <= 3');
    const second = pauses();

    const resumed = await run(database, second.pause);

    expect(resumed).toEqual(whole);
    expect(second.count()).toBe(3);
  });

  it('после записи оценок черновика нет', async () => {
    const { database, draft } = pool(3);
    const estimates = await run(database, pauses().pause);
    expect(existsSync(draft)).toBe(true);

    writeMarketSalaryEstimates(database, estimates, new Date('2026-12-22T02:00:00Z'));

    expect(existsSync(draft)).toBe(false);
  });
});
