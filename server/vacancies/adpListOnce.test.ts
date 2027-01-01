import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { UnifiedVacancy, VacancySourceConfig } from '../domain/unifiedVacancy';
import {
  ADP_LIST_ONCE_APPROVED,
  ADP_LIST_ONCE_ALLOWED,
  ADP_LIST_ONCE_CHECKED_MS,
  AdpListOnce,
  adpListOnceMode,
  listRefusal,
  scheduleAdpListOnce,
  type AdpListItem,
  type AdpListOnceMode,
  type AdpListOnceOptions,
} from './adpListOnce';
import { createEmptiedCardCloser } from './closeEmptiedCards';
import { PEOPLE_REFERENCES } from './expiredPurgeReferences';
import { MultiSourceVacancyEngine } from './multiSourceVacancyEngine';
import { SqliteVacancyPoolStore } from './sqliteVacancyPoolStore';

const ACME = 'ats-adpmyjobs-acme';
const BETA = 'ats-adpmyjobs-beta';
const FEED = 'src-fh-adpmyjobs-acme';
const OTHER = 'ats-lever-acme';
/** Часы теста заданы: доску читают раньше снятия, от времени машины исход не зависит. */
const SEEN = ADP_LIST_ONCE_CHECKED_MS - 60 * 60_000;
const NOW = ADP_LIST_ONCE_CHECKED_MS + 60 * 60_000;
/** Чтение доски уже после снятия. */
const LATER = NOW + 60 * 60_000;

const closers: Array<() => void> = [];
afterEach(() => {
  vi.unstubAllEnvs();
  for (const close of closers.splice(0).reverse()) close();
});

const source = (id: string): VacancySourceConfig =>
  ({
    id,
    name: id,
    type: 'json_api',
    enabled: true,
    targetUrl: `https://boards.example.com/${id}`,
    refreshIntervalMinutes: 60,
    itemsFoundTotal: 0,
    itemsActiveTotal: 0,
  }) as VacancySourceConfig;

/** Записи с одним ключом сходятся в одну карточку: название, компания и текст общие. */
function vacancy(sourceId: string, key: string): UnifiedVacancy {
  // Адрес у копии из ленты тот же, что у записи доски: отцеплять можно только по паре источника.
  const url = `https://myjobs.adp.com/acme/cx/job/${key}`;
  const now = new Date().toISOString();
  return {
    id: `${sourceId}:${key}`,
    fingerprint: `acme:${key}`,
    title: `Backend Engineer ${key}`,
    company: 'Acme Robotics',
    description: 'Go, Kubernetes, distributed systems',
    requiredSkills: ['Go'],
    url,
    provenance: {
      sourceType: 'json_api',
      sourceId,
      externalId: key,
      sourceUrl: url,
      observedAt: now,
    },
    publishedAt: now,
    status: 'active',
  };
}

const item = (sourceId: string, key: string): AdpListItem => [
  `${sourceId}:${key}`,
  sourceId.replace(/^(ats|src-fh)-adpmyjobs-/u, ''),
  key,
];

async function world(boards: Readonly<Record<string, string[]>>) {
  const directory = mkdtempSync(join(tmpdir(), 'oq-adp-once-'));
  const pool = new SqliteVacancyPoolStore({ databasePath: join(directory, 'main.db') });
  closers.push(() => rmSync(directory, { recursive: true, force: true }));
  closers.push(() => pool.close());
  const listed = new Map(Object.entries(boards));
  const engine = new MultiSourceVacancyEngine({
    sources: Object.keys(boards).map(source),
    pool,
    fetcher: async (one: VacancySourceConfig) =>
      (listed.get(one.id) ?? []).map((key) => vacancy(one.id, key)),
    linkProbe: async () => ({ status: 200 }),
    recluster: { mode: 'keyed', batchSize: 10 },
  });
  for (const board of Object.keys(boards)) await engine.syncSource(board);
  const database = pool.transactionDatabase();
  database.exec('CREATE TABLE IF NOT EXISTS applications (cluster_id TEXT, stage TEXT)');
  for (const [table, column] of PEOPLE_REFERENCES) {
    database.exec(`CREATE TABLE IF NOT EXISTS ${table} (${column} TEXT)`);
  }
  database.exec(
    `CREATE TABLE IF NOT EXISTS cluster_keys_backfill_state (id INTEGER PRIMARY KEY, completed INTEGER);
     INSERT OR REPLACE INTO cluster_keys_backfill_state (id, completed) VALUES (1, 1)`,
  );
  const all = <T>(sql: string, ...values: string[]) => database.prepare(sql).all(...values) as T[];
  const closeAll = () => {
    const closer = createEmptiedCardCloser(database, pool);
    const outcomes: string[] = [];
    for (let outcome = closer.step(); outcome !== 'idle'; outcome = closer.step())
      outcomes.push(outcome);
    return outcomes;
  };
  const expired = () =>
    all<{ id: string }>('SELECT id FROM vacancy_pool WHERE expired_at IS NOT NULL ORDER BY id').map(
      (row) => row.id,
    );
  const cards = () =>
    all<{ id: string; json: string }>(
      'SELECT id, cluster_json AS json FROM vacancy_clusters ORDER BY id',
    ).map((row) => ({
      id: row.id,
      sources: (JSON.parse(row.json) as { sources: { sourceId: string }[] }).sources
        .map((one) => one.sourceId)
        .sort(),
    }));
  const job = (
    mode: AdpListOnceMode,
    approved: readonly AdpListItem[],
    over: Partial<AdpListOnceOptions> = {},
  ) =>
    new AdpListOnce({
      database,
      mode,
      approved,
      allowed: approved,
      expected: approved.length,
      now: () => NOW,
      emptiedCardsOff: false,
      peopleElsewhere: false,
      pool,
      engine,
      ...over,
    });
  return { pool, engine, database, listed, all, closeAll, expired, cards, job };
}

