import { DatabaseSync } from 'node:sqlite';
import { beforeEach, describe, expect, it } from 'vitest';
import {
  MIGRATION_35,
  VACANCY_CLUSTER_INPUT_TABLE,
  VACANCY_POOL_INDEX_TABLE,
} from '../data/sqliteSchema';
import type { UnifiedVacancy } from '../domain/unifiedVacancy';
import { packMatchRow, readMatchRow } from './matchRowCodec';
import { ensureMatchFacts } from './matchFactsTable';
import {
  matchField,
  matchPayload,
  matchSource,
  matchUrl,
  parseMatchPayload,
} from './matchRowTable';
import { createMatchRowMove } from './matchRowMove';
import { matchRowWriter } from './matchRowWriter';
import { buildSemanticMatchQuery, type SemanticMatchQueryInput } from './semanticMatchQuery';

const vacancy = (n: number, over: Partial<UnifiedVacancy> = {}): UnifiedVacancy => ({
  id: `src-a:${n}x`,
  fingerprint: `src-a:${n}x`,
  title: `Инженер "${n}"`,
  company: 'ООО Ромашка',
  description: 'Первая строка\nвторая',
  requiredSkills: ['SQL'],
  url: `https://jobs.example/${n}x/apply`,
  provenance: {
    sourceType: 'json_api',
    sourceId: 'src-a',
    sourceName: 'Ромашка',
    sourceUrl: `https://jobs.example/${n}x/apply`,
    externalId: `${n}x`,
    observedAt: '2026-12-17T15:08:30.678Z',
  },
  publishedAt: '2026-12-01T00:00:00.000Z',
  status: 'active',
  ...over,
});

const VARIANTS: Partial<UnifiedVacancy>[] = [
  {},
  { location: 'Москва', isRemote: true, remoteScope: 'RU,EU' },
  { location: '', isRemote: false, textKey: 'c0229f19df8cefc2bec463693befcfe4' },
  { textKey: 'не отпечаток' },
  { salary: { from: 100, to: 200, currency: 'RUR', period: 'month' }, employerId: '77' },
  { employerIsPerson: true, employerSite: 'x.ru', status: 'archived' },
  { publishedAt: '2026-12-01', fingerprint: 'другой отпечаток' },
  { url: 'https://другая.ссылка/1' },
  { provenance: { sourceType: 'direct', sourceId: 'чужой', sourceUrl: 'u', observedAt: '' } },
];

describe('короткая строка подбора (B878)', () => {
  it.each(VARIANTS.map((over, n) => [n, over] as const))(
    'вариант %i читается без потерь',
    (n, over) => {
      const source = vacancy(n, over);
      expect(readMatchRow(source.id, packMatchRow(source.id, source))).toEqual(source);
    },
  );

  it.each(['src-a:1\nx', 'src-a:1\0x', '{src-a:1x'])('id %j хранится обычным JSON', (id) => {
    const source = vacancy(1, { id, fingerprint: id });
    expect(packMatchRow(id, source)).toBe(JSON.stringify(source));
  });

  it('обычная запись занимает вдвое меньше места', () => {
    const source = vacancy(1, { location: 'Москва' });
    const pack = packMatchRow(source.id, source);
    expect(pack.startsWith('[')).toBe(true);
    expect(pack.length).toBeLessThan(JSON.stringify(source).length * 0.6);
  });
});

