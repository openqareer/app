import { DatabaseSync } from 'node:sqlite';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createYandexIndexing, hasRussianText, yandexModeFrom } from './yandexIndexing';

const HTML = '<!doctype html><html><head><title>t</title></head><body></body></html>';
const CARD_META = '<meta name="yandex" content="noindex">';
const LIST_META = '<meta name="yandex" content="noindex, follow">';
const english = { title: 'Accountant', summary: 'Prepare monthly reports.' };
const russian = { title: 'Бухгалтер', summary: 'Готовить отчёты по 1С.' };

let directory: string;
let databasePath: string;

beforeEach(() => {
  directory = mkdtempSync(join(tmpdir(), 'oq-yandex-'));
  databasePath = join(directory, 'db.sqlite');
  const database = new DatabaseSync(databasePath);
  database.exec('CREATE TABLE catalog_sitemaps (name TEXT PRIMARY KEY, xml TEXT, updated_at TEXT)');
  database
    .prepare('INSERT INTO catalog_sitemaps VALUES (?, ?, ?)')
    .run(
      'listings-1.xml',
      '<url><loc>https://openqareer.com/vacancies/moscow</loc></url>',
      new Date().toISOString(),
    );
  database.close();
});
afterEach(() => rmSync(directory, { recursive: true, force: true }));

const indexing = (env: Record<string, string>, log = vi.fn()) =>
  createYandexIndexing({ databasePath, env, log });

describe('Yandex-only noindex (B912)', () => {
  it('is off unless a flag says otherwise', () => {
    expect(yandexModeFrom(undefined)).toBe('off');
    expect(yandexModeFrom('yes')).toBe('off');
    expect(yandexModeFrom('count')).toBe('count');
    expect(yandexModeFrom('on')).toBe('on');
    expect(indexing({}).card(HTML, english)).toBe(HTML);
    expect(indexing({}).list(HTML, '/vacancies/keyport')).toBe(HTML);
  });

  it('tells a Russian card from a foreign one', () => {
    expect(hasRussianText(english)).toBe(false);
    expect(hasRussianText(russian)).toBe(true);
    expect(hasRussianText({ ...english, ruSummary: { text: 'сводка' } })).toBe(true);
    expect(hasRussianText({ ...english, sourceName: 'hh.ru (страница поиска)' })).toBe(true);
  });

  it('closes only a card without Russian text, and only for Yandex', () => {
    const on = indexing({ OPENQAREER_YANDEX_CARDS: 'on' });
    expect(on.card(HTML, english)).toContain(`${CARD_META}</head>`);
    expect(on.card(HTML, english)).not.toContain('name="robots"');
    expect(on.card(HTML, russian)).toBe(HTML);
  });

  it('closes a list that the sitemap does not name', () => {
    const on = indexing({ OPENQAREER_YANDEX_LISTS: 'on' });
    expect(on.list(HTML, '/vacancies/keyport')).toContain(`${LIST_META}</head>`);
    expect(on.list(HTML, '/vacancies/moscow')).toBe(HTML);
  });

  it('leaves every list alone while the sitemap is unreadable', () => {
    const broken = createYandexIndexing({
      databasePath: join(directory, 'missing.sqlite'),
      env: { OPENQAREER_YANDEX_LISTS: 'on' },
      log: vi.fn(),
    });
    expect(broken.list(HTML, '/vacancies/keyport')).toBe(HTML);
  });

  it('closes no list while the sitemap is older than 48 hours, and says so once', () => {
    const database = new DatabaseSync(databasePath);
    const old = new Date(Date.now() - 49 * 60 * 60 * 1000).toISOString();
    database.prepare('UPDATE catalog_sitemaps SET updated_at = ?').run(old);
    database.close();
    const log = vi.fn();
    const on = indexing({ OPENQAREER_YANDEX_LISTS: 'on' }, log);
    expect(on.list(HTML, '/vacancies/keyport', 10)).toBe(HTML);
    expect(on.list(HTML, '/vacancies/keyport', 10)).toBe(HTML);
    expect(log.mock.calls).toEqual([[{ kind: 'list-sitemap-stale', updatedAt: old }]]);
  });

  it('does not reopen the database while it has no sitemap', () => {
    const log = vi.fn();
    const broken = createYandexIndexing({
      databasePath: join(directory, 'missing.sqlite'),
      env: { OPENQAREER_YANDEX_LISTS: 'on' },
      log,
    });
    for (let i = 0; i < 5; i += 1) broken.list(HTML, '/vacancies/keyport');
    expect(log).toHaveBeenCalledTimes(1);
  });

  const shownLists = (collectedAt: string, lastShown: Record<string, string>) =>
    createYandexIndexing({
      databasePath,
      env: { OPENQAREER_YANDEX_LISTS: 'on' },
      log: () => undefined,
      shown: { collectedAt, lastShown },
    });
  const daysAgo = (days: number) =>
    new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

  it('keeps a list Yandex showed within 28 days, and closes one it showed earlier', () => {
    const yandex = shownLists(daysAgo(1), {
      '/vacancies/exton': daysAgo(5),
      '/vacancies/lancaster': daysAgo(40),
    });
    expect(yandex.list(HTML, '/vacancies/exton')).toBe(HTML);
    expect(yandex.list(HTML, '/vacancies/lancaster')).toContain('noindex, follow');
  });

  it('closes no list when the shown pages were not refreshed for two weeks', () => {
    expect(shownLists(daysAgo(20), {}).list(HTML, '/vacancies/keyport')).toBe(HTML);
  });

  it('writes the list totals to compare with the plan', () => {
    const log = vi.fn();
    indexing({ OPENQAREER_YANDEX_LISTS: 'count' }, log).list(HTML, '/vacancies/moscow', 55_715);
    expect(log).toHaveBeenCalledWith({ kind: 'list-total', published: 55_715, named: 1 });
  });

  it('only writes to the journal in count mode', () => {
    const log = vi.fn();
    const count = indexing({ OPENQAREER_YANDEX_CARDS: 'count' }, log);
    expect(count.card(HTML, english)).toBe(HTML);
    expect(count.card(HTML, russian)).toBe(HTML);
    expect(log).toHaveBeenCalledWith({ kind: 'card', mode: 'count', seen: 1, affected: 1 });
    for (let i = 0; i < 1000; i += 1) count.card(HTML, english);
    expect(log).toHaveBeenLastCalledWith({
      kind: 'card',
      mode: 'count',
      seen: 1001,
      affected: 1000,
    });
  });
});
