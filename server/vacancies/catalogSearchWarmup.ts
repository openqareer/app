/**
 * B918: прогрев дискового кэша под поиск по названию. База на порядок больше памяти: без прогрева
 * первые поиски после выкатки и простоя не укладываются в срок и отдают часть списка или ноль
 * (замер прода 24.12: 40 000 свежих — 1,8 с холодными и 0,25 с тёплыми, кэш остывает за минуты).
 * Читает отдельный поток со своим соединением, цикл запросов не держится.
 */
import type { DatabaseSync, SQLInputValue } from 'node:sqlite';
import { readInWorker } from '../data/readInWorker';
import { publicCatalogEntrySql } from './catalogTextHidden';
import { TITLE_SCAN_ROWS } from './catalogTitleSearch';
import { titleSearchTokens } from './vacancyDeduplicator';

export const TITLE_WARM_EVERY_MS = 2 * 60_000;

/**
 * Частые профессии, которые поиск читает по ключам слова: не больше 1 500 карточек (замер прода
 * 24.12). Слова чаще ищутся просмотром свежих вакансий, его прогревает первое чтение.
 */
const WARM_WORDS = [
  ...['водитель', 'повар', 'кладовщик', 'курьер', 'электрик', 'сварщик', 'грузчик'],
  ...['fahrer', 'krankenpfleger', 'comptable', 'vendeur', 'conductor', 'motorista'],
];

const FACETS = 'LEFT JOIN catalog_entry_facets f ON f.cluster_id = ';
/** `count` по названию заставляет прочитать сами строки, а не только указатель. */
const READ = "count(title || coalesce(f.work_format, '')) AS n";

const recentSql = () => `SELECT ${READ} FROM (
    SELECT cluster_id, title FROM catalog_entries INDEXED BY catalog_entries_order
     WHERE ${publicCatalogEntrySql()} ORDER BY published_ms DESC, entry_key ASC LIMIT ?) AS recent
  ${FACETS} recent.cluster_id`;

const wordsSql = (keys: number) => `SELECT ${READ} FROM vacancy_cluster_keys k
  CROSS JOIN catalog_entries ON catalog_entries.cluster_id = k.cluster_id
  ${FACETS} catalog_entries.cluster_id
  WHERE k.kind = 'title_token' AND k.key IN (${Array(keys).fill('?').join(',')})
    AND ${publicCatalogEntrySql()}`;

async function rowsRead(database: DatabaseSync, sql: string, params: readonly SQLInputValue[]) {
  const [found] = await readInWorker<{ n: number }>(database, sql, params);
  return found?.n ?? 0;
}

/** Сколько строк прочитано: свежих вакансий и вакансий частых слов. */
export async function warmCatalogSearch(database: DatabaseSync) {
  const keys = WARM_WORDS.flatMap((word) => titleSearchTokens(word));
  return {
    recent: await rowsRead(database, recentSql(), [TITLE_SCAN_ROWS]),
    words: await rowsRead(database, wordsSql(keys.length), keys),
  };
}