describe('две таблицы проекций (B878)', () => {
  let database: DatabaseSync;
  beforeEach(() => {
    database = new DatabaseSync(':memory:');
    database.exec(MIGRATION_35 + VACANCY_POOL_INDEX_TABLE + VACANCY_CLUSTER_INPUT_TABLE);
  });
  const putOld = (v: UnifiedVacancy) =>
    database
      .prepare(
        `INSERT INTO vacancy_cluster_input VALUES (?, ?)
         ON CONFLICT(id) DO UPDATE SET cluster_json = excluded.cluster_json`,
      )
      .run(v.id, JSON.stringify(v));
  const dropOld = () => {
    database.exec('DELETE FROM vacancy_cluster_input');
  };
  const ids = (table: string) =>
    database
      .prepare(`SELECT id FROM ${table} ORDER BY id`)
      .all()
      .map((row) => row.id);
  const read = (id: string) => {
    const { payload } = database.prepare(`SELECT ${matchPayload('?1')} AS payload`).get(id) as {
      payload: string | null;
    };
    return payload === null ? undefined : parseMatchPayload(payload);
  };

  /** Триггеры прошлого выпуска: после отката и возврата они снова в базе. */
  const oldTriggers = () =>
    database.exec(`CREATE TRIGGER vacancy_match_row_stale_delete
      AFTER DELETE ON vacancy_cluster_input
      BEGIN DELETE FROM vacancy_match_row WHERE id = OLD.id; END;`);

  it.each([false, true])('запись убирает прежнюю строку, триггеры прошлого выпуска: %s', (old) => {
    if (old) oldTriggers();
    putOld(vacancy(1));
    const write = matchRowWriter(database);
    write('src-a:1x', vacancy(1, { title: 'Свежее' }));
    write('src-a:2x', vacancy(2));
    write('src-a:2x', vacancy(2, { title: 'Дважды' }));
    expect(ids('vacancy_match_row')).toEqual(['src-a:1x', 'src-a:2x']);
    expect(ids('vacancy_cluster_input')).toEqual([]);
    expect(read('src-a:1x')).toEqual(vacancy(1, { title: 'Свежее' }));
    expect(read('src-a:2x')).toEqual(vacancy(2, { title: 'Дважды' }));
  });

  it('место и область новой записи попадают в факты без прежней таблицы', () => {
    ensureMatchFacts(database);
    const write = matchRowWriter(database);
    const add = (v: UnifiedVacancy) =>
      database
        .prepare(
          `INSERT INTO vacancy_pool_index (id, source_id, is_active, url, search_text)
           VALUES (?, 'src-a', 1, '', '')`,
        )
        .run(v.id);
    const facts = () =>
      database
        .prepare('SELECT has_input, location, remote_scope FROM vacancy_match_facts ORDER BY id')
        .all();
    const known = { location: 'Москва', remoteScope: 'RU' };
    const saved = { has_input: 1, location: 'Москва', remote_scope: 'RU' };
    // Порядок «индекс, проекция» и обратный.
    add(vacancy(1));
    write('src-a:1x', vacancy(1, known));
    write('src-a:2x', vacancy(2, known));
    add(vacancy(2));
    expect(facts()).toEqual([saved, saved]);
    write('src-a:1x', vacancy(1));
    expect(facts()[0]).toEqual({ has_input: 1, location: null, remote_scope: null });
  });

  it('запись прошлого выпуска снимает устаревшую короткую строку', () => {
    matchRowWriter(database)('src-a:1x', vacancy(1));
    putOld(vacancy(1, { title: 'После отката' }));
    expect(read('src-a:1x')).toMatchObject({ title: 'После отката' });
    expect(ids('vacancy_match_row')).toEqual([]);
  });

  it('SQL достаёт из обеих строк одни и те же поля', () => {
    const fields = ['title', 'company', 'location', 'isRemote', 'remoteScope', 'salary.from'];
    fields.push('salary.period', 'employerId', 'employerIsPerson', 'employerSite');
    const all = VARIANTS.map((over, n) => vacancy(n, over));
    const select = `SELECT ${fields.map((f, n) => `${matchField('m', f)} AS f${n}`).join(', ')},
      ${matchUrl('m', 'id')} AS url
      FROM (SELECT value AS id, ${matchSource('value')} AS m FROM json_each(?))`;
    const values = () => database.prepare(select).all(JSON.stringify(all.map((v) => v.id)));
    all.forEach(putOld);
    const before = values();
    dropOld();
    all.forEach((v) => {
      database
        .prepare('INSERT INTO vacancy_match_row VALUES (?, ?)')
        .run(v.id, packMatchRow(v.id, v));
    });
    expect(before[1]).toMatchObject({ f2: 'Москва', f3: 1, f4: 'RU,EU' });
    expect(values()).toEqual(before);
  });

  it('фильтр городов и удалёнки: те же вакансии до замены, после неё и без прежней таблицы', () => {
    const PLACES = ['Москва', 'Moscow, Russia', 'Berlin / Москва', 'Dubai; UAE', '', undefined];
    const SCOPES = [undefined, 'global', 'US', 'RU,EU'];
    const all = Array.from({ length: 240 }, (_, n) =>
      vacancy(n, {
        ...(PLACES[n % 6] === undefined ? {} : { location: PLACES[n % 6] }),
        ...(SCOPES[n % 4] === undefined ? {} : { remoteScope: SCOPES[n % 4] }),
        isRemote: n % 3 === 0,
      }),
    );
    all.forEach((v, n) => {
      database
        .prepare(
          `INSERT INTO vacancy_semantic (id, function_code, level_rank, title_key, published_ms, is_remote)
           VALUES (?, 'ops', 1, 't', ?, 0)`,
        )
        .run(v.id, 1_000 + n);
    });
    ensureMatchFacts(database);
    const index = database.prepare(
      `INSERT INTO vacancy_pool_index (id, source_id, published_ms, is_active, is_remote, url, search_text)
       VALUES (?, 'src-a', ?, 1, ?, ?, '')`,
    );
    const write = matchRowWriter(database);
    all.forEach((v, n) => {
      index.run(v.id, 1_000 + n, v.isRemote ? 1 : 0, v.url);
      if (n % 2) putOld(v);
      else write(v.id, v);
    });
    const input: SemanticMatchQueryInput = {
      functionCodes: ['ops'],
      levelRank: null,
      geography: { cityNames: ['Москва', 'Moscow'], remote: true, remoteAreas: ['RU'] },
      window: { fromMs: 0, toMs: 10_000 },
      preferRemote: false,
      limit: 500,
    };
    const select = (facts: boolean, projection?: 'places') => {
      const query = buildSemanticMatchQuery({
        ...input,
        facts,
        ...(projection ? { projection } : {}),
      });
      return (database.prepare(query.sql).all(...query.params) as { payload: string }[]).map(
        (row) => (projection ? JSON.parse(row.payload) : parseMatchPayload(row.payload)),
      );
    };
    const expected = all
      .filter(
        (v) =>
          /Москва|Moscow/u.test(v.location ?? '') ||
          (v.isRemote && (!v.remoteScope || /global|RU/u.test(v.remoteScope))),
      )
      .reverse();
    const places = select(true, 'places');
    expect(expected.length).toBeGreaterThan(50);
    expect(select(true)).toEqual(expected);
    expect(select(false)).toEqual(expected);

    // Перенос остальных строк, затем смена даты и живости у каждой записи.
    const move = createMatchRowMove(database, 'on');
    while (!move.step(50).state.done) {
      /* до конца таблицы */
    }
    expect(ids('vacancy_cluster_input')).toEqual([]);
    database.exec('UPDATE vacancy_pool_index SET is_active = 0, expired = 1');
    expect(select(true)).toEqual([]);
    database.exec('UPDATE vacancy_pool_index SET is_active = 1, expired = 0');
    expect(select(true)).toEqual(expected);
    expect(select(false)).toEqual(expected);
    expect(select(true, 'places')).toEqual(places);
  });
});
