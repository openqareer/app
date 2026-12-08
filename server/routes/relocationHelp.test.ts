import { describe, expect, it } from 'vitest';
import { isCandidateDecisionProfile } from '../../shared/workPreferences';
import { config, stores } from '../appTestHarness';
import { SqliteCandidateStore } from '../data/sqliteCandidateStore';
import { EMPTY_RESUME_DRAFT } from '../domain/resumeDraft';
import type { CampaignResolution } from '../vacancies/campaign';
import type { MatchedVacancyItem } from '../vacancies/multiSourceVacancyEngine';
import { readTodayMatchedVacancies } from './applicationRoutes';
import { finishMatchedRows } from './matchedVacancyList';

/** B839: «Только где помогают с переездом» — признак из реестра компаний, не из текста вакансии. */
const campaign = {
  remoteOnly: false,
  regions: { value: [] },
} as unknown as CampaignResolution;

const item = (id: string, company: string, location: string, isRemote = false) =>
  ({
    cluster: {
      id,
      canonicalTitle: 'Инженер данных',
      canonicalCompany: company,
      canonicalLocation: location,
      primaryUrl: `https://example.com/${id}`,
      descriptionSummary: 'Relocation and visa support',
      isRemote,
      sources: [],
      skills: [],
    },
    explanation: { roleMatch: 'exact', matchingPoints: [], missingPoints: [] },
  }) as unknown as MatchedVacancyItem;

const ROWS = [
  item('helps', 'ASML', 'Амстердам, Нидерланды'),
  item('silent', 'Фирма без реестра', 'Белград, Сербия'),
  item('home', 'Фирма без реестра', 'Казань'),
  item('remote', 'Фирма без реестра', 'Берлин, Германия', true),
  item('nowhere', 'Фирма без реестра', ''),
];

const ids = (profile: Record<string, unknown>) =>
  finishMatchedRows(ROWS, [], campaign, {
    profile: { citizenship: [], languages: [], workFormats: [], ...profile },
    decisions: [],
  }).map(({ cluster }) => cluster.id);

describe('relocation help only', () => {
  it('drops on-site foreign rows of companies without the registry attribute', () => {
    expect(ids({ relocationHelpOnly: true })).toEqual(['helps', 'home', 'remote', 'nowhere']);
  });

  it('keeps everything when the field is off or absent', () => {
    const all = ROWS.map(({ cluster }) => cluster.id);
    expect(ids({ relocationHelpOnly: false })).toEqual(all);
    expect(ids({})).toEqual(all);
  });

  it('«Сегодня» считает новые вакансии с тем же условием', async () => {
    const candidateStore = new SqliteCandidateStore({
      databasePath: ':memory:',
      encryptionKey: config.dataEncryptionKey,
    });
    stores.push(candidateStore);
    const candidate = candidateStore.createCandidate({ dataClass: 'synthetic', locale: 'ru-RU' });
    candidateStore.saveResumeDraft(
      candidate.id,
      { ...EMPTY_RESUME_DRAFT, targetRole: 'Инженер данных' },
      [],
    );
    candidateStore.decisionProfileRepo.put(
      candidate.id,
      { citizenship: [], languages: [], workFormats: [], relocationHelpOnly: true },
      new Date().toISOString(),
    );
    const multiSourceEngine = { getMatchedVacanciesAsync: async () => ROWS } as never;

    const { matched } = await readTodayMatchedVacancies(
      { candidateStore, multiSourceEngine },
      candidate.id,
    );

    expect(matched.map(({ cluster }) => cluster.id)).toEqual([
      'helps',
      'home',
      'remote',
      'nowhere',
    ]);
  });

  it('client schema reads profiles with and without the field', () => {
    const old = { citizenship: [], languages: [], workFormats: [] };
    expect(isCandidateDecisionProfile(old)).toBe(true);
    expect(isCandidateDecisionProfile({ ...old, relocationHelpOnly: true })).toBe(true);
  });
});
