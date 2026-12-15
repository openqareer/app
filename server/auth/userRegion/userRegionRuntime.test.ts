import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { afterEach, describe, expect, it } from 'vitest';
import { evaluateUserRegionFor } from './userRegionRuntime';

const dirs: string[] = [];
afterEach(() => {
  for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});

function database(): string {
  const dir = mkdtempSync(join(tmpdir(), 'oq-region-'));
  dirs.push(dir);
  const path = join(dir, 'app.db');
  const db = new DatabaseSync(path);
  db.exec('CREATE TABLE candidates (id TEXT PRIMARY KEY); INSERT INTO candidates VALUES (\'c1\');');
  db.close();
  return path;
}

const request = (ip: string, language: string) =>
  ({ headers: { 'accept-language': language }, ip, log: { warn: () => undefined } }) as never;

const store = (location: string | null) =>
  ({ getSnapshot: () => ({ resume: { draft: { candidate: { contact: { location } } } } }) }) as never;

function read(path: string) {
  const db = new DatabaseSync(path);
  const row = db.prepare('SELECT region, rule_version, fired FROM user_region_assessments').get() as
    | { region: string; rule_version: string; fired: string }
    | undefined;
  db.close();
  return row;
}

describe('evaluateUserRegionFor', () => {
  it('пишет регион и ключи признаков, а не значения', async () => {
    const path = database();
    await evaluateUserRegionFor(
      { config: { databasePath: path }, candidateStore: store('Berlin, Germany'), ipCountryOf: () => 'DE' },
      request('203.0.113.9', 'en-GB,en;q=0.8'),
      { candidateId: 'c1', email: 'a@web.de' },
    );
    const row = read(path);
    expect(row?.region).toBe('eu');
    expect(row?.fired).toContain('profile:non-ru');
    expect(row?.fired).not.toMatch(/203\.0|web\.de|Berlin/u);
  });

  it('без базы стран по IP расчёт идёт по остальным признакам', async () => {
    const path = database();
    await evaluateUserRegionFor(
      { config: { databasePath: path }, candidateStore: store(null) },
      request('203.0.113.9', 'ru-RU,ru;q=0.9'),
      { candidateId: 'c1', email: 'a@mail.ru' },
    );
    expect(read(path)?.region).toBe('ru');
  });

  it('валюта выбранных вакансий берётся из пула отдельным запросом по id кластеров', async () => {
    const path = database();
    const db = new DatabaseSync(path);
    db.exec(`CREATE TABLE applications (id TEXT, candidate_id TEXT, cluster_id TEXT);
      INSERT INTO applications VALUES ('a1','c1','k1'),('a2','c1','k2'),('a3','c1','k3');`);
    db.close();
    const asked: string[][] = [];
    await evaluateUserRegionFor(
      {
        config: { databasePath: path },
        candidateStore: store(null),
        multiSourceEngine: { salaryCurrenciesOfClusters: (ids) => (asked.push([...ids]), { EUR: 3 }) },
      },
      request('1.1.1.1', 'ru'),
      { candidateId: 'c1' },
    );
    expect(asked[0]?.sort()).toEqual(['k1', 'k2', 'k3']);
    expect(read(path)?.fired).toContain('currency:non-ru');
  });

  it('не бросает при сбое и без кандидата ничего не делает', async () => {
    await expect(
      evaluateUserRegionFor({ config: { databasePath: '/nonexistent/dir/x.db' }, candidateStore: store(null) }, request('1.1.1.1', 'ru'), { candidateId: 'c1' }),
    ).resolves.toBeUndefined();
    await expect(
      evaluateUserRegionFor({ config: { databasePath: '/nonexistent/dir/x.db' }, candidateStore: store(null) }, null, { candidateId: null }),
    ).resolves.toBeUndefined();
  });

  it('второй вход в тот же день не пересчитывает, импорт резюме пересчитывает', async () => {
    const path = database();
    const deps = { config: { databasePath: path }, candidateStore: store(null) };
    await evaluateUserRegionFor(deps, request('1.1.1.1', 'ru'), { candidateId: 'c1' });
    const db = new DatabaseSync(path);
    const first = (db.prepare('SELECT evaluated_at FROM user_region_assessments').get() as { evaluated_at: string }).evaluated_at;
    await new Promise((resolve) => setTimeout(resolve, 5));
    await evaluateUserRegionFor(deps, request('1.1.1.1', 'ru'), { candidateId: 'c1' });
    const second = (db.prepare('SELECT evaluated_at FROM user_region_assessments').get() as { evaluated_at: string }).evaluated_at;
    expect(second).toBe(first);
    await evaluateUserRegionFor(deps, request('1.1.1.1', 'ru'), { candidateId: 'c1', force: true });
    const third = (db.prepare('SELECT evaluated_at FROM user_region_assessments').get() as { evaluated_at: string }).evaluated_at;
    expect(third).not.toBe(first);
    db.close();
  });
});

describe('страна по IP в расчёте региона', () => {
  it('берёт request.ip, в базе остаются только ключи признаков, IP в журнал не попадает', async () => {
    const path = database();
    const logged: string[] = [];
    const seen: string[] = [];
    const req = {
      headers: { 'accept-language': 'de-DE' },
      ip: '198.51.100.77',
      log: { warn: (...args: unknown[]) => logged.push(JSON.stringify(args)) },
    } as never;
    await evaluateUserRegionFor(
      {
        config: { databasePath: path },
        candidateStore: store('Berlin, Germany'),
        ipCountryOf: (ip) => (seen.push(ip), 'DE'),
      },
      req,
      { candidateId: 'c1', email: 'a@web.de' },
    );
    expect(seen).toEqual(['198.51.100.77']);
    const row = read(path);
    expect(row?.fired).toContain('ip:non-ru');
    expect(`${row?.fired}${logged.join('')}`).not.toContain('198.51');
  });
});
