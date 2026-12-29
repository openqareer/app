import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { afterEach, describe, expect, it } from 'vitest';
import { CLOSED_CARDS_TABLES } from '../data/closedCardsSchema';
import { VACANCY_CATALOG_ENTRIES_TABLE } from '../data/sqliteSchema';
import { runHeavyReadJob } from '../maintenance/heavyReads/heavyReadJobs';
import { SqliteVacancyPoolStore } from '../vacancies/sqliteVacancyPoolStore';
import { readCatalogSitemaps } from './catalogSitemapJob';
import { renderSitemapIndex } from './sitemapXml';

// B916: сборка карт идёт двумя шагами с отметкой. Списки, которые видит поиск, публикуются первым;
// перезапуск во время второго (карточки вакансий) первый не повторяет.
const NOW = +new Date('2026-12-22T12:00:00.000Z');
const HOUR = 60 * 60_000;
const BERLIN = '/vacancies/berlin';
const dirs: string[] = [];

afterEach(() => {
  for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});

function catalog(): DatabaseSync {
  const dir = mkdtempSync(join(tmpdir(), 'oq-b916-'));
  dirs.push(dir);
  const path = join(dir, 'db.sqlite');
  new SqliteVacancyPoolStore({ databasePath: path });
  const database = new DatabaseSync(path);
  database.exec('PRAGMA journal_mode = WAL;');
  database.exec(VACANCY_CATALOG_ENTRIES_TABLE);
  database.exec(CLOSED_CARDS_TABLES);
  const insert = database.prepare(
    `INSERT INTO catalog_entries (
       cluster_id, entry_key, path, title, company, location, is_remote, salary_label, summary,
       skills_json, source_url, source_name, published_at, last_seen_at, source_count, status,
       place_slug, place_label, role_slug, role_label, published_ms, last_seen_ms
     ) VALUES (?, ?, ?, 'Frontend Developer', 'Acme', NULL, 0, NULL, ?, '[]', 'https://x', NULL,
       ?, ?, 1, 'active', 'berlin', 'Berlin', 'frontend-developer', 'Frontend Developer', ?, ?)`,
  );
  const at = new Date(NOW).toISOString();
  for (let i = 0; i < 60; i += 1) {
    const path = `/vacancies/job/frontend-developer-at-acme-a${i}`;
    insert.run(`c-${i}`, `a${i}`, path, 'Build the product. '.repeat(10), at, at, NOW, NOW);
  }
  return database;
}

/** Второй шаг читает `catalog_card_rollout`; без нужной колонки он падает, как при убитом процессе. */
function breakCardsStep(database: DatabaseSync): () => void {
  database.exec('CREATE TABLE catalog_card_rollout (other TEXT)');
  return () => database.exec('DROP TABLE catalog_card_rollout');
}

const build = (database: DatabaseSync, nowMs: number) =>
  runHeavyReadJob(database.location() ?? '', 'sitemapsWrite', { nowMs });
const publishedPaths = (database: DatabaseSync) =>
  (readCatalogSitemaps(database) ?? []).map((file) => file.xml).join('');
const allPaths = (summary: Awaited<ReturnType<typeof build>>) =>
  (summary as unknown as { urlsJson: string[] }).urlsJson.join('');

describe('карты сайта по шагам', () => {
  it('списки опубликованы, даже если расчёт карточек вакансий не дошёл до конца', async () => {
    const database = catalog();
    breakCardsStep(database);

    await expect(build(database, NOW)).rejects.toThrow(/column/u);

    expect(publishedPaths(database)).toContain(`${BERLIN}</loc>`);
  });

  it('после перезапуска списки не считаются заново, а их адреса входят в полный набор', async () => {
    const database = catalog();
    const repair = breakCardsStep(database);
    await expect(build(database, NOW)).rejects.toThrow();
    repair();
    database.exec('DELETE FROM catalog_entries');

    const summary = await build(database, NOW + HOUR);

    expect(allPaths(summary)).toContain(`"${BERLIN}"`);
  });

  it('отметка старше срока сборки не действует: списки считаются заново', async () => {
    const database = catalog();
    await build(database, NOW);
    database.exec('DELETE FROM catalog_entries');

    const summary = await build(database, NOW + 7 * HOUR);

    expect(allPaths(summary)).not.toContain(`"${BERLIN}"`);
    expect(publishedPaths(database)).not.toContain(`${BERLIN}</loc>`);
  });

  it('удачная сборка отметку снимает: следующая считает всё', async () => {
    const database = catalog();
    await build(database, NOW);
    database.exec('DELETE FROM catalog_entries');

    const summary = await build(database, NOW + HOUR);

    expect(allPaths(summary)).not.toContain(`"${BERLIN}"`);
  });
});

describe('B912: the Yandex lists file', () => {
  it('is written with the lists step, apart from the index and the card files', async () => {
    const database = catalog();
    await build(database, NOW);
    const files = readCatalogSitemaps(database) ?? [];
    const yandex = files.find((file) => file.name === 'yandex-1.xml');
    expect(yandex).toBeDefined();
    expect(renderSitemapIndex(files)).not.toContain('yandex-1.xml');
    expect(readFileSync('public/robots.txt', 'utf8')).not.toContain('yandex-1');
  });

  it('reports a build it rejected, with both sizes, and keeps the previous file', async () => {
    const database = catalog();
    await build(database, NOW);
    database
      .prepare("UPDATE catalog_sitemaps SET url_count = 500 WHERE name = 'yandex-1.xml'")
      .run();
    database.exec('DELETE FROM catalog_sitemap_steps');
    const summary = (await build(database, NOW + 7 * HOUR)) as unknown as {
      yandexRejected?: unknown;
    };
    expect(summary.yandexRejected).toEqual({ built: expect.any(Number), previous: 500 });
    const kept = database
      .prepare("SELECT url_count FROM catalog_sitemaps WHERE name = 'yandex-1.xml'")
      .get();
    expect(kept).toEqual({ url_count: 500 });
  });
});
