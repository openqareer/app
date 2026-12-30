/** B921: снимок страны — без повторов Oracle, порциями, только чтение. */
import { DatabaseSync } from 'node:sqlite';
import { describe, expect, it } from 'vitest';
import { countryReportFrom, oracleRepeatKey } from './countryReport';

interface Row {
  readonly id: string;
  readonly place?: string;
  readonly url?: string;
  readonly salary?: string;
  readonly role?: string;
  readonly company?: string;
  readonly remote?: number;
  readonly status?: string;
}

function databaseWith(rows: readonly Row[]): DatabaseSync {
  const database = new DatabaseSync(':memory:');
  database.exec(`CREATE TABLE catalog_entries (
    entry_key TEXT, path TEXT, status TEXT, place_slug TEXT, published_ms INTEGER,
    company TEXT, is_remote INTEGER, salary_label TEXT, source_url TEXT, role_label TEXT);
    CREATE INDEX catalog_entries_place
      ON catalog_entries(status, place_slug, published_ms DESC, entry_key ASC);`);
  const insert = database.prepare('INSERT INTO catalog_entries VALUES (?,?,?,?,?,?,?,?,?,?)');
  rows.forEach((row, index) =>
    insert.run(
      row.id,
      `/vacancies/${row.id}`,
      row.status ?? 'active',
      row.place ?? 'london',
      // Две строки на одну метку времени: порция не должна их терять.
      Math.floor(index / 2),
      row.company ?? 'Acme',
      row.remote ?? 0,
      row.salary ?? null,
      row.url ?? `https://boards.greenhouse.io/acme/jobs/${row.id}`,
      row.role ?? null,
    ),
  );
  return database;
}

const oracle = (site: string, job: number) =>
  `https://node1.fa.ocs.oraclecloud.com/hcmUI/CandidateExperience/en/sites/${site}/job/${job}`;
const GB = {
  code: 'GB',
  language: 'en',
  pay: { sign: '£', currency: 'GBP' },
  roles: true,
} as const;

describe('oracleRepeatKey', () => {
  it('узел и номер вакансии, раздел сайта не важен', () => {
    expect(oracleRepeatKey(oracle('CX_1', 7))).toBe(oracleRepeatKey(oracle('jobsearch', 7)));
    expect(oracleRepeatKey(oracle('CX_1', 8))).not.toBe(oracleRepeatKey(oracle('CX_1', 7)));
    expect(oracleRepeatKey(oracle('CX_1', 7).replace('/job/', '/requisitions/preview/'))).toBe(
      oracleRepeatKey(oracle('jobsearch', 7)),
    );
    expect(oracleRepeatKey('https://boards.greenhouse.io/acme/jobs/7')).toBeUndefined();
  });
});

describe('countryReportFrom', () => {
  it('считает открытые вакансии городов один раз и читает порциями', async () => {
    const database = databaseWith([
      { id: 'a', url: oracle('CX_1', 1), company: 'One', remote: 1 },
      { id: 'b', url: oracle('cx_1', 1), company: 'One' },
      { id: 'c', url: oracle('jobs', 1), company: 'One', place: 'leeds' },
      { id: 'd', url: oracle('CX_1', 2), company: 'Two' },
      { id: 'e', status: 'archived' },
      { id: 'f', place: 'berlin' },
      { id: 'g', company: 'two' },
    ]);
    const report = await countryReportFrom(database, GB, { portion: 2, pauseMs: 0 });
    expect(report.openings).toBe(3);
    expect(report.remote).toBe(1);
    expect(report.companies).toBe(2);
    expect(report.cities).toEqual([{ slug: 'london', count: 3 }]);
  });

  it('берёт вилки только в местной валюте и без повторов', async () => {
    const rows: Row[] = Array.from({ length: 30 }, (_, index) => ({
      id: `s${index}`,
      url: oracle('CX_1', index),
      salary: '40 000 — 50 000 £',
    }));
    const database = databaseWith([
      ...rows,
      { id: 'repeat', url: oracle('other', 0), salary: '40 000 — 50 000 £' },
      { id: 'usd', salary: '140 000 — 150 000 $' },
    ]);
    const report = await countryReportFrom(database, GB, { portion: 7, pauseMs: 0 });
    expect(report.pay).toMatchObject({ sign: '£', sampleSize: 30, median: 45_000 });
  });

  it('роли от пяти вакансий, без «резервов талантов»; у рынка без ролей список пуст', async () => {
    const role = (label: string, amount: number): Row[] =>
      Array.from({ length: amount }, (_, index) => ({ id: `${label}${index}`, role: label }));
    const database = databaseWith([
      ...role('Nurse', 6),
      ...role('Talent Pool', 9),
      ...role('Chef', 4),
    ]);
    const report = await countryReportFrom(database, GB, { pauseMs: 0 });
    expect(report.roles).toEqual([{ label: 'Nurse', count: 6 }]);
    const none = await countryReportFrom(database, { ...GB, roles: false }, { pauseMs: 0 });
    expect(none.roles).toEqual([]);
  });

  it('собирает город из всех его написаний и складывает в один', async () => {
    const database = databaseWith([
      { id: 'a' },
      { id: 'b', place: 'greater-london' },
      { id: 'c', place: 'new-london' },
    ]);
    const report = await countryReportFrom(database, GB, { pauseMs: 0 });
    expect(report.cities).toEqual([{ slug: 'london', count: 2 }]);
  });
});
