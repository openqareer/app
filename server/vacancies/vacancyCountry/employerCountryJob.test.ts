import { DatabaseSync } from 'node:sqlite';
import { describe, expect, it } from 'vitest';
import { writeCityTable } from './bundledCities';
import { createCities } from './cityCountry';
import { computeEmployerCountries, writeEmployerCountries } from './employerCountryJob';
import { sqliteCities, sqliteEmployerCountry } from './sqliteCities';

describe('employer countries', () => {
  it('writes the dominant country of an employer', async () => {
    const database = new DatabaseSync(':memory:');
    expect(sqliteEmployerCountry(database)('acme')).toBeUndefined();
    database.exec(
      'CREATE TABLE vacancy_cluster_input (id TEXT PRIMARY KEY, cluster_json TEXT); CREATE TABLE vacancy_match_row (id TEXT PRIMARY KEY, pack TEXT NOT NULL)',
    );
    const insert = database.prepare('INSERT INTO vacancy_cluster_input VALUES (?, ?)');
    ['Berlin', 'München', 'Hamburg, Germany', 'Remote'].forEach((location, index) =>
      insert.run(`${index}`, JSON.stringify({ company: 'Acme  GmbH', location })),
    );
    insert.run('x', JSON.stringify({ company: 'Small', location: 'Berlin' }));
    const countries = await computeEmployerCountries(database, {
      sliceRows: 2,
      every: 1,
      pause: async () => undefined,
    });
    writeEmployerCountries(database, countries);
    expect(sqliteEmployerCountry(database)('acme gmbh')).toBe('DE');
    expect(sqliteEmployerCountry(database)('small')).toBeUndefined();
  });

  it('writes the city table once and the web reads it without the bundled dictionary', () => {
    const database = new DatabaseSync(':memory:');
    const cities = createCities(sqliteCities(database));
    expect(cities.country('Friedrichshafen')).toBeUndefined();
    expect(writeCityTable(database)).toBeGreaterThan(10_000);
    expect(writeCityTable(database)).toBe(0);
    expect(cities.country('Friedrichshafen')).toBe('DE');
    expect(cities.countries('Cambridge')).toContain('US');
  });
});

describe('B901: проход по странам переживает перезапуск', () => {
  function seeded(): DatabaseSync {
    const database = new DatabaseSync(':memory:');
    database.exec(
      'CREATE TABLE vacancy_cluster_input (id TEXT PRIMARY KEY, cluster_json TEXT); CREATE TABLE vacancy_match_row (id TEXT PRIMARY KEY, pack TEXT NOT NULL)',
    );
    const insert = database.prepare('INSERT INTO vacancy_cluster_input VALUES (?, ?)');
    for (let index = 0; index < 40; index += 1) {
      const projection = { company: `Firm ${index % 4}`, location: 'Berlin' };
      insert.run(`${index}`, JSON.stringify(projection));
    }
    return database;
  }
  const options = { sliceRows: 5, every: 1, saveEveryMs: 0 };

  it('сообщает размер сохранённой позиции и время записи', async () => {
    const saved: Array<{ bytes: number; ms: number }> = [];

    await computeEmployerCountries(seeded(), {
      ...options,
      pause: async () => {},
      onSaved: (save) => saved.push(save),
    });

    expect(saved.length).toBeGreaterThan(0);
    expect(saved.at(-1)!.bytes).toBeGreaterThan(20);
    expect(saved.at(-1)!.ms).toBeGreaterThanOrEqual(0);
  });

  it('обрыв и новый запуск дают тот же итог и не читают пройденное', async () => {
    const expected = await computeEmployerCountries(seeded(), {
      ...options,
      pause: async () => {},
    });
    const database = seeded();
    let pauses = 0;
    await expect(
      computeEmployerCountries(database, {
        ...options,
        pause: async () => {
          if ((pauses += 1) > 3) throw new Error('restart');
        },
      }),
    ).rejects.toThrow('restart');

    let resumedPauses = 0;
    const countries = await computeEmployerCountries(database, {
      ...options,
      pause: async () => void (resumedPauses += 1),
    });

    expect(countries).toEqual(expected);
    expect(resumedPauses).toBeLessThan(6);
    // Законченный проход следующий начинает сначала.
    let nextPauses = 0;
    await computeEmployerCountries(database, {
      ...options,
      pause: async () => void (nextPauses += 1),
    });
    expect(nextPauses).toBe(7);
  });
});
