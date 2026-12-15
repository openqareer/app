import { tableOwner } from './databaseOwners';

export interface BoundaryCrossing {
  readonly users: readonly string[];
  readonly pool: readonly string[];
  readonly statement: string;
}

const TABLE_REFERENCE =
  /\b(?:FROM|JOIN|INTO|UPDATE|REFERENCES|TABLE(?:\s+IF\s+(?:NOT\s+)?EXISTS)?)\s+["`]?([a-z_][a-z0-9_]*)\b/giu;
const SQL_VERB = /\b(?:SELECT|INSERT|UPDATE|DELETE|CREATE)\b/iu;
const SQL_WORDS = new Set(['select', 'set', 'values', 'if', 'not', 'exists', 'only', 'lateral', 'unnest']);
/** Табличные функции и служебные источники — не таблицы базы. */
const TABLE_FUNCTION = /^(?:json_each|json_tree|pragma_\w+|generate_series)$/u;
/** `WITH имя AS (` и `, имя AS (` — имя запроса, а не таблицы. */
const COMMON_TABLE_EXPRESSION = /(?:\bWITH(?:\s+RECURSIVE)?|,)\s+([a-z_][a-z0-9_]*)\s+AS\s*(?:NOT\s+MATERIALIZED\s*|MATERIALIZED\s*)?\(/giu;

/** Строки в обратных кавычках без подстановок: только они могут быть SQL, остальное код не читает. */
function templateLiterals(source: string): string[] {
  const found: string[] = [];
  const pattern = /`((?:[^`\\]|\\.)*)`/gsu;
  for (const match of source.matchAll(pattern)) found.push(match[1] ?? '');
  return found;
}

function statementsOf(literal: string): string[] {
  return literal
    .replace(/--[^\n]*/gu, ' ')
    .split(';')
    .map((part) => part.replace(/\s+/gu, ' ').trim())
    .filter((part) => SQL_VERB.test(part));
}

function referencedTables(statement: string): string[] {
  const names = new Set<string>();
  const queryNames = new Set(
    [...statement.matchAll(COMMON_TABLE_EXPRESSION)].map((match) => (match[1] ?? '').toLowerCase()),
  );
  for (const match of statement.matchAll(TABLE_REFERENCE)) {
    const name = (match[1] ?? '').toLowerCase();
    if (!SQL_WORDS.has(name) && !TABLE_FUNCTION.test(name) && !queryNames.has(name)) names.add(name);
  }
  return [...names];
}

/** Операторы, которые называют таблицы пользователей и таблицы пула разом. */
export function findBoundaryCrossings(source: string): BoundaryCrossing[] {
  const crossings: BoundaryCrossing[] = [];
  for (const literal of templateLiterals(source)) {
    for (const statement of statementsOf(literal)) {
      const tables = referencedTables(statement);
      const users = tables.filter((name) => tableOwner(name) === 'users');
      const pool = tables.filter((name) => tableOwner(name) === 'pool');
      if (users.length > 0 && pool.length > 0) {
        crossings.push({ users, pool, statement: statement.slice(0, 160) });
      }
    }
  }
  return crossings;
}
