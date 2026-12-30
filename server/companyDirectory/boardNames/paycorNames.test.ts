import { DatabaseSync } from 'node:sqlite';
import { describe, expect, it, vi } from 'vitest';
import { COMPANY_DIRECTORY_MIGRATION } from '../../data/companyDirectorySchema';
import { applyCurationLayer } from '../curation/curationSchema';
import { PLACEMENT_TABLES } from '../placement/placementSchema';
import { applyPaycorNames, paycorNamesMode } from './paycorNames';
import entries from './paycorNames.json';

const board = (n: number) => String(n).padStart(32, 'a');
const names = Array.from({ length: 7 }, (_, n) => ({
  board: board(n),
  name: `Employer ${n}`,
  site: 'https://example.com/',
  cards: [],
}));

function seed(): DatabaseSync {
  const db = new DatabaseSync(':memory:');
  db.exec(COMPANY_DIRECTORY_MIGRATION);
  db.exec('ALTER TABLE company_directory ADD COLUMN evidence TEXT');
  db.exec(PLACEMENT_TABLES);
  db.exec(
    'CREATE INDEX IF NOT EXISTS idx_company_directory_board ON company_directory(ats_provider, ats_slug)',
  );
  applyCurationLayer(db);
  const add = db.prepare(
    `INSERT INTO company_directory (company_key, company_name, source_type, ats_provider, ats_slug,
       status, created_at, updated_at)
     VALUES (?, ?, 'ats_direct', 'paycor', ?, 'active', 'x', 'x')`,
  );
  for (let n = 0; n < 7; n += 1) add.run(`c${n}`, board(n), board(n));
  add.run('named', 'Уже названа', board(99));
  return db;
}

const deps = () => ({ rename: vi.fn(), log: vi.fn() });

describe('B984: имена Paycor из файла', () => {
  it.each([
    [undefined, 'off'],
    ['yes', 'off'],
    ['count', 'count'],
    ['on', 'on'],
  ])('ключ %s → %s', (raw, mode) => {
    expect(paycorNamesMode(raw)).toBe(mode);
  });

  it('count: весь файл в журнал, ни одной записи', () => {
    const d = deps();
    expect(applyPaycorNames(seed(), 'count', d, names)).toBe(7);
    expect(d.rename).not.toHaveBeenCalled();
    expect(d.log).toHaveBeenCalledTimes(7);
  });

  it('on: порцией, только компании с номером вместо имени и только из файла', () => {
    const d = deps();
    const extra = [...names, { ...names[0]!, board: board(99), name: 'Чужое' }];
    expect(applyPaycorNames(seed(), 'on', d, extra)).toBe(5);
    expect(d.rename.mock.calls.map(([key]) => key)).not.toContain('named');
    expect(d.rename).toHaveBeenCalledWith('c0', 'Employer 0');
  });

  it('файл: у каждой записи номер доски, имя и два признака; досок без повторов', () => {
    for (const entry of entries) {
      expect(entry.board).toMatch(/^[0-9a-f]{32}$/);
      expect(entry.name.length).toBeGreaterThan(1);
      expect(entry.site).toMatch(/^https?:\/\//);
      expect(entry.cards.length).toBe(2);
    }
    expect(new Set(entries.map((entry) => entry.board)).size).toBe(entries.length);
  });
});
