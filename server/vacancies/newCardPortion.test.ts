import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { takeNewCard } from './newCardPortion';
import { useReadingPositions } from './readingPosition';

const DAY = 86_400_000;
const ENV = 'OPENQAREER_PAYCOM_NEW_CARDS_PER_DAY';
const take = (platform: string, day: number) => takeNewCard(platform, ENV, 5, day * DAY);

describe('B911: суточная порция новых вакансий', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    useReadingPositions(':memory:');
  });

  it('счёт переживает перезапуск и у каждой площадки свой', () => {
    const directory = mkdtempSync(join(tmpdir(), 'portion-'));
    const database = join(directory, 'db.sqlite');
    vi.stubEnv(ENV, '2');
    useReadingPositions(database);
    expect([take('paycom', 900), take('paycom', 900)]).toEqual([true, true]);

    useReadingPositions(database);

    expect(take('paycom', 900)).toBe(false);
    expect(take('jazzhr', 900)).toBe(true);
    expect(take('paycom', 901)).toBe(true);
    useReadingPositions(':memory:');
    rmSync(directory, { recursive: true, force: true });
  });

  it('счёт не записался: новую не берём, она придёт следующим чтением', () => {
    const directory = mkdtempSync(join(tmpdir(), 'portion-'));
    const database = join(directory, 'db.sqlite');
    useReadingPositions(database);
    expect(take('paycom', 920)).toBe(true);
    const writer = new DatabaseSync(database);
    writer.exec('BEGIN IMMEDIATE');

    expect(take('paycom', 920)).toBe(false);

    writer.exec('ROLLBACK');
    writer.close();
    expect(take('paycom', 920)).toBe(true);
    useReadingPositions(':memory:');
    rmSync(directory, { recursive: true, force: true });
  });

  it('непонятное значение ключа оставляет порцию по умолчанию', () => {
    vi.stubEnv(ENV, 'all');
    const taken = Array.from({ length: 6 }, () => take('paycom', 910));
    expect(taken).toEqual([true, true, true, true, true, false]);
  });
});
