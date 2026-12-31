import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Забытое чтение сжатой карточки через `json_*` не падает, а молча возвращает пусто, поэтому
 * сторож ищет его в тексте.
 */
describe('поля читает только этот модуль', () => {
  const ROOT = join(import.meta.dirname, '../..');
  const CARDS = 'freehire_company_source_candidates';
  const JOURNAL = 'cluster_split_journal';
  const FIELD = 'old_(?:cluster_json|representative|keys_json|catalog_json)';
  const sources = ['server', 'scripts'].flatMap((folder) =>
    readdirSync(join(ROOT, folder), { recursive: true, encoding: 'utf8' })
      .filter((path) => /\.(?:ts|mjs|js|py|sh)$/.test(path))
      .filter((path) => !/\.test\.|node_modules|storePack\//.test(path))
      .map((path) => ({
        path: relative(ROOT, join(ROOT, folder, path)),
        code: readFileSync(join(ROOT, folder, path), 'utf8'),
      })),
  );

  /** Разбор карточки или журнала запросом: по псевдониму таблицы, а без него — в том же запросе. */
  const sqlReads = (code: string): boolean => {
    if (new RegExp(`json\\w*\\([^)]*\\b${FIELD}`, 'i').test(code)) return true;
    if (!code.includes(CARDS)) return false;
    const aliases = [...code.matchAll(new RegExp(`${CARDS}\\s+(?:AS\\s+)?(\\w+)`, 'gi'))].map(
      ([, alias]) => alias!,
    );
    const named = aliases.some((alias) =>
      new RegExp(`\\bjson\\w*\\(\\s*${alias}\\.evidence`, 'i').test(code),
    );
    const bare = [...code.matchAll(/`[^`]*`|"[^"\n]*"|'[^'\n]*'/g)].some(
      ([query]) => query.includes(CARDS) && /\bjson\w*\(\s*evidence/i.test(query),
    );
    return named || bare;
  };

  it('сторож узнаёт прямые чтения', () => {
    expect(sqlReads(`SELECT 1 FROM ${CARDS} AS c, json_each(c.evidence, '$.jobs')`)).toBe(true);
    expect(sqlReads(`\`SELECT json_extract(evidence, '$.a') FROM ${CARDS}\``)).toBe(true);
    expect(sqlReads("json_each(j.old_catalog_json, '$.catalog_entries')")).toBe(true);
    expect(sqlReads(`json_extract(d.evidence, '$.a') LEFT JOIN ${CARDS} f`)).toBe(false);
  });

  it('json_* по этим полям в запросах нет', () => {
    expect(sources.length).toBeGreaterThan(500);
    expect(sources.filter(({ code }) => sqlReads(code)).map(({ path }) => path)).toEqual([]);
  });

  it('кто выбирает поля, тот читает их через модуль', () => {
    const picks = new RegExp(
      `\\bevidence\\b[^\`;]*?FROM\\s+(?:\\S+\\.)?${CARDS}|e\\.evidence[^\`;]*?JOIN\\s+${CARDS}`,
      'i',
    );
    const picksJournal = new RegExp(`(?:\\*|${FIELD})[^\`;]*?FROM\\s+${JOURNAL}`, 'i');
    const direct = sources
      .filter(({ code }) => picks.test(code) && !code.includes('readEvidence('))
      .map(({ path }) => path);
    // Перенос из шардов копирует поле как есть, в любом виде.
    expect(direct).toEqual(['server/companyDirectory/freehire/freehirePagesShardImport.ts']);
    expect(
      sources
        .filter(({ code }) => picksJournal.test(code) && !code.includes('readJournalState('))
        .map(({ path }) => path),
    ).toEqual(['scripts/cluster-split-revert.ts']);
  });
});
