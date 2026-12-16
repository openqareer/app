import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import type { UnifiedVacancy } from '../domain/unifiedVacancy';
import { isHhCutText } from './hhStubText';
import { MemoryVacancyPoolStore } from './memoryVacancyPoolStore';
import { SqliteVacancyPoolStore } from './sqliteVacancyPoolStore';

const HH = 'src-hh-search';
const INTRO = 'Группа компаний расширяет отдел и приглашает ведущего инженера. '.repeat(6).trim();
/** Так текст обрывал разбор до 25.11: на заголовке раздела, записанном отдельным `div`. */
const CUT = `${INTRO}\n\nМы гарантируем:`;
const directories: string[] = [];
const stores: SqliteVacancyPoolStore[] = [];

afterEach(() => {
  stores.splice(0).forEach((store) => store.close());
  directories.splice(0).forEach((directory) => rmSync(directory, { recursive: true, force: true }));
});

function hh(n: number, over: Partial<UnifiedVacancy> = {}): UnifiedVacancy {
  const id = `${HH}:${n}`;
  const url = `https://hh.ru/vacancy/${n}`;
  const at = new Date(Date.now() - 86_400_000).toISOString();
  return {
    id,
    fingerprint: id,
    title: `Инженер ${n}`,
    company: 'Компания',
    location: 'Москва',
    description: '',
    requiredSkills: [],
    url,
    provenance: { sourceType: 'hh_search', sourceId: HH, sourceUrl: url, observedAt: at },
    publishedAt: at,
    status: 'active',
    ...over,
  };
}

function sqliteStore(): SqliteVacancyPoolStore {
  const directory = mkdtempSync(join(tmpdir(), 'hh-cut-'));
  directories.push(directory);
  const store = new SqliteVacancyPoolStore({ databasePath: join(directory, 'pool.db') });
  stores.push(store);
  return store;
}

function walk(store: SqliteVacancyPoolStore | MemoryVacancyPoolStore): string[] {
  const seen: string[] = [];
  let cursor: string | undefined;
  for (let turn = 0; turn < 10; turn += 1) {
    const page = store.loadHhTextCandidates(cursor, 20);
    seen.push(...page.ids);
    cursor = page.cursor;
    if (cursor === undefined) break;
  }
  return seen.sort();
}

describe('B872: обрезанный текст hh читается ещё раз', () => {
  const cut = [
    CUT,
    `${INTRO}\n\nУсловия:\n-\n-`,
    `${INTRO}\n\nЧем предстоит заниматься`,
    'Функциональные обязанности:',
  ];
  const whole = [
    INTRO,
    `${INTRO}\n\nМы гарантируем:\n- оформление по ТК`,
    `${INTRO}\n\nСсылка на вакансию в банке вакансий на gsz.gov.\u2063by:`,
    `${INTRO}\nОбсудим на встрече условия`,
  ];

  it('обрыв на заголовке раздела узнаётся, целый текст — нет', () => {
    expect(cut.filter((text) => !isHhCutText(text))).toEqual([]);
    expect([...whole, ''].filter((text) => isHhCutText(text))).toEqual([]);
  });

  it('условие в базе отбирает те же тексты, что и правило', () => {
    const store = sqliteStore();
    store.mergeSourceSlice(
      HH,
      [...cut, ...whole].map((fullDescription, index) => hh(index + 1, { fullDescription })),
    );

    expect(walk(store)).toEqual(cut.map((_text, index) => `${HH}:${index + 1}`).sort());
  });

  it.each([
    ['база', sqliteStore],
    ['память', () => new MemoryVacancyPoolStore()],
  ])('обход берёт непрочитанный обрывок и не берёт отмеченный: %s', (_name, open) => {
    const store = open();
    store.mergeSourceSlice(HH, [
      hh(1, { fullDescription: CUT }),
      hh(2, { fullDescription: CUT, descriptionShort: true }),
      hh(3, { fullDescription: `${INTRO}\n\nМы гарантируем:\n- оформление по ТК` }),
      hh(4, { fullDescription: `${INTRO}\n\nЧем предстоит заниматься` }),
    ]);

    expect(walk(store)).toEqual([`${HH}:1`, `${HH}:4`]);
  });
});
