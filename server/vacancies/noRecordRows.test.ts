import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { SqliteVacancyPoolStore } from './sqliteVacancyPoolStore';
import { SemanticBackfill } from './titleParse/semanticBackfill';
import type { CandidateMatchProfile } from './vacancyMatcher';

/** B941 (прод 25.12): уборка удалила запись пула, строка индекса и проекция остались. */
const directory = mkdtempSync(join(tmpdir(), 'no-record-rows-'));
const path = join(directory, 'pool.db');
const semantic = new SqliteVacancyPoolStore({ databasePath: path, matchMode: 'semantic' });
const legacy = new SqliteVacancyPoolStore({ databasePath: path });
const database = new DatabaseSync(path);

const publishedAt = new Date(Date.now() - 86_400_000).toISOString();
const card = (id: string) => ({
  id,
  fingerprint: `fp-${id}`,
  title: 'Chief Operating Officer',
  company: `Company ${id}`,
  location: 'Москва',
  isRemote: false,
  description: 'Руководство направлением.',
  requiredSkills: [],
  url: `https://example.test/${id}`,
  provenance: {
    sourceType: 'json_api' as const,
    sourceId: 'src',
    sourceUrl: `https://example.test/${id}`,
    observedAt: publishedAt,
  },
  publishedAt,
  status: 'active' as const,
});

const profile: CandidateMatchProfile = {
  candidateId: 'c1',
  targetRoles: ['Chief Operating Officer'],
  targetLevel: 'c-level',
  confirmedSkills: [],
  confirmedFacts: [],
};

beforeAll(() => {
  semantic.replaceSourceSlice('src', [card('kept'), card('lost')]);
  while (semantic.backfillStep(100) > 0) {
    /* проекция сведения до конца */
  }
  new SemanticBackfill(database).step(100);
  database.prepare('DELETE FROM vacancy_pool WHERE id = ?').run('lost');
});

afterAll(() => {
  database.close();
  semantic.close();
  legacy.close();
  rmSync(directory, { recursive: true, force: true });
});

describe('B941: строка индекса без записи пула', () => {
  it.each([
    ['смысловой подбор', semantic],
    ['подбор по словам', legacy],
  ])('%s её не берёт', async (_name, store) => {
    expect(store.queryMatchCandidates(profile).map((item) => item.id)).toEqual(['kept']);
    expect((await store.queryMatchCandidatesAsync(profile)).map((item) => item.id)).toEqual([
      'kept',
    ]);
  });

  it('не входит в числа по местам', async () => {
    await expect(semantic.queryPlaceRowsAsync(profile, 100)).resolves.toHaveLength(1);
  });
});