describe('списки и ключ', () => {
  const digest = (name: string) =>
    createHash('sha256')
      .update(readFileSync(new URL(`./adpListOnce/${name}.json`, import.meta.url)))
      .digest('hex')
      .slice(0, 12);

  it('в коде ровно те файлы, что проверены', () => {
    expect([digest('allowed'), digest('approved')]).toEqual(['aab7ccd3b220', '560fcdd53b32']);
    expect([ADP_LIST_ONCE_ALLOWED.length, ADP_LIST_ONCE_APPROVED.length]).toEqual([363, 350]);
    expect(listRefusal(ADP_LIST_ONCE_APPROVED, ADP_LIST_ONCE_ALLOWED, 350)).toBeUndefined();
  });

  it('не ровно столько или чужая строка — отказ', () => {
    const allowed = [item(ACME, '1'), item(ACME, '2')];
    expect(listRefusal(allowed.slice(0, 1), allowed, 2)).toBe('list_size');
    expect(listRefusal([allowed[0]!, item(ACME, '3')], allowed, 2)).toBe('list_foreign');
    expect(listRefusal([allowed[0]!, allowed[0]!], allowed, 2)).toBe('list_foreign');
    expect(listRefusal([allowed[0]!, [allowed[1]![0], 'acme', '9']], allowed, 2)).toBe(
      'list_foreign',
    );
  });

  it('пусто и неизвестное значение выключают', () => {
    expect([undefined, '', 'yes', 'off', 'count', 'on', 'undo'].map(adpListOnceMode)).toEqual([
      'off',
      'off',
      'off',
      'off',
      'count',
      'on',
      'undo',
    ]);
  });
});

