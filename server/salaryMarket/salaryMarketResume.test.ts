import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { runHeavyReadJob } from '../maintenance/heavyReads/heavyReadJobs';
import {
  dropEstimateDraft,
  openEstimateDraft,
} from '../vacancies/marketSalary/marketSalaryEstimateDraft';
import { classifySalaryMarketTitle } from './salaryMarketClassification';
import { prepareSalaryCountries } from './salaryMarketCountries';
import { computeSalaryMarketSnapshots, writeSalaryMarketSnapshots } from './salaryMarketSnapshot';

vi.mock('./salaryMarketClassification', async (importOriginal) => {
  const actual = await importOriginal<typeof import('./salaryMarketClassification')>();
  return { ...actual, classifySalaryMarketTitle: vi.fn(actual.classifySalaryMarketTitle) };
});
vi.mock('./salaryMarketCountries', async (importOriginal) => {
  const actual = await importOriginal<typeof import('./salaryMarketCountries')>();
  return { ...actual, prepareSalaryCountries: vi.fn(actual.prepareSalaryCountries) };
});

// B916: перезапуск посреди расчёта продолжает с отметки, а не с начала.
const NOW = new Date('2026-12-22T00:30:00.000Z');
const HOUR = 60 * 60_000;
const classify = vi.mocked(classifySalaryMarketTitle);
const countries = vi.mocked(prepareSalaryCountries);
const dirs: string[] = [];
let realClassify: typeof classifySalaryMarketTitle;
let realCountries: typeof prepareSalaryCountries;

beforeEach(async () => {
  realClassify = (
    await vi.importActual<typeof import('./salaryMarketClassification')>(
      './salaryMarketClassification',
    )
  ).classifySalaryMarketTitle;
  realCountries = (
    await vi.importActual<typeof import('./salaryMarketCountries')>('./salaryMarketCountries')
  ).prepareSalaryCountries;
  classify.mockReset().mockImplementation(realClassify);
  countries.mockReset().mockImplementation(realCountries);
});

afterEach(() => {
  for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});

/** 1200 вакансий двух ролей: три порции классификации по 500. */
function catalog(): { db: DatabaseSync; draft: string } {
  const dir = mkdtempSync(join(tmpdir(), 'oq-salary-resume-'));
  dirs.push(dir);
  const path = join(dir, 'db.sqlite');
  const db = new DatabaseSync(path);
  db.exec('CREATE TABLE vacancy_clusters (id TEXT PRIMARY KEY, cluster_json TEXT)');
  db.exec(
    `CREATE TABLE catalog_entries (cluster_id TEXT PRIMARY KEY, role_slug TEXT, role_label TEXT,
       skills_json TEXT, published_ms INTEGER, status TEXT, title TEXT, location TEXT,
       is_remote INTEGER NOT NULL DEFAULT 0)`,
  );
  const insert = db.prepare(
    "INSERT INTO catalog_entries VALUES (?, ?, ?, ?, ?, 'active', ?, ?, ?)",
  );
  db.exec('BEGIN');
  for (let i = 0; i < 1_200; i += 1) {
    const title = i % 2 === 0 ? 'Developer' : 'Analyst';
    const skills = i % 3 === 0 ? '["SQL"]' : '["SQL","Git"]';
    const id = `c${String(i).padStart(4, '0')}`;
    insert.run(
      id,
      title.toLowerCase(),
      title,
      skills,
      +NOW - HOUR,
      title,
      'Berlin, DE',
      i % 5 === 0 ? 1 : 0,
    );
  }
  db.exec('COMMIT');
  return { db, draft: `${path}.salary-scratch` };
}

/** Третья порция классификации не доходит до конца, как при остановке процесса. */
function stopAfterClassified(rows: number): void {
  classify.mockImplementation((title, slug) => {
    if (classify.mock.calls.length > rows) throw new Error('stopped');
    return realClassify(title, slug);
  });
}

describe('зарплатные снимки продолжают с отметки', () => {
  it('после остановки на классификации читает только остаток каталога', () => {
    const whole = computeSalaryMarketSnapshots(catalog().db, NOW);
    const { db } = catalog();
    classify.mockClear();
    stopAfterClassified(700);
    expect(() => computeSalaryMarketSnapshots(db, NOW)).toThrow('stopped');
    classify.mockClear().mockImplementation(realClassify);

    const resumed = computeSalaryMarketSnapshots(db, new Date(+NOW + HOUR));

    expect(classify).toHaveBeenCalledTimes(700);
    expect(resumed).toEqual(whole);
  });

  it('проход оценок между запусками черновик снимков не трогает', () => {
    const { db } = catalog();
    classify.mockClear();
    stopAfterClassified(700);
    expect(() => computeSalaryMarketSnapshots(db, NOW)).toThrow('stopped');
    const estimates = openEstimateDraft(db, new Date(+NOW + HOUR));
    estimates.save('vacancy_match_rows', 1_000, [{ key: 'k', unit: 'EUR|year', midpoint: 1 }]);
    estimates.close();
    dropEstimateDraft(db);
    classify.mockClear().mockImplementation(realClassify);

    computeSalaryMarketSnapshots(db, new Date(+NOW + 2 * HOUR));

    expect(classify).toHaveBeenCalledTimes(700);
  });

  it('после остановки на сборке ролей готовую роль не пересчитывает', () => {
    const whole = computeSalaryMarketSnapshots(catalog().db, NOW);
    const { db } = catalog();
    countries.mockImplementationOnce(realCountries).mockImplementationOnce(() => {
      throw new Error('stopped');
    });
    expect(() => computeSalaryMarketSnapshots(db, NOW)).toThrow('stopped');
    classify.mockClear();
    countries.mockClear().mockImplementation(realCountries);

    const resumed = computeSalaryMarketSnapshots(db, new Date(+NOW + HOUR));

    expect(classify).not.toHaveBeenCalled();
    expect(countries).toHaveBeenCalledTimes(1);
    expect(resumed).toEqual(whole);
  });

  it('в рабочем потоке основная база только на чтение, черновик пишется рядом', () => {
    const { db, draft } = catalog();

    const snapshots = runHeavyReadJob(db.location() ?? '', 'salarySnapshots', { nowMs: +NOW });

    expect(snapshots).toHaveLength(2);
    expect(existsSync(draft)).toBe(true);
  });

  it('после записи снимков черновика нет, следующий расчёт читает каталог заново', () => {
    const { db, draft } = catalog();
    const snapshots = computeSalaryMarketSnapshots(db, NOW);
    expect(existsSync(draft)).toBe(true);

    writeSalaryMarketSnapshots(db, snapshots);

    expect(existsSync(draft)).toBe(false);
    classify.mockClear();
    computeSalaryMarketSnapshots(db, new Date(+NOW + HOUR));
    expect(classify).toHaveBeenCalledTimes(1_200);
  });
});
