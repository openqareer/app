import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { afterEach, describe, expect, it } from 'vitest';
import type { UnifiedVacancy } from '../domain/unifiedVacancy';
import { SqliteVacancyPoolStore, type PoolWriteEvent } from './sqliteVacancyPoolStore';
import { readFreshPitchSkills } from '../routes/vacancyPitchRoutes';
import { clusterVacancies } from './vacancyDeduplicator';

const HOUR = 3_600_000;
const directories: string[] = [];
const stores: SqliteVacancyPoolStore[] = [];

afterEach(() => {
  stores.splice(0).forEach((store) => store.close());
  directories.splice(0).forEach((directory) => rmSync(directory, { recursive: true, force: true }));
});

const ago = (hours: number) => new Date(Date.now() - hours * HOUR).toISOString();

function card(id: string, observedAt: string, over: Partial<UnifiedVacancy> = {}): UnifiedVacancy {
  return {
    id,
    fingerprint: `fp-${id}`,
    title: `Chief ${id}`,
    company: `Company ${id}`,
    description: 'Short',
    requiredSkills: [],
    url: `https://example.test/${id}`,
    provenance: {
      sourceType: 'json_api',
      sourceId: 'src',
      sourceUrl: `https://example.test/${id}`,
      externalId: id,
      observedAt,
    },
    publishedAt: '2026-11-01T10:00:00.000Z',
    status: 'active',
    ...over,
  };
}

function open(rewriteUnchanged = false) {
  const directory = mkdtempSync(join(tmpdir(), 'vacancy-unchanged-'));
  directories.push(directory);
  const path = join(directory, 'pool.db');
  const events: PoolWriteEvent[] = [];
  const store = new SqliteVacancyPoolStore({
    databasePath: path,
    rewriteUnchanged,
    onWrite: (event) => events.push(event),
  });
  stores.push(store);
  const one = <T>(sql: string) => {
    const database = new DatabaseSync(path, { readOnly: true });
    const row = database.prepare(sql).get() as T;
    database.close();
    return row;
  };
  const lastUnchanged = () => events.filter((event) => event.kind === 'slice').at(-1)!.unchanged;
  return { store, one, lastUnchanged };
}

/** Первое чтение и сведение: дальше запись «a» уже известна. */
function seeded(first: UnifiedVacancy, rewriteUnchanged = false) {
  const opened = open(rewriteUnchanged);
  opened.store.replaceSourceSlice('src', [first]);
  opened.store.upsertCluster(clusterVacancies([first])[0]!);
  return opened;
}

const ROW = `SELECT p.stored_at AS storedAt, p.payload AS payload, i.observed_ms AS observedMs,
  c.last_seen_at AS seenAt
  FROM vacancy_pool p JOIN vacancy_pool_index i ON i.id = p.id, catalog_entries c WHERE p.id = 'a'`;
type Row = { storedAt: string; payload: string; observedMs: number; seenAt: string };

