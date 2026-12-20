import { DatabaseSync } from 'node:sqlite';
import { describe, expect, it } from 'vitest';
import { createPoolRepack, poolRepackMode } from './poolRepack';
import { poolPayload, registerPoolText, VACANCY_POOL_TEXT_TABLE } from './poolText';

const long = (n: number) =>
  JSON.stringify({ id: `a:${n}`, title: 'Engineer', description: 'текст вакансии '.repeat(100) });

function setup() {
  const database = new DatabaseSync(':memory:');
  database.exec('CREATE TABLE vacancy_pool (id TEXT PRIMARY KEY, payload TEXT)');
  database.exec(VACANCY_POOL_TEXT_TABLE);
  const insert = database.prepare('INSERT INTO vacancy_pool (id, payload) VALUES (?, ?)');
  [long(1), '{"id":"a:2","description":"коротко"}', long(3), 'не json'].forEach((payload, i) =>
    insert.run(`a:${i + 1}`, payload),
  );
  registerPoolText(database);
  const read = () =>
    database.prepare(`SELECT ${poolPayload()} AS payload FROM vacancy_pool ORDER BY rowid`).all();
  const packedRows = () => database.prepare('SELECT count(*) AS n FROM vacancy_pool_text').get();
  return { database, read, packedRows };
}

describe('B878 repack of old pool rows', () => {
  it('is off unless asked for', () => {
    expect([undefined, '1', 'count', 'on'].map(poolRepackMode)).toEqual([
      'off',
      'off',
      'count',
      'on',
    ]);
  });

  it('counts without writing', () => {
    const { database, packedRows } = setup();
    const tally = createPoolRepack(database, 'count').step();
    expect(tally).toMatchObject({ scanned: 4, packed: 2, passFinished: true });
    expect(tally.savedBytes).toBeGreaterThan(3000);
    expect(tally.payloadBytes + tally.packBytes).toBeLessThan(tally.savedBytes + 10_000);
    expect(tally.packBytes).toBeGreaterThan(0);
    expect(packedRows()).toEqual({ n: 0 });
  });

  it('packs long rows, keeps them readable and resumes where it stopped', () => {
    const { database, read, packedRows } = setup();
    const before = read();
    expect(createPoolRepack(database, 'on', 2).step()).toMatchObject({ packed: 1, scanned: 2 });
    // «перезапуск»: новый объект над той же базой
    const resumed = createPoolRepack(database, 'on', 2);
    expect(resumed.step()).toMatchObject({ packed: 2, scanned: 4, passFinished: false });
    expect(resumed.step()).toMatchObject({ scanned: 4, passFinished: true });
    expect(packedRows()).toEqual({ n: 2 });
    expect(read()).toEqual(before);
  });
});
