import type { DatabaseSync } from 'node:sqlite';
import { afterEach, describe, expect, it } from 'vitest';
import { prepareCatalogProjectionStatements, writeCatalogEntry } from './catalogEntryWriter';
import { extractSemanticHtmlJobs, mapRawJobsToUnified } from './genericCorporateSiteAdapter';
import { SqliteVacancyPoolStore } from './sqliteVacancyPoolStore';
import { createClusterFromVacancy } from './vacancyDeduplicator';

/**
 * B896: уже собранные карточки (название склеено с отделом, местом и режимом)
 * исправляются следующим обходом того же источника. Адрес карточки держит ключ
 * от идентификатора вакансии (адрес ссылки), а не от названия, поэтому старый
 * адрес остаётся тем же ключом и открывает ту же карточку.
 */
const SOURCE = { id: 'src-x', name: 'Indy' };
const URL = 'https://jobs.indy.fr/jobs/8020585-team-lead-tech';

function crawl(html: string) {
  const raw = extractSemanticHtmlJobs(html, 'https://jobs.indy.fr/jobs');
  return mapRawJobsToUnified(raw, SOURCE, '2026-12-20T00:00:00.000Z');
}
const OLD_PAGE = `<a href="${URL}">Team Lead Tech Tech · Lyon, Paris · Hybride</a>`;
const NEW_PAGE = `<a href="${URL}"><span class="company-link-style" title="Team Lead Tech">Team Lead Tech</span>
  <div class="text-md"><span>Tech</span><span class="mx-[2px]">&middot;</span><span>Lyon, Paris</span>
  <span class="mx-[2px]">&middot;</span><span>Hybride</span></div></a>`;

let store: SqliteVacancyPoolStore | undefined;
afterEach(() => store?.close());

describe('re-crawl of a card with a glued title', () => {
  it('rewrites title and place in the pool and keeps the card address key', () => {
    store = new SqliteVacancyPoolStore({ databasePath: ':memory:' });
    const db = (store as unknown as { database: DatabaseSync }).database;
    const statements = prepareCatalogProjectionStatements(db);

    const [glued] = crawl(OLD_PAGE);
    store.replaceSourceSlice(SOURCE.id, [glued!]);
    writeCatalogEntry(createClusterFromVacancy(glued!), statements);
    const before = db
      .prepare('SELECT entry_key, path, title, location FROM catalog_entries')
      .get() as {
      entry_key: string;
      path: string;
      title: string;
      location: string | null;
    };
    expect(before.title).toBe('Team Lead Tech Tech · Lyon, Paris · Hybride');
    expect(before.location).toBeNull();

    const [clean] = crawl(NEW_PAGE);
    expect(clean!.id).toBe(glued!.id);
    store.replaceSourceSlice(SOURCE.id, [clean!]);
    writeCatalogEntry(createClusterFromVacancy(clean!), statements);

    expect(store.getVacancy(glued!.id)).toMatchObject({
      title: 'Team Lead Tech',
      location: 'Lyon, Paris',
    });
    const rows = db
      .prepare('SELECT entry_key, path, title, location FROM catalog_entries')
      .all() as Array<{
      entry_key: string;
      path: string;
      title: string;
      location: string | null;
    }>;
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ title: 'Team Lead Tech', location: 'Lyon, Paris' });
    // Тот же ключ: старый адрес `…-w6hacj` по-прежнему открывает карточку,
    // а канонический адрес на ней уже новый.
    expect(rows[0]!.entry_key).toBe(before.entry_key);
    expect(before.path.endsWith(`-${before.entry_key}`)).toBe(true);
    expect(rows[0]!.path).toBe(`/vacancies/job/team-lead-tech-at-indy-${before.entry_key}`);
  });
});
