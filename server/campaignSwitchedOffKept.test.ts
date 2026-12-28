import { describe, expect, it } from 'vitest';
import { careerRoleId, type ProposedRole } from '../shared/roleProposals';
import { buildApp } from './app';
import { apps, config, noSessions, stores } from './appTestHarness';
import { SqliteCandidateStore } from './data/sqliteCandidateStore';
import { readCampaign } from './routes/campaignContext';
import { careerRolesWithCandidateChoices, persistCareerRoles } from './routes/careerRoleSync';
import type { RoleContext } from './routes/vacancyRoleContext';

const OWN = 'Вице-президент по разработке';
const GONE = 'Head of AI';

function named(title: string): ProposedRole {
  return {
    id: careerRoleId(title),
    title,
    origin: 'model',
    reason: 'по профилю',
    evidenceRefs: ['memory:fact-1'],
    confirmation: { state: 'not-found' },
    family: null,
  };
}

/** B940 и B941 вместе: снятая в окне роль остаётся на «Карьере», но в подбор не идёт. */
describe('снятая в окне «Роли поиска» роль при удержании ролей', () => {
  it('не возвращается в подбор и не пропадает с «Карьеры», когда модель её больше не называет', async () => {
    const candidateStore = new SqliteCandidateStore({
      databasePath: ':memory:',
      encryptionKey: config.dataEncryptionKey,
    });
    const candidate = candidateStore.createCandidate({ dataClass: 'synthetic', locale: 'ru-RU' });
    candidateStore.addManualExperienceFact(candidate.id, 'fact-1', 'Руководил внедрением AI.');
    candidateStore.saveCandidateWorkspace(candidate.id, {
      resumeText: '',
      resumeSource: 'text',
      targetDirection: '',
      regions: ['ru'],
      currentSituation: '',
      constraints: '',
      urgency: 'active',
      campaign: { roles: [OWN], regions: ['ru'], revision: 1, updatedAt: '2026-12-27T00:00:00.000Z' },
    });
    const app = await buildApp({
      config,
      coachProvider: {
        async createTurn() {
          throw new Error('not_used');
        },
      },
      candidateStore,
      authService: noSessions,
      serveStatic: false,
    });
    apps.push(app);
    stores.push(candidateStore);
    const read = (proposals: ProposedRole[]) => {
      const context = { proposals, matched: [], confirmedSkills: [] } as unknown as RoleContext;
      const shown = careerRolesWithCandidateChoices({ candidateStore }, candidate.id, context);
      persistCareerRoles({ candidateStore }, candidate.id, shown);
      return shown.map((role) => role.title);
    };
    const inSearch = () => readCampaign(candidateStore, candidate.id).roles.value;

    read([named(GONE), named('Head of Product')]);
    expect(inSearch()).toEqual([OWN, GONE, 'Head of Product']);

    const saved = await app.inject({
      method: 'POST',
      url: '/api/v1/candidate/campaign',
      headers: {
        authorization: `Bearer ${candidate.accessToken}`,
        origin: 'http://localhost:3000',
      },
      payload: { roles: [OWN, 'Head of Product'], removedRoles: [GONE] },
    });
    expect(saved.statusCode).toBe(200);

    expect(read([named('Head of Product')])).toContain(GONE);
    expect(inSearch()).toEqual([OWN, 'Head of Product']);
    expect(candidateStore.getCandidateWorkspace(candidate.id)?.campaign?.careerRolesKept).toBe(true);
  });
});