describe('разовое снятие по списку', () => {
  /** `1` — одна на двух досках, `2` — только на acme, `3` — есть копия из ленты вне списка. */
  const BOARDS = { [ACME]: ['1', '2', '3'], [OTHER]: ['1'], [FEED]: ['3'] };
  const LIST = [item(ACME, '1'), item(ACME, '2'), item(ACME, '3')];

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'], now: SEEN });
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  async function prepared() {
    const site = await world(BOARDS);
    const cardOf = (id: string) =>
      site.all<{ cluster_id: string }>(
        "SELECT cluster_id FROM vacancy_cluster_keys WHERE kind = 'member' AND key = ?",
        id,
      )[0]!.cluster_id;
    const saved = site.database.prepare('INSERT INTO applications VALUES (?, ?)');
    saved.run(cardOf(`${ACME}:2`), 'saved');
    saved.run(cardOf(`${ACME}:1`), 'applied');
    return { ...site, cardOf };
  }

  it('count считает и ничего не пишет', async () => {
    const site = await prepared();

    const report = site.job('count', LIST).step();

    expect(report).toMatchObject({
      mode: 'count',
      wouldRemove: 3,
      numbers: 3,
      wouldDetach: 2,
      cardsEmptied: 1,
      cardsKeptByCopy: 1,
      peopleLinked: 2,
    });
    expect(site.expired()).toEqual([]);
    expect(site.all("SELECT name FROM sqlite_master WHERE name = 'adp_once_removed'")).toEqual([]);
  });

  it('count без базы людей пишет null, а не ноль', async () => {
    const site = await prepared();

    const report = site.job('count', LIST, { peopleElsewhere: true }).step();

    expect(report).toMatchObject({ peopleLinked: null, peopleReason: 'people_elsewhere' });
  });

  it('ссылка прямо на вакансию и через карточку с другим номером', async () => {
    const site = await world({ [OTHER]: ['1'], [ACME]: ['1', '2'] });
    const card = site.all<{ id: string }>(
      "SELECT cluster_id AS id FROM vacancy_cluster_keys WHERE kind = 'member' AND key = ?",
      `${ACME}:1`,
    )[0]!.id;
    expect(card).not.toContain(ACME);
    const list = [item(ACME, '1'), item(ACME, '2')];
    const linked = () => site.job('count', list).step().peopleLinked;
    expect(linked()).toBe(0);

    site.database.prepare('INSERT INTO manual_apply_queue VALUES (?)').run(`${ACME}:2`);
    expect(linked()).toBe(1);

    site.database.prepare('INSERT INTO applications VALUES (?, ?)').run(card, 'saved');
    expect(linked()).toBe(2);
  });

  it('вопрос о людях идёт порциями не больше ста записей', async () => {
    const keys = Array.from({ length: 101 }, (_, index) => String(index));
    const site = await world({ [ACME]: keys });
    const job = site.job(
      'count',
      keys.map((key) => item(ACME, key)),
    );

    expect(job.step()).toEqual({ mode: 'count', left: 1 });
    expect(job.step()).toMatchObject({ wouldRemove: 101, peopleLinked: 0 });
  });

  it.each<[string, Partial<AdpListOnceOptions>]>([
    ['list_size', { expected: 4 }],
    ['stale', { now: () => ADP_LIST_ONCE_CHECKED_MS + 24 * 60 * 60_000 + 1 }],
    ['emptied_off', { emptiedCardsOff: true }],
  ])('on отказывает целиком: %s', async (stopped, over) => {
    const site = await prepared();

    const report = site.job('on', LIST, over).step();

    expect(report).toMatchObject({ stopped });
    expect(site.expired()).toEqual([]);
  });

  it('on снимает, отцепляет только при живом участнике, пустую оставляет очереди', async () => {
    const site = await prepared();
    const untouched = site.cardOf(`${ACME}:2`);

    const report = site.job('on', LIST).step();

    expect(report).toMatchObject({ removed: 3, detached: 2 });
    expect(site.expired()).toEqual(LIST.map(([id]) => id));
    expect(site.cards().find((card) => card.id === site.cardOf(`${OTHER}:1`))?.sources).toEqual([
      OTHER,
    ]);
    expect(site.cards().find((card) => card.id === site.cardOf(`${FEED}:3`))?.sources).toEqual([
      FEED,
    ]);
    expect(site.closeAll().sort()).toEqual(['closed', 'kept', 'kept']);
    expect(site.cards().map((card) => card.id)).not.toContain(untouched);
    expect(site.cards()).toHaveLength(2);
    expect(site.all('SELECT * FROM vacancy_confirmed_gone')).toEqual([]);
    expect(site.all('SELECT * FROM catalog_archive_cards')).toHaveLength(1);
    expect(site.all('SELECT * FROM applications')).toHaveLength(2);
  });

  it('повторный запуск ничего не снимает дважды', async () => {
    const site = await prepared();
    site.job('on', LIST).step();

    expect(site.job('on', LIST).step()).toMatchObject({ removed: 0, detached: 0 });
  });

  it('остановка между снятием и отцеплением доделывается', async () => {
    const site = await prepared();
    const broken = site.job('on', LIST, {
      engine: {
        keyedReclustering: true,
        detachExpired: () => {
          throw new Error('остановка');
        },
        reopenFalselyGone: (ids) => site.engine.reopenFalselyGone(ids),
      },
    });
    expect(() => broken.step()).toThrow('остановка');

    expect(site.job('on', LIST).step()).toMatchObject({ removed: 0, detached: 2 });
  });

  it('пустые карточки не из списка не трогает', async () => {
    const site = await world({ [ACME]: ['1', '9'] });
    site.database
      .prepare('UPDATE vacancy_pool_index SET expired = 1 WHERE id = ?')
      .run(`${ACME}:9`);

    site.job('on', [item(ACME, '1')]).step();
    site.closeAll();

    expect(site.cards()).toHaveLength(1);
    expect(site.cards()[0]!.sources).toEqual([ACME]);
  });

  it('следующее чтение без номера не открывает и не прицепляет', async () => {
    const site = await prepared();
    site.job('on', LIST).step();
    site.closeAll();
    const before = site.cards();

    vi.setSystemTime(LATER);
    site.listed.set(ACME, []);
    await site.engine.syncSource(ACME);

    expect(site.expired()).toEqual(LIST.map(([id]) => id));
    expect(site.cards()).toEqual(before);
  });

  it('чтение без номера после снятия не сдвигает «видели», карточка закрывается', async () => {
    vi.stubEnv('OPENQAREER_ADP_LIST_REMOVAL', 'off');
    const site = await prepared();
    const card = site.cardOf(`${ACME}:2`);
    const seen = () =>
      site.all<{ observed_ms: number }>(
        'SELECT observed_ms FROM vacancy_pool_index WHERE id = ?',
        `${ACME}:2`,
      )[0]!.observed_ms;
    expect(seen()).toBe(SEEN);
    site.job('on', LIST).step();

    vi.setSystemTime(LATER);
    site.listed.set(ACME, ['1', '3']);
    await site.engine.syncSource(ACME);

    expect(seen()).toBe(SEEN);
    site.closeAll();
    expect(site.cards().map((one) => one.id)).not.toContain(card);
  });

  it('номер снова в списке — открывается и возвращается в каталог', async () => {
    const site = await prepared();
    site.job('on', LIST).step();
    site.closeAll();

    vi.setSystemTime(LATER);
    await site.engine.syncSource(ACME);

    expect(site.expired()).toEqual([]);
    expect(site.cards()).toHaveLength(3);
    expect(site.all('SELECT * FROM catalog_entries')).toHaveLength(3);
  });

  it('undo возвращает своё: прежний адрес и связь с сохранённой и откликом', async () => {
    const site = await prepared();
    const addresses = () =>
      site.all('SELECT * FROM catalog_entries ORDER BY cluster_id').map((row) => {
        const { cluster_id, entry_key } = row as { cluster_id: string; entry_key: string };
        return { cluster_id, entry_key };
      });
    const before = addresses();
    site.job('on', LIST).step();
    site.closeAll();

    const report = site.job('undo', LIST).step();

    expect(report).toMatchObject({ restored: 3 });
    expect(site.expired()).toEqual([]);
    expect(addresses()).toEqual(before);
    expect(
      site.all('SELECT * FROM applications a JOIN vacancy_clusters c ON c.id = a.cluster_id'),
    ).toHaveLength(2);
    expect(site.all('SELECT * FROM vacancy_confirmed_gone')).toEqual([]);
  });

  it('undo не возвращает снятую позже другим путём и скрытую куратором', async () => {
    const site = await prepared();
    site.job('on', LIST).step();
    site.database
      .prepare('UPDATE vacancy_pool SET expired_at = ? WHERE id = ?')
      .run('2027-01-03T00:00:00.000Z', `${ACME}:1`);
    site.database.exec(
      `CREATE TABLE IF NOT EXISTS vacancy_hidden (vacancy_id TEXT PRIMARY KEY, company_key TEXT,
         source_id TEXT, hidden_at INTEGER)`,
    );
    site.database
      .prepare("INSERT INTO vacancy_hidden VALUES (?, 'acme', ?, 1)")
      .run(`${ACME}:2`, ACME);

    const report = site.job('undo', LIST).step();

    expect(report).toMatchObject({ restored: 1 });
    expect(site.expired()).toEqual([`${ACME}:1`, `${ACME}:2`]);
  });

  it('чужая доска с тем же номером не снимается', async () => {
    const site = await world({ [ACME]: ['1'], [BETA]: ['5'] });

    site.job('on', [item(ACME, '1')]).step();

    expect(site.expired()).toEqual([`${ACME}:1`]);
  });
});

describe('расписание', () => {
  function run(database: object) {
    vi.useFakeTimers();
    const errors: string[] = [];
    const stop = scheduleAdpListOnce(
      database as never,
      { pool: {} as never, engine: {} as never },
      { info: () => undefined, error: (_context, message) => errors.push(message) },
      { peopleElsewhere: false, env: { OPENQAREER_ADP_LIST_ONCE: 'count' } },
    );
    vi.advanceTimersByTime(10 * 60_000);
    stop();
    vi.useRealTimers();
    return errors;
  }
  const broken = () => {
    throw new Error('сломано');
  };

  it('после пяти неудач подряд останавливается', () => {
    const errors = run({ isOpen: true, location: () => null, prepare: broken, exec: broken });

    expect(errors).toEqual([
      ...Array.from({ length: 5 }, () => 'adp-list-once-failed'),
      'adp-list-once-stopped',
    ]);
  });

  it('закрытая база неудачей не считается', () => {
    const errors = run({ isOpen: false, location: () => null, prepare: broken, exec: broken });

    expect(errors.length).toBeGreaterThan(5);
    expect(errors).not.toContain('adp-list-once-stopped');
  });
});
