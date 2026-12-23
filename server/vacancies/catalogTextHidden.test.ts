import { DatabaseSync } from 'node:sqlite';
import { describe, expect, it } from 'vitest';
import { VACANCY_CATALOG_ENTRIES_TABLE } from '../data/sqliteSchema';
import {
  CATALOG_TEXT_HIDDEN_TABLE_SQL,
  catalogEntriesTotalSql,
  createCatalogTextScan,
  entryHasText,
  hideNoTextMode,
  publicCatalogEntrySql,
  textScanWindowSql,
  unhideCatalogText,
} from './catalogTextHidden';

const TEXT = 'Настоящий текст вакансии от работодателя: обязанности и требования. '.repeat(3);

function database(
  cards: ReadonlyArray<{ id: string; summary?: string; pool?: Record<string, string> | null }>,
) {
  const db = new DatabaseSync(':memory:');
  db.exec(VACANCY_CATALOG_ENTRIES_TABLE);
  db.exec(CATALOG_TEXT_HIDDEN_TABLE_SQL);
  db.exec(
    'CREATE TABLE vacancy_pool (id TEXT PRIMARY KEY, payload TEXT NOT NULL); CREATE TABLE vacancy_pool_text (id TEXT PRIMARY KEY, pack BLOB)',
  );
  cards.forEach((card, index) => {
    db.prepare(
      `INSERT INTO catalog_entries (cluster_id, entry_key, path, title, company, location, is_remote, salary_label, summary,
         skills_json, source_url, source_name, published_at, last_seen_at, source_count, status, place_slug, place_label,
         role_slug, role_label, published_ms, last_seen_ms)
       VALUES (?, ?, ?, 'Supervisor', 'Acme', NULL, 0, NULL, ?, '[]', 'https://x', NULL, 'd', 'd', 1, 'active', NULL, NULL, NULL, NULL, ?, 1)`,
    ).run(
      `cluster-${card.id}`,
      card.id,
      `/vacancies/job/${card.id}`,
      card.summary ?? '',
      1000 - index,
    );
    if (card.pool !== null)
      db.prepare('INSERT INTO vacancy_pool (id, payload) VALUES (?, ?)').run(
        card.id,
        JSON.stringify({ id: card.id, description: '', fullDescription: '', ...(card.pool ?? {}) }),
      );
  });
  return db;
}

const hidden = (db: DatabaseSync) =>
  (
    db.prepare('SELECT cluster_id FROM catalog_text_hidden ORDER BY 1').all() as Array<{
      cluster_id: string;
    }>
  ).map((row) => row.cluster_id);
const visible = (db: DatabaseSync, mode: 'off' | 'count' | 'on') =>
  (
    db
      .prepare(
        `SELECT entry_key FROM catalog_entries WHERE ${publicCatalogEntrySql(mode)} ORDER BY entry_key`,
      )
      .all() as Array<{ entry_key: string }>
  ).map((row) => row.entry_key);

