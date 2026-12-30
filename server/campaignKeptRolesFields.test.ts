import { describe, expect, it } from 'vitest';
import { buildApp } from './app';
import { SqliteCandidateStore } from './data/sqliteCandidateStore';
import { apps, config, noSessions, stores } from './appTestHarness';

const careerRoles = [{ id: 'head of ai', title: 'Head of AI', evidenceRefs: ['memory:f1'] }];

/**
 * B941, шаг 1: релиз читает поля, которые начнёт писать следующий, — тогда откат на одну
 * версию не ломает кабинет у тех, кто уже открыл «Карьеру».
 */
describe('кампания с полями удержания ролей', () => {
  it('читается и при сохранении кампании их не теряет', async () => {
    const candidateStore = new SqliteCandidateStore({
      databasePath: ':memory:',
      encryptionKey: config.dataEncryptionKey,
    });
    const candidate = candidateStore.createCandidate({ dataClass: 'synthetic', locale: 'ru-RU' });
    candidateStore.saveCandidateWorkspace(candidate.id, {
      resumeText: '',
      resumeSource: 'text',
      targetDirection: 'VP Technology Ops',
      regions: ['ru'],
      currentSituation: '',
      constraints: '',
      urgency: 'active',
      campaign: {
        roles: ['VP Technology Ops'],
        regions: ['ru'],
        revision: 1,
        updatedAt: new Date().toISOString(),
        careerRoles,
        careerRolesKept: true,
      },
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

    const response = await app.inject({
      method: 'POST',
      url: '/api/v1/candidate/campaign',
      headers: {
        authorization: `Bearer ${candidate.accessToken}`,
        origin: 'http://localhost:3000',
      },
      payload: { roles: ['VP Technology Ops'], regions: ['eu'], remoteOnly: false },
    });

    expect(response.statusCode).toBe(200);
    const saved = candidateStore.getCandidateWorkspace(candidate.id)?.campaign;
    expect(saved?.careerRoles).toEqual(careerRoles);
    expect(saved?.careerRolesKept).toBe(true);
  });
});
