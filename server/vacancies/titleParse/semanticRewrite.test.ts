import { DatabaseSync } from 'node:sqlite';
import { describe, expect, it } from 'vitest';
import { MIGRATION_35 } from '../../data/titleParseSchema';
import {
  rewriteSemanticInPieces,
  rewriteSemanticPiece,
} from './semanticRewrite';

function indexWith(count: number): DatabaseSync {
  const database = new DatabaseSync(':memory:');
  database.exec(MIGRATION_35);
  const insert = database.prepare(
    `INSERT INTO vacancy_semantic (id, function_code, level_rank, title_key, published_ms, is_remote)
     VALUES (?, 'other', 3, 'cto', ?, 1)`,
  );
  for (let i = 0; i < count; i += 1) insert.run(`v${i}`, 1_000 + i);
  return database;
}

const rows = (database: DatabaseSync) =>
  database
    .prepare('SELECT id, function_code, level_rank, published_ms FROM vacancy_semantic ORDER BY id, function_code')
    .all() as { id: string; function_code: string; level_rank: number; published_ms: number }[];

describe('переписывание строк индекса при смене разбора (B901)', () => {
  const label = { functions: ['eng-mgmt', 'product'], levelRank: 1 };

  it('вакансии остаются в индексе сразу с новым разбором и прежней датой', () => {
    const database = indexWith(3);
    rewriteSemanticInPieces(database, 'cto', label);
    const after = rows(database);
    expect(new Set(after.map((row) => row.id))).toEqual(new Set(['v0', 'v1', 'v2']));
    expect(after.every((row) => row.level_rank === 1)).toBe(true);
    expect(after.filter((row) => row.id === 'v1').map((row) => row.function_code)).toEqual(['eng-mgmt', 'product']);
    expect(after.find((row) => row.id === 'v2')?.published_ms).toBe(1_002);
  });

  it('частое название идёт порциями по числу строк', () => {
    const database = indexWith(11);
    const result = rewriteSemanticInPieces(database, 'cto', label, 4);
    expect(result).toEqual({ rows: 11, biggestPiece: 4 });
    expect(rows(database)).toHaveLength(22);
  });

  it('прерывание посреди переписывания ничего не теряет: непереписанные строки старые, а не удалённые', () => {
    const database = indexWith(10);
    const maxRowid = 10;
    database.exec('BEGIN');
    const first = rewriteSemanticPiece(database, 'cto', label, { afterRowid: 0, maxRowid, cap: 4 });
    database.exec('COMMIT');
    expect(first.done).toBe(false);
    // Процесс остановлен здесь: все десять вакансий на месте, шесть ещё со старым разбором.
    const midway = rows(database);
    expect(new Set(midway.map((row) => row.id)).size).toBe(10);
    expect(midway.filter((row) => row.function_code === 'other')).toHaveLength(6);
    // Следующий запуск доделывает.
    rewriteSemanticInPieces(database, 'cto', label, 4);
    expect(rows(database).filter((row) => row.function_code === 'other')).toHaveLength(0);
    expect(new Set(rows(database).map((row) => row.id)).size).toBe(10);
  });
});
