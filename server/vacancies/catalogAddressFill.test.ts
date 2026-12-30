import { DatabaseSync } from 'node:sqlite';
import { describe, expect, it } from 'vitest';
import {
  VACANCY_CATALOG_ENTRIES_TABLE,
  VACANCY_CLUSTERS_TABLE,
  VACANCY_POOL_INDEX_TABLE,
} from '../data/sqliteSchema';
import { CLOSED_CARDS_TABLES } from '../data/closedCardsSchema';
import { vacancyKey } from '../../shared/vacancyCatalogRoutes';
import { ensureCatalogFirstSeen } from './catalogEntryWriter';
import { ADDRESS_FILL_REST_MS, createCatalogAddressFill } from './catalogAddressFill';
import { TEXT_NEED_TABLE } from './textNeedQueue';

const TEXT = 'Настоящий текст вакансии: обязанности, требования и условия работы. '.repeat(3);
const DAY = 86_400_000;
const NOW = Date.parse('2026-12-21T12:00:00Z');

interface Card {
  readonly n: number;
  readonly title: string;
  readonly location?: string;
  readonly text?: string;
  readonly open?: boolean;
  readonly observed?: string;
  readonly inCatalog?: boolean;
}

function cluster(card: Card) {
  return {
    id: `cluster-hh-${card.n}`,
    canonicalTitle: card.title,
    canonicalCompany: 'Рога и копыта',
    ...(card.location ? { canonicalLocation: card.location } : {}),
    isRemote: false,
    descriptionSummary: `${card.title} — Рога и копыта`,
    skills: [],
    primaryUrl: `https://hh.ru/vacancy/${card.n}`,
    sources: [
      {
        sourceType: 'json_api',
        sourceId: 'hh',
        sourceName: 'hh',
        sourceUrl: `https://hh.ru/vacancy/${card.n}`,
      },
    ],
    firstObservedAt: card.observed ?? '2026-12-01T00:00:00.000Z',
    lastSeenAt: '2026-12-21T09:00:00.000Z',
    status: 'active',
    vacanciesCount: 1,
  };
}

function setup(cards: readonly Card[]) {
  const db = new DatabaseSync(':memory:');
  db.exec(VACANCY_CATALOG_ENTRIES_TABLE);
  db.exec(VACANCY_CLUSTERS_TABLE + CLOSED_CARDS_TABLES);
  db.exec(VACANCY_POOL_INDEX_TABLE);
  db.exec(
    'CREATE TABLE vacancy_pool (id TEXT PRIMARY KEY, payload TEXT NOT NULL); CREATE TABLE vacancy_pool_text (id TEXT PRIMARY KEY, pack BLOB); CREATE TABLE vacancy_catalog_redirects (old_key TEXT, old_path TEXT, new_cluster_id TEXT, step_id TEXT)',
  );
  db.exec(TEXT_NEED_TABLE);
  ensureCatalogFirstSeen(db);
  for (const card of cards) {
    const c = cluster(card);
    db.prepare(
      'INSERT INTO vacancy_clusters (id, fingerprint, title, company, cluster_json, items_count, updated_at) VALUES (?, ?, ?, ?, ?, 1, 1)',
    ).run(c.id, 'f', c.canonicalTitle, c.canonicalCompany, JSON.stringify(c));
    db.prepare(
      "INSERT INTO vacancy_pool_index (id, source_id, is_active, url, search_text, expired) VALUES (?, 'hh', 1, 'u', 's', ?)",
    ).run(`hh-${card.n}`, card.open === false ? 1 : 0);
    db.prepare('INSERT INTO vacancy_pool (id, payload) VALUES (?, ?)').run(
      `hh-${card.n}`,
      JSON.stringify({ description: '', fullDescription: card.text ?? TEXT }),
    );
    if (card.inCatalog) {
      db.prepare(
        `INSERT INTO catalog_entries (cluster_id, entry_key, path, title, company, is_remote, summary, skills_json, source_url,
           published_at, last_seen_at, source_count, status, published_ms, last_seen_ms)
         VALUES (?, ?, ?, ?, 'Co', 0, 's', '[]', 'u', 'x', 'x', 1, 'active', 1, 1)`,
      ).run(c.id, vacancyKey(c.id), `/vacancies/job/old-${card.n}`, card.title);
    }
  }
  return db;
}

