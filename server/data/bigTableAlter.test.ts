import { readFileSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * B878: `ALTER TABLE … ADD COLUMN` на STRICT-таблице запускает проверку всех строк.
 * 17.12 колонка в `vacancy_pool` не уложилась в запуск и минутами держала запись
 * (#1990). Новое поле большой таблицы — отдельная таблица по её ключу.
 */
const BIG_TABLES = [
  'vacancy_pool',
  'vacancy_pool_index',
  'vacancy_clusters',
  'vacancy_cluster_input',
  'vacancy_cluster_keys',
  'vacancy_semantic',
  'vacancy_match_facts',
  'vacancy_match_lead',
  'vacancy_company',
  'catalog_entries',
  'catalog_entries_seen',
  'freehire_company_source_candidates',
];

/** Уже выполнены на проде, при запуске пропускаются. Список не пополняется. */
const APPLIED = [
  'vacancy_clusters.representative',
  'vacancy_pool.expired_at',
  'vacancy_pool_index.first_seen_ms',
];

/** Где имя таблицы подставляется при запуске; все вызовы — на малых таблицах. */
const DYNAMIC = ['data/sqliteCompanyDirectoryRepository.ts', 'data/sqliteLateColumn.ts'];

const SERVER = join(import.meta.dirname, '..');
const sources = readdirSync(SERVER, { recursive: true, encoding: 'utf8' })
  .filter((path) => path.endsWith('.ts') && !/\.test\.|Harness|TestDb/.test(path))
  .map((path) => ({
    path: relative('.', path),
    code: readFileSync(join(SERVER, path), 'utf8'),
  }));

/** `таблица.колонка` каждого ADD COLUMN, названного в тексте буквально. */
const added = sources.flatMap(({ code }) =>
  [...code.matchAll(/ALTER TABLE\s+(\w+)\s+ADD COLUMN\s+(\w+)/g)].map(
    ([, table, column]) => `${table}.${column}`,
  ),
);

describe('большие таблицы не получают колонок при запуске (B878)', () => {
  it('новых ADD COLUMN на них нет', () => {
    const big = added.filter((item) => BIG_TABLES.includes(item.split('.')[0]!));
    expect([...new Set(big)].sort()).toEqual(APPLIED);
  });

  it('имя таблицы подставляют только известные помощники', () => {
    const dynamic = sources.filter(({ code }) => /ALTER TABLE\s+\$\{/.test(code));
    expect(dynamic.map(({ path }) => path).sort()).toEqual(DYNAMIC);
    const lateOnBig = new RegExp(`addLateColumns\\(\\s*[^,]+,\\s*'(?:${BIG_TABLES.join('|')})'`);
    expect(sources.filter(({ code }) => lateOnBig.test(code))).toEqual([]);
  });
});
