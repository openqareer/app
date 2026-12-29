import type { DatabaseSync } from 'node:sqlite';
import { writeBriefly } from './sqliteBriefLock';
import { isSqliteBusy } from './sqliteBusyRetry';

/**
 * B996: карточка, закрытая для приёма. Приём её не видит: не предлагает парой, не читает и не
 * пишет её строку, а запись, которая есть только в ней, при следующем чтении площадки получает
 * свою карточку. Люди по-прежнему открывают её страницу. Пустая таблица ничего не меняет.
 *
 * - триггеры `*_closed_*` держат строку закрытой карточки при любой записи мимо хранилища;
 *   чтобы переписать её, снимают закрытие в той же транзакции;
 * - `closed_card_moves` — какая запись в какую карточку ушла, кем бы ни была создана карточка:
 *   по нему уход возвращается;
 * - `closed_card_new` — карточки, заведённые из-за закрытия. Вакансия людям уже показывалась,
 *   поэтому «новой» она не считается: ни карта сайта, ни уведомления её не берут;
 * - `hourly_limit` — сколько таких карточек приём заводит за час, остальные ждут следующего чтения.
 */
export const CLOSED_CARDS_TABLES = `
CREATE TABLE IF NOT EXISTS closed_cards (
  cluster_id TEXT PRIMARY KEY,
  closed_at INTEGER NOT NULL,
  hourly_limit INTEGER NOT NULL
) STRICT, WITHOUT ROWID;
CREATE TABLE IF NOT EXISTS closed_card_new (
  cluster_id TEXT PRIMARY KEY,
  created_at INTEGER NOT NULL
) STRICT, WITHOUT ROWID;
CREATE INDEX IF NOT EXISTS closed_card_new_at ON closed_card_new(created_at);
CREATE TABLE IF NOT EXISTS closed_card_moves (
  closed_id TEXT NOT NULL,
  member_key TEXT NOT NULL,
  cluster_id TEXT NOT NULL,
  moved_at INTEGER NOT NULL,
  PRIMARY KEY (closed_id, member_key, cluster_id)
) STRICT, WITHOUT ROWID;
`;

/**
 * `CROSS JOIN` держит порядок: запись карточки, её ключ, закрытая ли карточка с этим ключом. Без
 * него планировщик начинал с ключей и на каждой вставке перебирал все `member` (прод 29.12: до 74 с).
 */
const CLOSED_NEW_TRIGGER = `CREATE TRIGGER IF NOT EXISTS vacancy_clusters_closed_new
AFTER INSERT ON vacancy_clusters
WHEN EXISTS (SELECT 1 FROM closed_cards)
BEGIN
  INSERT OR IGNORE INTO closed_card_new (cluster_id, created_at)
    SELECT NEW.id, CAST(unixepoch('subsec') * 1000 AS INTEGER)
     WHERE EXISTS (
       SELECT 1 FROM json_each(NEW.cluster_json, '$.sources') s
         CROSS JOIN vacancy_cluster_keys k ON k.kind = 'member'
          AND k.key = json_extract(s.value, '$.sourceId') || ':' || json_extract(s.value, '$.externalId')
         CROSS JOIN closed_cards c ON c.cluster_id = k.cluster_id);
END;
`;

export const CLOSED_CARDS_SCHEMA = `${CLOSED_CARDS_TABLES}
CREATE TRIGGER IF NOT EXISTS vacancy_clusters_closed_update
BEFORE UPDATE ON vacancy_clusters
WHEN EXISTS (SELECT 1 FROM closed_cards WHERE cluster_id = OLD.id)
BEGIN SELECT RAISE(IGNORE); END;
CREATE TRIGGER IF NOT EXISTS vacancy_clusters_closed_delete
BEFORE DELETE ON vacancy_clusters
WHEN EXISTS (SELECT 1 FROM closed_cards WHERE cluster_id = OLD.id)
BEGIN SELECT RAISE(IGNORE); END;
${CLOSED_NEW_TRIGGER}CREATE TRIGGER IF NOT EXISTS vacancy_cluster_keys_closed_move
AFTER INSERT ON vacancy_cluster_keys
WHEN NEW.kind = 'member' AND EXISTS (SELECT 1 FROM closed_cards)
BEGIN
  INSERT OR IGNORE INTO closed_card_moves (closed_id, member_key, cluster_id, moved_at)
    SELECT c.cluster_id, NEW.key, NEW.cluster_id, CAST(unixepoch('subsec') * 1000 AS INTEGER)
      FROM closed_cards c
     WHERE c.cluster_id <> NEW.cluster_id
       AND EXISTS (SELECT 1 FROM vacancy_cluster_keys k
                    WHERE k.kind = 'member' AND k.key = NEW.key AND k.cluster_id = c.cluster_id);
END;
`;

const REPLACE_LOCK_WAIT_MS = 1_000;

/**
 * `IF NOT EXISTS` не обновляет триггер, заведённый #2576, его меняют один раз. Имя прежнее: после
 * отката старый код новый триггер не тронет. Смысл у обоих один, поэтому при занятой базе старт
 * идёт дальше, а замену сделает следующее открытие любой из служб.
 */
export function replaceSlowClosedTrigger(database: DatabaseSync): void {
  const trigger = database
    .prepare(
      "SELECT sql FROM sqlite_master WHERE type = 'trigger' AND name = 'vacancy_clusters_closed_new'",
    )
    .get() as { sql: string } | undefined;
  if (!trigger || trigger.sql.includes('CROSS JOIN')) return;
  try {
    writeBriefly(
      database,
      () => database.exec(`DROP TRIGGER IF EXISTS vacancy_clusters_closed_new; ${CLOSED_NEW_TRIGGER}`),
      REPLACE_LOCK_WAIT_MS,
    );
  } catch (error) {
    if (!isSqliteBusy(error)) throw error;
    console.warn(JSON.stringify({ event: 'closed_trigger_not_replaced', reason: 'busy' }));
  }
}
