import { DatabaseSync } from 'node:sqlite';
import { describe, expect, it } from 'vitest';
import { COMPANY_DIRECTORY_MIGRATION } from '../../data/companyDirectorySchema';
import { applyCurationLayer } from './curationSchema';

describe('чтение алиасов переименований (B901)', () => {
  it('идёт по индексу переименований, а не по всей таблице алиасов', () => {
    const database = new DatabaseSync(':memory:');
    database.exec(COMPANY_DIRECTORY_MIGRATION);
    applyCurationLayer(database);

    const plan = database
      .prepare(
        `EXPLAIN QUERY PLAN SELECT a.alias, d.company_name FROM company_alias a JOIN company_directory d ON d.company_key = a.company_key
         WHERE a.origin = 'rename' LIMIT 20000`,
      )
      .all() as unknown as { detail: string }[];

    const aliasStep = plan.map((row) => row.detail).find((detail) => /company_alias/u.test(detail));
    expect(aliasStep).toMatch(/USING (COVERING )?INDEX company_alias_rename/u);
  });
});
