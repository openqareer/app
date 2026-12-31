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

  /** Каждый файл просмотрен глазами: что он делает с полями. Новый — сначала через модуль. */
  const KNOWN: Readonly<Record<string, string>> = {
    'scripts/cluster-split-revert.ts': 'только счёт строк, откат через clusterSplitRevert',
    'scripts/dry-run-freehire-candidate-reconcile.ts': 'модуль',
    'server/companyDirectory/companySources/companySourceBackfill.ts': 'модуль',
    'server/companyDirectory/companySources/companySourceTestDb.ts': 'база для тестов',
    'server/companyDirectory/freehire/freehirePagesSchedule.ts': 'модуль',
    'server/companyDirectory/freehire/freehirePagesShardImport.ts': 'модуль',
    'server/companyDirectory/freehire/freehirePagesWorklistExport.ts': 'только slug и счёт строк',
    'server/companyDirectory/freehire/unresolvedApplyUrlJobs.ts': 'модуль',
    'server/companyDirectory/placement/aggregatorCompanyResolve.ts': 'модуль',
    'server/companyDirectory/siteDiscovery/directAtsDiscovery.ts': 'модуль',
    'server/companyDirectory/siteDiscovery/siteDiscovery.ts': 'модуль',
    'server/data/clusterSplitSchema.ts': 'устройство таблицы',
    'server/vacancies/absorbRedirects/absorbRedirectRepair.ts': 'модуль',
    'server/vacancies/clusterSplitJournal.ts': 'модуль',
    'server/vacancies/clusterSplitLarge.ts': 'только new_piece_ids_json и удаление',
    'server/vacancies/clusterSplitRevert.ts': 'модуль',
  };

  it('таблицы называют только известные файлы', () => {
    const naming = sources.filter(({ code }) => code.includes(CARDS) || code.includes(JOURNAL));
    expect(naming.map(({ path }) => path).sort()).toEqual(Object.keys(KNOWN).sort());
    const direct = naming.filter(
      ({ path, code }) => KNOWN[path] === 'модуль' && !code.includes('storePack/packedFields'),
    );
    expect(direct.map(({ path }) => path)).toEqual([]);
  });
});
