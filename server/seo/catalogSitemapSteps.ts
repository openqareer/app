/**
 * B916: отметка первого шага сборки карт. Списки посчитаны и опубликованы — после перезапуска их адреса
 * берутся отсюда, а не из нового обхода каталога (на проде дольше 4 минут).
 */
import type { DatabaseSync } from 'node:sqlite';
import type { SitemapUrl } from './sitemapXml';

const TABLE_SQL = `CREATE TABLE IF NOT EXISTS catalog_sitemap_steps (
  step TEXT PRIMARY KEY,
  finished_ms INTEGER NOT NULL,
  urls_json TEXT NOT NULL
) STRICT`;

/** Старше срока сборки — уже другой цикл. */
const STEP_MAX_AGE_MS = 6 * 60 * 60_000;

export function savedListings(database: DatabaseSync, nowMs: number): SitemapUrl[] | null {
  database.exec(TABLE_SQL);
  const row = database
    .prepare("SELECT finished_ms, urls_json FROM catalog_sitemap_steps WHERE step = 'listings'")
    .get() as { finished_ms: number; urls_json: string } | undefined;
  if (!row || nowMs - row.finished_ms >= STEP_MAX_AGE_MS) return null;
  return JSON.parse(row.urls_json) as SitemapUrl[];
}

export function saveListings(
  database: DatabaseSync,
  urls: readonly SitemapUrl[],
  nowMs: number,
): void {
  database
    .prepare("INSERT OR REPLACE INTO catalog_sitemap_steps VALUES ('listings', ?, ?)")
    .run(nowMs, JSON.stringify(urls));
}

export function clearListings(database: DatabaseSync): void {
  database.prepare("DELETE FROM catalog_sitemap_steps WHERE step = 'listings'").run();
}
