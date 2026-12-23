/**
 * B901: за час стоянок 2620 с в журнале «медленных» (от 1 с) только 217 с; остальное —
 * запросы короче секунды, которых по одному не видно. Свод: вызовы, суммарное и наибольшее
 * время на шаблон запроса. Параметров и значений в нём нет, шаблонов не больше `maxTemplates`.
 */
export interface StatementTop {
  readonly sql: string;
  readonly calls: number;
  readonly totalMs: number;
  readonly maxMs: number;
}

export interface StatementTally {
  record(rawSql: string, ms: number): void;
  take(top: number): StatementTop[];
}

const SQL_HEAD_CHARS = 160;
const OTHER = '(прочее)';
const STRING_LITERAL = /'(?:[^']|'')*'/gu;
const PLACEHOLDER_LIST = /\(\s*\?(?:\s*,\s*\?)+\s*\)/gu;

export function statementTemplate(rawSql: string): string {
  return rawSql
    .replace(STRING_LITERAL, (token) => (token.startsWith("'$.") ? token : "'?'"))
    .replace(PLACEHOLDER_LIST, '(?…)')
    .replace(/\s+/gu, ' ')
    .trim()
    .slice(0, SQL_HEAD_CHARS);
}

interface Entry {
  calls: number;
  totalMs: number;
  maxMs: number;
}

export function createStatementTally(maxTemplates = 2_000): StatementTally {
  // Ключ — исходный текст: шаблон считается один раз на текст, не на вызов.
  let byRaw = new Map<string, Entry>();
  const other: Entry = { calls: 0, totalMs: 0, maxMs: 0 };
  const add = (entry: Entry, ms: number): void => {
    entry.calls += 1;
    entry.totalMs += ms;
    if (ms > entry.maxMs) entry.maxMs = ms;
  };
  return {
    record(rawSql, ms) {
      const found = byRaw.get(rawSql);
      if (found) return add(found, ms);
      if (byRaw.size >= maxTemplates) return add(other, ms);
      const created = { calls: 0, totalMs: 0, maxMs: 0 };
      byRaw.set(rawSql, created);
      add(created, ms);
    },
    take(top) {
      const merged = new Map<string, Entry>();
      for (const [raw, entry] of byRaw) {
        const key = statementTemplate(raw);
        const into = merged.get(key) ?? { calls: 0, totalMs: 0, maxMs: 0 };
        into.calls += entry.calls;
        into.totalMs += entry.totalMs;
        into.maxMs = Math.max(into.maxMs, entry.maxMs);
        merged.set(key, into);
      }
      if (other.calls > 0) merged.set(OTHER, { ...other });
      byRaw = new Map();
      Object.assign(other, { calls: 0, totalMs: 0, maxMs: 0 });
      return [...merged.entries()]
        .map(([sql, entry]) => ({
          sql,
          calls: entry.calls,
          totalMs: Math.round(entry.totalMs),
          maxMs: Math.round(entry.maxMs),
        }))
        .sort((left, right) => right.totalMs - left.totalMs)
        .slice(0, top);
    },
  };
}