describe('B901: неизменившаяся вакансия получает только отметку «видели»', () => {
  it('не переписывает запись и двигает отметки пула и карточки', () => {
    const { store, one, lastUnchanged } = seeded(card('a', ago(20)));
    const before = one<Row>(ROW);
    const seenAt = ago(0);

    store.replaceSourceSlice('src', [card('a', seenAt)]);

    const after = one<Row>(ROW);
    expect(lastUnchanged()).toBe(1);
    expect(after.payload).toBe(before.payload);
    expect(after.storedAt > before.storedAt).toBe(true);
    expect(after.observedMs).toBe(Date.parse(seenAt));
    expect(after.seenAt).toBe(seenAt);
    expect(store.loadVacancies().map((vacancy) => vacancy.id)).toEqual(['a']);
  });

  it('частичное чтение тоже держит запись виденной', async () => {
    const { store, lastUnchanged } = seeded(card('a', ago(20)));
    const seenAt = ago(0);

    await store.mergeSourceSliceAsync('src', [card('a', seenAt)]);
    expect(lastUnchanged()).toBe(1);

    // Полное перечисление закончилось: отмеченная в нём запись не выпадает.
    expect(store.mergeSourceSlice('src', [], ago(1)).dropped).toEqual([]);
  });

  it('пустые навыки чтения не стирают дочитанные и не требуют перезаписи', () => {
    const { store, lastUnchanged } = seeded(card('a', ago(20), { requiredSkills: ['SQL'] }));

    store.replaceSourceSlice('src', [card('a', ago(0))]);

    expect(lastUnchanged()).toBe(1);
    expect(store.getVacancy('a')!.requiredSkills).toEqual(['SQL']);
  });

  it.each<[string, Partial<UnifiedVacancy>]>([
    ['сменила название', { title: 'Chief Other' }],
    ['сменила адрес', { url: 'https://example.test/moved' }],
    ['получила текст', { fullDescription: 'Full text of the posting' }],
  ])('%s — полный путь', (_, over) => {
    const { store, one, lastUnchanged } = seeded(card('a', ago(20)));
    const before = one<Row>(ROW);

    store.replaceSourceSlice('src', [card('a', ago(0), over)]);

    expect(lastUnchanged()).toBe(0);
    expect(one<Row>(ROW).payload).not.toBe(before.payload);
  });

  it('снятая (и скрытая куратором) идёт полным путём и остаётся снятой до решения', () => {
    const { store, lastUnchanged } = seeded(card('a', ago(20)));
    store.markExpired(['a'], ago(10));

    store.replaceSourceSlice('src', [card('a', ago(0))]);

    expect(lastUnchanged()).toBe(0);
    expect(store.expiredAtOf('a')).toBeDefined();
  });

  it('запись без кластера (остановка посреди записи) идёт полным путём', () => {
    const { store, lastUnchanged } = open();
    store.replaceSourceSlice('src', [card('a', ago(20))]);

    store.replaceSourceSlice('src', [card('a', ago(0))]);

    expect(lastUnchanged()).toBe(0);
  });

  it('не переписанную неделю запись переписывает', () => {
    const { store, one, lastUnchanged } = seeded(card('a', ago(8 * 24)));
    const seenAt = ago(0);

    store.replaceSourceSlice('src', [card('a', seenAt)]);

    expect(lastUnchanged()).toBe(0);
    expect(one<Row>(ROW).payload).toContain(seenAt);
  });

  it('откат: с rewriteUnchanged переписывает всё', () => {
    const { store, one, lastUnchanged } = seeded(card('a', ago(20)), true);
    const seenAt = ago(0);

    store.replaceSourceSlice('src', [card('a', seenAt)]);

    expect(lastUnchanged()).toBe(0);
    expect(one<Row>(ROW).payload).toContain(seenAt);
  });

  it('отдаёт сведению только изменившиеся', async () => {
    const { store } = seeded(card('a', ago(20)));
    const chunks: string[][][] = [];

    await store.replaceSourceSliceAsync('src', [card('a', ago(0)), card('b', ago(0))], {
      onChunkWritten: (changed, unchanged) => {
        chunks.push([changed.map((v) => v.id), (unchanged ?? []).map((v) => v.id)]);
      },
    });

    expect(chunks).toEqual([[['b'], ['a']]]);
  });
});

describe('B901: дата «видели» не стареет без перезаписи', () => {
  const cluster = (store: SqliteVacancyPoolStore) => store.getCluster('cluster-a')!;

  it('двигает дату кластера и своего источника', () => {
    const { store } = seeded(card('a', ago(20)));
    const seenAt = ago(0);

    store.replaceSourceSlice('src', [card('a', seenAt)]);

    expect(cluster(store).lastSeenAt).toBe(seenAt);
    expect(cluster(store).sources[0]!.observedAt).toBe(seenAt);
  });

  it('кластер моложе 12 часов не переписывает', () => {
    const first = ago(2);
    const { store } = seeded(card('a', first));

    store.replaceSourceSlice('src', [card('a', ago(0))]);

    expect(cluster(store).lastSeenAt).toBe(first);
  });

  it('перенос текста со старой датой не уводит дату карточки назад', () => {
    const { store, one } = seeded(card('a', ago(20)));
    const stale = cluster(store);
    const seenAt = ago(0);
    store.replaceSourceSlice('src', [card('a', seenAt)]);

    store.retargetClusterText(stale);

    expect(
      one<{ seenAt: string; seenMs: number }>(
        'SELECT last_seen_at AS seenAt, last_seen_ms AS seenMs FROM catalog_entries',
      ),
    ).toEqual({ seenAt, seenMs: Date.parse(seenAt) });
  });

  it('письмо берёт посчитанные требования у давно не менявшейся вакансии', () => {
    const { store } = seeded(card('a', ago(30)));
    const skills = () =>
      readFreshPitchSkills(
        {
          getLatest: () =>
            ({ method: 'model', requirements: [{ skill: 'SQL', label: 'SQL' }] }) as never,
        },
        cluster(store),
        'cluster-a',
        'Full description',
      );
    expect(skills()).toEqual([]);

    store.replaceSourceSlice('src', [card('a', ago(0))]);

    expect(skills()).not.toEqual([]);
  });

  it('срез hh из пула отдаёт настоящую дату чтения', async () => {
    const hh = (observedAt: string) => {
      const base = card('a', observedAt, { publishedAt: ago(48) });
      return { ...base, provenance: { ...base.provenance, sourceId: 'src-hh-search' } };
    };
    const first = hh(ago(20));
    const { store } = open();
    store.replaceSourceSlice('src-hh-search', [first]);
    store.upsertCluster(clusterVacancies([first])[0]!);
    const seenAt = ago(0);
    store.replaceSourceSlice('src-hh-search', [hh(seenAt)]);

    const found = await store.queryStoredHhSampleAsync('chief', 1);

    expect(found[0]?.provenance.observedAt).toBe(seenAt);
  }, 60_000);
});