const entries = (db: DatabaseSync) =>
  db
    .prepare('SELECT cluster_id, path, role_slug FROM catalog_entries ORDER BY cluster_id')
    .all() as Array<{
    cluster_id: string;
    path: string;
    role_slug: string | null;
  }>;
const drain = (fill: ReturnType<typeof createCatalogAddressFill>) => {
  let tally = fill.step();
  while (!tally.passFinished) tally = fill.step();
  return tally;
};

describe('B897: дозаполнение адресов каталога', () => {
  it('пишет открытые вакансии с текстом по нейтральному адресу, роль не выдумывает', () => {
    const db = setup([
      { n: 1, title: 'Зуборезчик', location: 'Москва' },
      { n: 2, title: '営業部営業' },
      { n: 3, title: 'Спам-аналитик / Spam analyst' },
    ]);
    drain(createCatalogAddressFill(db, { window: 2, now: () => NOW }));
    const rows = entries(db);
    expect(rows.map((row) => row.path)).toEqual([
      `/vacancies/job/vacancy-in-moscow-${vacancyKey('cluster-hh-1')}`,
      `/vacancies/job/vacancy-${vacancyKey('cluster-hh-2')}`,
      `/vacancies/job/spam-analyst-${vacancyKey('cluster-hh-3')}`,
    ]);
    expect(rows.every((row) => row.role_slug === null)).toBe(true);
  });

  it('не трогает старые строки и их адреса', () => {
    const db = setup([
      { n: 1, title: 'Зуборезчик', inCatalog: true },
      { n: 2, title: 'Data Analyst' },
    ]);
    drain(createCatalogAddressFill(db, { now: () => NOW }));
    const rows = entries(db);
    expect(rows.find((row) => row.cluster_id === 'cluster-hh-1')?.path).toBe(
      '/vacancies/job/old-1',
    );
    expect(rows).toHaveLength(2);
  });

  it('не пишет закрытые вакансии и вакансии без текста', () => {
    const db = setup([
      { n: 1, title: 'Зуборезчик', open: false },
      { n: 2, title: 'Протяжчик', text: '' },
      { n: 3, title: 'Сталевар' },
    ]);
    const tally = drain(createCatalogAddressFill(db, { now: () => NOW }));
    expect(entries(db).map((row) => row.cluster_id)).toEqual(['cluster-hh-3']);
    expect(tally.noText).toBe(1);
  });

  it('first_seen берёт из firstObservedAt: старые не «новые за сутки»', () => {
    const db = setup([
      { n: 1, title: 'Зуборезчик', observed: '2026-11-01T00:00:00.000Z' },
      { n: 2, title: 'Протяжчик', observed: '2026-12-21T08:00:00.000Z' },
    ]);
    drain(createCatalogAddressFill(db, { now: () => NOW }));
    const seen = db
      .prepare('SELECT cluster_id, first_seen_ms AS ms FROM catalog_first_seen ORDER BY 1')
      .all() as Array<{ cluster_id: string; ms: number }>;
    expect(seen.map((row) => row.ms)).toEqual([
      Date.parse('2026-11-01T00:00:00Z'),
      Date.parse('2026-12-21T08:00:00Z'),
    ]);
    const recent = seen.filter((row) => row.ms > NOW - DAY);
    expect(recent.map((row) => row.cluster_id)).toEqual(['cluster-hh-2']);
  });

  it('коллизия ключа: строки нет и следа first_seen нет, остальное пишется', () => {
    const db = setup([
      { n: 1, title: 'Зуборезчик' },
      { n: 2, title: 'Протяжчик' },
    ]);
    // другой кластер уже держит ключ первой вакансии
    db.prepare(
      `INSERT INTO catalog_entries (cluster_id, entry_key, path, title, company, is_remote, summary, skills_json, source_url,
         published_at, last_seen_at, source_count, status, published_ms, last_seen_ms)
       VALUES ('other', ?, '/vacancies/job/x', 'T', 'Co', 0, 's', '[]', 'u', 'x', 'x', 1, 'active', 1, 1)`,
    ).run(vacancyKey('cluster-hh-1'));
    const tally = drain(createCatalogAddressFill(db, { now: () => NOW }));
    expect(entries(db).map((row) => row.cluster_id)).toEqual(['cluster-hh-2', 'other']);
    expect(
      db.prepare("SELECT 1 FROM catalog_first_seen WHERE cluster_id = 'cluster-hh-1'").get(),
    ).toBeUndefined();
    expect(tally.noEntry).toBe(1);
  });

  it('count: ничего не пишет, но считает', () => {
    const db = setup([{ n: 1, title: 'Зуборезчик' }]);
    const tally = drain(createCatalogAddressFill(db, { dryRun: true }));
    expect(entries(db)).toEqual([]);
    expect(tally.written).toBe(1);
  });

  it('курсор переживает перезапуск, второй круг ничего не дублирует', () => {
    const db = setup([
      { n: 1, title: 'Зуборезчик' },
      { n: 2, title: 'Протяжчик' },
      { n: 3, title: 'Сталевар' },
    ]);
    const first = createCatalogAddressFill(db, { window: 1, now: () => NOW });
    first.step();
    const second = createCatalogAddressFill(db, { window: 1, now: () => NOW });
    drain(second);
    expect(entries(db)).toHaveLength(3);
    const later = () => NOW + ADDRESS_FILL_REST_MS;
    const again = drain(createCatalogAddressFill(db, { now: later }));
    expect(again.written).toBe(0);
    expect(entries(db)).toHaveLength(3);
  });
  it('шаг берёт окна подряд, пока не кончился бюджет; без бюджета — одно окно', () => {
    const rows = [1, 2, 3, 4, 5].map((n) => ({ n, title: `Зуборезчик ${n}` }));
    let ticks = 0;
    const budgeted = createCatalogAddressFill(setup(rows), {
      window: 1,
      now: () => NOW,
      budgetMs: 3,
      clock: () => (ticks += 1),
    });
    const tally = budgeted.step();
    expect(tally.after).toBeGreaterThan(1);
    expect(tally.written).toBe(tally.after);
    const single = createCatalogAddressFill(setup(rows), { window: 1, now: () => NOW });
    expect(single.step().after).toBe(1);
  });

  it('карточку из очереди «текст нужен» не проверяет вовсе', () => {
    const db = setup([{ n: 1, title: 'Зуборезчик' }]);
    db.prepare("INSERT INTO vacancy_text_need (id, source_id) VALUES ('hh-1', 'hh')").run();
    const tally = drain(createCatalogAddressFill(db, { now: () => NOW }));
    expect(tally.scanned).toBe(0);
    expect(entries(db)).toEqual([]);
  });

  it('проверенную без текста не берёт снова, пока не пришёл текст', () => {
    const db = setup([{ n: 1, title: 'Протяжчик', text: '' }]);
    drain(createCatalogAddressFill(db, { now: () => NOW }));
    const second = drain(createCatalogAddressFill(db, { now: () => NOW + ADDRESS_FILL_REST_MS }));
    expect(second.scanned).toBe(0);

    db.prepare("UPDATE vacancy_pool SET payload = ? WHERE id = 'hh-1'").run(
      JSON.stringify({ description: '', fullDescription: TEXT }),
    );
    drain(createCatalogAddressFill(db, { now: () => NOW + 2 * ADDRESS_FILL_REST_MS }));
    expect(entries(db).map((row) => row.cluster_id)).toEqual(['cluster-hh-1']);
  });

  it('новый круг не раньше чем через 6 часов, и после перезапуска тоже', () => {
    const db = setup([{ n: 1, title: 'Зуборезчик' }]);
    drain(createCatalogAddressFill(db, { now: () => NOW }));
    const early = createCatalogAddressFill(db, { now: () => NOW + 3_600_000 }).step();
    expect(early.restingMs).toBe(ADDRESS_FILL_REST_MS - 3_600_000);
    expect(early.passFinished).toBe(false);
    const due = createCatalogAddressFill(db, { now: () => NOW + ADDRESS_FILL_REST_MS }).step();
    expect(due.restingMs).toBeUndefined();
  });
});
