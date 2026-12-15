import { DatabaseSync } from 'node:sqlite';
import { describe, expect, it } from 'vitest';
import { labelWithPeriod, runSalaryLabelBackfillBatch } from './salaryLabelBackfill';

const nb = (n: number) => n.toLocaleString('ru-RU');

function database(): DatabaseSync {
  const db = new DatabaseSync(':memory:');
  db.exec(`CREATE TABLE catalog_entries (cluster_id TEXT PRIMARY KEY, salary_label TEXT) STRICT;
    CREATE TABLE catalog_archive_cards (entry_key TEXT PRIMARY KEY, salary_label TEXT) STRICT, WITHOUT ROWID;
    CREATE TABLE vacancy_clusters (id TEXT PRIMARY KEY, cluster_json TEXT NOT NULL) STRICT;`);
  return db;
}

describe('B866: подписи прежних выпусков получают период', () => {
  it('по правилу периода и по зарплате кластера', () => {
    // без кластера (архив) час подписывается; кластер с текстовым источником — нет
    expect(labelWithPeriod('15 $')).toBe('15 $ в час');
    expect(
      labelWithPeriod('15 $', {
        salary: { from: 15, to: 15, currency: 'USD' },
        sources: ['json_api'],
      }),
    ).toBe('15 $ в час');
    expect(
      labelWithPeriod('80 $', { salary: { from: 80, to: 80, currency: 'USD' }, sources: ['rss'] }),
    ).toBe('80 $');
    expect(labelWithPeriod('1 000 ₽')).toBe('1 000 ₽');
    expect(labelWithPeriod(`${nb(157_500)} — ${nb(283_500)} $`)).toBe(
      `${nb(157_500)} — ${nb(283_500)} $ в год`,
    );
    expect(labelWithPeriod(`от ${nb(120_000)} ₽`)).toBe(`от ${nb(120_000)} ₽ в месяц`);
    expect(labelWithPeriod('450 $')).toBe('450 $');
    expect(labelWithPeriod('100 — 150 ₽')).toBe('100 — 150 ₽');
    expect(labelWithPeriod(`${nb(1_500_000)} ₹`)).toBe(`${nb(1_500_000)} ₹`);
    expect(labelWithPeriod('15 $ в час')).toBe('15 $ в час');
    // период, названный источником, главнее порогов: 40 $ в час, а не 40 $ в месяц
    expect(
      labelWithPeriod('40 $', { salary: { from: 40, to: 40, currency: 'USD', period: 'month' } }),
    ).toBe('40 $ в месяц');
  });

  it('пачками: курсор, продолжение после «перезапуска», конец отмечен в таблице состояния', () => {
    const db = database();
    const insert = db.prepare('INSERT INTO catalog_entries VALUES (?, ?)');
    for (let i = 0; i < 25; i += 1)
      insert.run(`cluster-${String(i).padStart(3, '0')}`, `${nb(100_000 + i)} ₽`);
    insert.run('cluster-no-salary', '');
    db.prepare('INSERT INTO catalog_archive_cards VALUES (?, ?)').run(
      'k1',
      `${nb(90_000)} — ${nb(120_000)} $`,
    );
    db.prepare('INSERT INTO vacancy_clusters VALUES (?, ?)').run(
      'cluster-000',
      JSON.stringify({ salary: { from: 100_000, to: 100_000, currency: 'RUR', period: 'year' } }),
    );

    const first = runSalaryLabelBackfillBatch(db, 10);
    expect(first).toEqual({ scanned: 10, updated: 10, completed: false });
    // «перезапуск»: то же соединение с теми же таблицами состояния продолжает, а не начинает сначала
    const second = runSalaryLabelBackfillBatch(db, 10);
    expect(second.scanned).toBe(10);
    let guard = 0;
    while (!runSalaryLabelBackfillBatch(db, 10).completed && guard++ < 10);

    const rows = db
      .prepare('SELECT cluster_id, salary_label FROM catalog_entries ORDER BY 1')
      .all() as Array<{
      cluster_id: string;
      salary_label: string;
    }>;
    expect(rows.find((r) => r.cluster_id === 'cluster-000')?.salary_label).toBe(
      `${nb(100_000)} ₽ в год`,
    );
    expect(rows.find((r) => r.cluster_id === 'cluster-001')?.salary_label).toBe(
      `${nb(100_001)} ₽ в месяц`,
    );
    expect(rows.find((r) => r.cluster_id === 'cluster-no-salary')?.salary_label).toBe('');
    const archive = db.prepare('SELECT salary_label FROM catalog_archive_cards').get() as {
      salary_label: string;
    };
    expect(archive.salary_label).toBe(`${nb(90_000)} — ${nb(120_000)} $ в год`);
    const state = db
      .prepare('SELECT key, completed FROM salary_label_backfill_state ORDER BY key')
      .all();
    expect(state).toEqual([
      { key: 'salary-label-period-v1:archive', completed: 1 },
      { key: 'salary-label-period-v1:entries', completed: 1 },
    ]);
    // повторный запуск после конца ничего не пишет
    expect(runSalaryLabelBackfillBatch(db, 10)).toEqual({
      scanned: 0,
      updated: 0,
      completed: true,
    });
  });

  it('строку, переписанную между чтением и записью, проход не трогает', () => {
    const db = database();
    db.prepare('INSERT INTO catalog_entries VALUES (?, ?)').run('cluster-1', '120 000 ₽');
    const result = runSalaryLabelBackfillBatch(db, 10);
    expect(result.updated).toBe(1);
    db.prepare("UPDATE catalog_entries SET salary_label = '20 $ в час'").run();
    expect(runSalaryLabelBackfillBatch(db, 10).updated).toBe(0);
  });
});
