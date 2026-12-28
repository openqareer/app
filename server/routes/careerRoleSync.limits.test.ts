import { describe, expect, it } from 'vitest';
import { careerRoleId, type ProposedRole } from '../../shared/roleProposals';
import { SqliteCandidateStore } from '../data/sqliteCandidateStore';
import { config, stores } from '../appTestHarness';
import { persistCareerRoles } from './careerRoleSync';

/**
 * B941: схема кабинета строгая и на чтении тоже. Запись за её пределами не теряет одно поле —
 * она делает нечитаемым весь кабинет кандидата.
 */
describe('роль, стоящая на большом числе фактов', () => {
  it('сохраняется и читается: ссылок не больше 40, слишком длинные не пишутся', () => {
    const candidateStore = new SqliteCandidateStore({
      databasePath: ':memory:',
      encryptionKey: config.dataEncryptionKey,
    });
    stores.push(candidateStore);
    const candidate = candidateStore.createCandidate({ dataClass: 'synthetic', locale: 'ru-RU' });
    candidateStore.saveCandidateWorkspace(candidate.id, {
      resumeText: '',
      resumeSource: 'text',
      targetDirection: 'Head of AI',
      regions: ['ru'],
      currentSituation: '',
      constraints: '',
      urgency: 'active',
    });
    const refs = Array.from({ length: 60 }, (_, index) => `memory:fact-${index}`);
    const role: ProposedRole = {
      id: careerRoleId('Head of AI'),
      title: 'Head of AI',
      origin: 'model',
      reason: null,
      evidenceRefs: [`memory:${'x'.repeat(400)}`, ...refs],
      confirmation: { state: 'not-found' },
      family: null,
    };

    expect(persistCareerRoles({ candidateStore }, candidate.id, [role])).toBe(true);

    const saved = candidateStore.getCandidateWorkspace(candidate.id)?.campaign?.careerRoles;
    expect(saved?.[0]?.evidenceRefs).toEqual(refs.slice(0, 40));
    // Повторное чтение «Карьеры» с теми же фактами ничего не переписывает.
    expect(persistCareerRoles({ candidateStore }, candidate.id, [role])).toBe(false);
  });
});