describe('B891: признак «без текста» у карточки каталога', () => {
  it('режимы флага: всё кроме count и on — выключено', () => {
    expect(hideNoTextMode('on')).toBe('on');
    expect(hideNoTextMode('count')).toBe('count');
    for (const value of [undefined, '', 'off', '1', 'true'])
      expect(hideNoTextMode(value)).toBe('off');
  });

  it('текст есть в выжимке, в полном описании или в коротком описании пула; заголовок текстом не считается', () => {
    expect(entryHasText({ title: 'Supervisor', summary: TEXT, full: null, short: null })).toBe(
      true,
    );
    expect(entryHasText({ title: 'Supervisor', summary: '', full: TEXT, short: '' })).toBe(true);
    expect(entryHasText({ title: 'Supervisor', summary: '', full: '', short: TEXT })).toBe(true);
    expect(
      entryHasText({ title: 'Supervisor', summary: 'Supervisor', full: '', short: null }),
    ).toBe(false);
    expect(entryHasText({ title: 'Supervisor', summary: '', full: null, short: null })).toBe(false);
  });

  it('обход скрывает карточки без текста, текст в пуле (hh) считает, и не удаляет данные', () => {
    const db = database([
      { id: 'a', summary: TEXT },
      { id: 'b' },
      { id: 'c', pool: { fullDescription: TEXT } },
      { id: 'd', pool: null },
    ]);
    const step = createCatalogTextScan(db).step();
    expect(step.passFinished).toBe(true);
    expect(hidden(db)).toEqual(['cluster-b', 'cluster-d']);
    expect((db.prepare('SELECT count(*) AS n FROM vacancy_pool').get() as { n: number }).n).toBe(3);
    expect((db.prepare('SELECT count(*) AS n FROM catalog_entries').get() as { n: number }).n).toBe(
      4,
    );
  });

  it('каталог скрывает только в режиме on; в off и count он прежний', () => {
    const db = database([{ id: 'a', summary: TEXT }, { id: 'b' }]);
    createCatalogTextScan(db).step();
    expect(visible(db, 'off')).toEqual(['a', 'b']);
    expect(visible(db, 'count')).toEqual(['a', 'b']);
    expect(visible(db, 'on')).toEqual(['a']);
  });

  it('пришёл текст — карточка возвращается сразу; следующий круг тоже её не прячет', () => {
    const db = database([{ id: 'b' }]);
    createCatalogTextScan(db).step();
    expect(visible(db, 'on')).toEqual([]);
    db.prepare(
      "UPDATE vacancy_pool SET payload = json_set(payload, '$.fullDescription', ?) WHERE id = 'b'",
    ).run(TEXT);
    unhideCatalogText(db, 'b');
    expect(visible(db, 'on')).toEqual(['b']);
    createCatalogTextScan(db).step();
    expect(hidden(db)).toEqual([]);
  });

  it('обход идёт окнами и помнит место', () => {
    const db = database(Array.from({ length: 5 }, (_, i) => ({ id: `x${i}` })));
    const scan = createCatalogTextScan(db, 2);
    expect(scan.step()).toMatchObject({ passFinished: false, scanned: 2 });
    expect(scan.step()).toMatchObject({ passFinished: false, scanned: 4 });
    expect(scan.step()).toMatchObject({ passFinished: true });
    expect(hidden(db)).toHaveLength(5);
  });
});

