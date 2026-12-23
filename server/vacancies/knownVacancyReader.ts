import { DatabaseSync } from 'node:sqlite';
import type { UnifiedVacancy } from '../domain/unifiedVacancy';
import { applySqliteBusyTimeout } from '../data/sqliteBusyTimeout';
import { poolPayload, registerPoolText, rowPayload } from './poolText';
import { parseVacancy } from './sqliteVacancyPoolStore';

/** B903: потоку опроса нужны известные карточки; он читает их своим соединением и не пишет. */
export function openKnownVacancyReader(
  databasePath: string,
): (id: string) => UnifiedVacancy | undefined {
  const database = new DatabaseSync(databasePath, { readOnly: true });
  applySqliteBusyTimeout(database);
  registerPoolText(database);
  const statement = database.prepare(
    `SELECT ${poolPayload('p')} AS payload FROM vacancy_pool_index i
     JOIN vacancy_pool p ON p.id = i.id WHERE i.id = ? AND i.expired = 0`,
  );
  return (id) => {
    const row = statement.get(id) as { payload: string; textPack?: Uint8Array | null } | undefined;
    return row ? parseVacancy(rowPayload(row)) : undefined;
  };
}
