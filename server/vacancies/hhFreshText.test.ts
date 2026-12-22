import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import type { UnifiedVacancy } from '../domain/unifiedVacancy';
import { HhCatalogTextBackfill } from './hhCatalogText';
import { MemoryVacancyPoolStore } from './memoryVacancyPoolStore';
import { SqliteVacancyPoolStore } from './sqliteVacancyPoolStore';

const HH = 'src-hh-search';
const directories: string[] = [];
const stores: SqliteVacancyPoolStore[] = [];

afterEach(() => {
  stores.splice(0).forEach((store) => store.close());
  directories.splice(0).forEach((directory) => rmSync(directory, { recursive: true, force: true }));
});

function openSqlite(): SqliteVacancyPoolStore {
  const directory = mkdtempSync(join(tmpdir(), 'hh-fresh-text-'));
  directories.push(directory);
  const store = new SqliteVacancyPoolStore({ databasePath: join(directory, 'pool.db') });
  stores.push(store);
  return store;
}

function card(n: number, patch: Partial<UnifiedVacancy> = {}, sourceId = HH): UnifiedVacancy {
  const id = `${sourceId}:${n}`;
  const at = new Date(Date.now() - n * 60_000).toISOString();
  return {
    id,
    fingerprint: id,
    title: `Аналитик ${n}`,
    company: 'Компания',
    location: 'Москва',
    description: '',
    requiredSkills: [],
    url: `https://hh.ru/vacancy/${n}`,
    provenance: { sourceType: 'hh_search', sourceId, sourceUrl: 'https://hh.ru', observedAt: at },
    publishedAt: at,
    status: 'active',
    ...patch,
  };
}

const TEXT = 'Строим аналитику на Python и SQL. '.repeat(20);

describe.each([
  ['sqlite', () => openSqlite()],
  ['memory', () => new MemoryVacancyPoolStore()],
] as const)('B886: новая карточка hh дочитывается первой (%s)', (_, open) => {
  it('пачка поиска без текста сразу стоит в голове очереди', () => {
    const store = open();
    store.mergeSourceSlice(HH, [card(1), card(2)]);
    expect(store.peekHhTextPriority(10).sort()).toEqual([`${HH}:1`, `${HH}:2`]);
  });

  it('виденная раньше, пришедшая с текстом и чужая площадка в голову не встают', () => {
    const store = open();
    store.mergeSourceSlice(HH, [card(1)]);
    store.dropHhTextPriority([`${HH}:1`]);
    store.mergeSourceSlice(HH, [card(1), card(2, { fullDescription: TEXT })]);
    store.mergeSourceSlice('src-other', [card(3, {}, 'src-other')]);
    expect(store.peekHhTextPriority(10)).toEqual([]);
  });

  it('открытая человеком и подборка идут раньше свежих', () => {
    const store = open();
    store.mergeSourceSlice(HH, [card(1), card(2), card(3)]);
    store.requestHhTextPriority([`${HH}:3`], -1);
    store.requestHhTextPriority([`${HH}:2`], 4_999);
    expect(store.peekHhTextPriority(10)).toEqual([`${HH}:3`, `${HH}:2`, `${HH}:1`]);
  });
});

it('B886: такт берёт свежую раньше ролей и общего обхода', async () => {
  const store = openSqlite();
  await store.mergeSourceSliceAsync(HH, [card(1)]);
  const asked: string[] = [];
  const backfill = new HhCatalogTextBackfill({
    perTick: 3,
    engine: {
      hhTextReady: () => true,
      peekPriority: (limit) => store.peekHhTextPriority(limit),
      dropPriority: (ids) => store.dropHhTextPriority(ids),
      loadRoleCandidates: () => ({ ids: ['role'], position: 'p' }),
      loadHhTextCandidates: () => ({ ids: ['old'] }),
      loadVacancyDescription: async (id) => {
        asked.push(id);
        return { status: 'failed', unavailable: true };
      },
    },
  });
  await backfill.step();
  expect(asked).toEqual([`${HH}:1`, 'role', 'old']);
  // Спрошена один раз: дальше повтор по общему порядку, голову она не держит.
  expect(store.peekHhTextPriority(10)).toEqual([]);
});