describe('B891: одно правило «есть текст» для страницы и обхода', () => {
  it('русская сводка даёт текст и там и там', async () => {
    const { catalogCardHasText } = await import('./vacancyCatalogDocument');
    const entry = { title: 'Supervisor', summary: '' } as never;
    expect(catalogCardHasText({ entry, description: '', ruSummary: { text: 'x' } as never })).toBe(
      true,
    );
    expect(entryHasText({ title: 'Supervisor', summary: '', full: '', short: '', ru: 1 })).toBe(
      true,
    );
  });

  it('карточке с текстом в выжимке пул не читают: порченая запись пула не роняет шаг', () => {
    const db = database([
      { id: 'a', summary: TEXT, pool: null },
      { id: 'b', summary: '', pool: {} },
    ]);
    db.prepare('INSERT INTO vacancy_pool (id, payload) VALUES (?, ?)').run('a', 'не json');
    const step = createCatalogTextScan(db).step();
    expect(step.scanned).toBe(2);
    expect(hidden(db)).toEqual(['cluster-b']);
  });

  it('шаг ограничен по времени и продолжается с места остановки; итог тот же', () => {
    const cards = Array.from({ length: 7 }, (_, index) => ({
      id: `c${index}`,
      pool: index % 2 ? { fullDescription: TEXT } : ({} as Record<string, string>),
    }));
    const reference = database(cards);
    createCatalogTextScan(reference, 100).step();
    const db = database(cards);
    let clock = 0;
    const scan = createCatalogTextScan(db, 100, { budgetMs: 10, now: () => (clock += 6) });
    const first = scan.step();
    expect(first.scanned).toBeGreaterThan(0);
    expect(first.scanned).toBeLessThan(7);
    expect(first.passFinished).toBe(false);
    let guard = 0;
    while (guard++ < 20 && !scan.step().passFinished);
    expect(hidden(db)).toEqual(hidden(reference));
  });

  it('любая комбинация входов даёт один ответ', async () => {
    const { catalogCardHasText } = await import('./vacancyCatalogDocument');
    for (const description of ['', 'Supervisor', TEXT]) {
      for (const summary of ['', TEXT]) {
        for (const ru of [false, true]) {
          const page = catalogCardHasText({
            entry: { title: 'Supervisor', summary } as never,
            description,
            ruSummary: ru ? ({ text: 'x' } as never) : undefined,
          });
          const scan = entryHasText({
            title: 'Supervisor',
            summary,
            full: description,
            short: '',
            ru: ru ? 1 : 0,
          });
          expect(scan, JSON.stringify({ description, summary, ru })).toBe(page);
        }
      }
    }
  });

  it('скрытая карточка с готовой сводкой остаётся в каталоге', () => {
    const db = database([{ id: 'r' }]);
    db.exec(
      "CREATE TABLE IF NOT EXISTS catalog_ru_summaries (cluster_id TEXT PRIMARY KEY, text_hash TEXT NOT NULL DEFAULT '', version INTEGER NOT NULL, status TEXT NOT NULL, summary_json TEXT, model TEXT, attempts INTEGER NOT NULL DEFAULT 0, next_attempt_ms INTEGER NOT NULL DEFAULT 0, checked_ms INTEGER NOT NULL DEFAULT 0, updated_at TEXT NOT NULL DEFAULT '')",
    );
    return import('../seo/catalogRuSummary').then(({ CATALOG_RU_SUMMARY_VERSION }) => {
      db.prepare(
        "INSERT INTO catalog_ru_summaries (cluster_id, version, status) VALUES ('cluster-r', ?, 'ready')",
      ).run(CATALOG_RU_SUMMARY_VERSION);
      createCatalogTextScan(db).step();
      expect(hidden(db)).toEqual([]);
    });
  });

  it('общий счёт при on: всего минус скрытые активные, неактивные строки не считаются', () => {
    const db = database([{ id: 'a', summary: TEXT }, { id: 'b' }, { id: 'c' }]);
    createCatalogTextScan(db).step();
    db.prepare("UPDATE catalog_entries SET status = 'archived' WHERE entry_key = 'c'").run();
    const total = (mode: 'off' | 'on') =>
      (db.prepare(catalogEntriesTotalSql(mode)).get() as { n: number }).n;
    expect(total('off')).toBe(2);
    expect(total('on')).toBe(1);
  });

  it('the hidden row goes away with the card on any delete path', () => {
    const db = database([{ id: 'a' }, { id: 'b' }]);
    db.exec("INSERT INTO catalog_text_hidden VALUES ('cluster-a'), ('cluster-b')");
    db.prepare('DELETE FROM catalog_entries WHERE cluster_id = ?').run('cluster-a');
    const left = db.prepare('SELECT cluster_id FROM catalog_text_hidden').all();
    expect(left).toEqual([{ cluster_id: 'cluster-b' }]);
  });
});

describe('B901: окно обхода скрытия', () => {
  it('идёт по rowid, а не сортирует все открытые карточки по индексу статуса', () => {
    const db = database([]);
    const plan = (
      db.prepare(`EXPLAIN QUERY PLAN ${textScanWindowSql('0')}`).all(0, 500) as Array<{
        detail: string;
      }>
    )
      .map((row) => row.detail)
      .join('\n');
    expect(plan).toContain('INTEGER PRIMARY KEY (rowid>?)');
    expect(plan).not.toContain('TEMP B-TREE');
  });
});

describe('B901: шаг обхода берёт окна подряд, пока не вышло время', () => {
  const cards = [1, 2, 3, 4, 5].map((n) => ({ id: String(n), summary: TEXT }));

  it('за один вызов проходит все окна, если время есть', () => {
    const scan = createCatalogTextScan(database(cards), 2, { budgetMs: 100, now: () => 0 });
    expect(scan.run()).toMatchObject({ passFinished: true });
  });

  it('время вышло — останавливается после начатого окна', () => {
    let clock = 0;
    const scan = createCatalogTextScan(database(cards), 2, {
      budgetMs: 10,
      now: () => (clock += 4),
    });
    const tally = scan.run();
    expect(tally.passFinished).toBe(false);
    expect(tally.scanned).toBeGreaterThan(0);
    expect(tally.scanned).toBeLessThan(5);
  });
});
