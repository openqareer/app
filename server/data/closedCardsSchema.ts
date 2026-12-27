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

export const CLOSED_CARDS_SCHEMA = `${CLOSED_CARDS_TABLES}
CREATE TRIGGER IF NOT EXISTS vacancy_clusters_closed_update
BEFORE UPDATE ON vacancy_clusters
WHEN EXISTS (SELECT 1 FROM closed_cards WHERE cluster_id = OLD.id)
BEGIN SELECT RAISE(IGNORE); END;
CREATE TRIGGER IF NOT EXISTS vacancy_clusters_closed_delete
BEFORE DELETE ON vacancy_clusters
WHEN EXISTS (SELECT 1 FROM closed_cards WHERE cluster_id = OLD.id)
BEGIN SELECT RAISE(IGNORE); END;
CREATE TRIGGER IF NOT EXISTS vacancy_clusters_closed_new
AFTER INSERT ON vacancy_clusters
WHEN EXISTS (SELECT 1 FROM closed_cards)
BEGIN
  INSERT OR IGNORE INTO closed_card_new (cluster_id, created_at)
    SELECT NEW.id, CAST(unixepoch('subsec') * 1000 AS INTEGER)
     WHERE EXISTS (
       SELECT 1 FROM json_each(NEW.cluster_json, '$.sources') s
         JOIN vacancy_cluster_keys k ON k.kind = 'member'
          AND k.key = json_extract(s.value, '$.sourceId') || ':' || json_extract(s.value, '$.externalId')
         JOIN closed_cards c ON c.cluster_id = k.cluster_id);
END;
CREATE TRIGGER IF NOT EXISTS vacancy_cluster_keys_closed_move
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
