import { DatabaseSync } from 'node:sqlite';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  evidenceForStore,
  evidenceHasBoardsSql,
  isPackedEvidence,
  isPackedJournal,
  journalStateForStore,
  MAX_PACKED_ROW_BYTES,
  packEvidence,
  packJournalState,
  readEvidence,
  readJournalState,
  storePackMode,
  type JournalState,
} from './packedFields';

afterEach(() => vi.unstubAllEnvs());

const card = (boards: number, jobs = 30): string =>
  JSON.stringify({
    slug: 'acme',
    name: 'Акме «О’Нил» 😀',
    jobs: Array.from({ length: jobs }, (_, index) => ({
      url: `https://acme.example/jobs/${index}`,
    })),
    boards: Array.from({ length: boards }, (_, index) => ({
      provider: 'lever',
      slug: `b${index}`,
    })),
  });
const state = (over: Partial<JournalState> = {}): JournalState => ({
  old_cluster_json: JSON.stringify({ id: 'c1', text: 'описание '.repeat(80) }),
  old_representative: JSON.stringify({ text: 'описание '.repeat(40) }),
  old_keys_json: JSON.stringify([{ kind: 'member', key: 'a' }]),
  old_catalog_json: JSON.stringify({ catalog_entries: [{ entry_key: 'k' }] }),
  ...over,
});

describe('сжатая карточка компании (B878)', () => {
  it('возвращается побайтно, обычная читается как есть', () => {
    const packed = packEvidence(card(2));
    expect(packed.length).toBeLessThan(card(2).length / 2);
    expect(isPackedEvidence(packed)).toBe(true);
    expect(readEvidence(packed)).toBe(card(2));
    expect(readEvidence(card(2))).toBe(card(2));
    expect(packEvidence(packed)).toBe(packed);
  });

  it('короткую, нечитаемую и слишком большую не трогает', () => {
    const big = JSON.stringify({ name: 'x'.repeat(MAX_PACKED_ROW_BYTES) });
    for (const text of ['{"name":"A"}', '{', big]) expect(packEvidence(text) === text).toBe(true);
  });

  it('число досок видно запросу в обоих видах', () => {
    const db = new DatabaseSync(':memory:');
    db.exec('CREATE TABLE t (f TEXT)');
    const has = (text: string) => {
      db.prepare('DELETE FROM t').run();
      db.prepare('INSERT INTO t VALUES (?)').run(text);
      return db.prepare(`SELECT 1 FROM t WHERE ${evidenceHasBoardsSql('f')}`).get() !== undefined;
    };
    expect([card(0), card(2), packEvidence(card(0)), packEvidence(card(2))].map(has)).toEqual([
      false,
      true,
      false,
      true,
    ]);
    db.close();
  });
});

describe('сжатая запись журнала (B878)', () => {
  it.each([null, '', 'есть'])('возвращает поля с представителем %j', (old_representative) => {
    const row = { id: 7, ...state({ old_representative }) };
    const packed = { ...row, ...packJournalState(row) };
    expect(isPackedJournal(packed)).toBe(true);
    expect(readJournalState(packed)).toEqual(row);
    expect(readJournalState(row)).toBe(row);
  });

  it('каждое сжатое поле для прежнего выпуска — ошибка разбора, а не чужие данные', () => {
    for (const value of Object.values(packJournalState(state())))
      expect(() => JSON.parse(value as string)).toThrow(SyntaxError);
  });
});

describe('когда сжимаются новые строки', () => {
  it.each(['', 'off', 'dry', 'back', 'ON', '1'])('при %j — никогда', (value) => {
    vi.stubEnv('OPENQAREER_STORE_PACK', value);
    expect(evidenceForStore(card(2))).toBe(card(2));
    expect(isPackedJournal(journalStateForStore(state()))).toBe(false);
  });

  it('при on — сразу', () => {
    vi.stubEnv('OPENQAREER_STORE_PACK', 'on');
    expect(isPackedEvidence(evidenceForStore(card(2)))).toBe(true);
    expect(isPackedJournal(journalStateForStore(state()))).toBe(true);
    expect(storePackMode('on')).toBe('on');
    // Длинную сожмёт проход: здесь она держала бы чужую транзакцию.
    expect(isPackedEvidence(evidenceForStore(card(2, 9_000)))).toBe(false);
  });
});
