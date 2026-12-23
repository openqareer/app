import { describe, expect, it } from 'vitest';
import type { ProposedRole } from '../../shared/roleProposals';
import type { ResumeDocument } from '../domain/resumeStudioTypes';
import { parseResumeContent } from '../../src/features/workspace/resumeParser';
import { planResumeImport } from '../domain/resumeImport';
import { masterResumeDocument, withResumeCoverage } from './careerRoleResumeCoverage';

const document = {
  contact: { links: [] },
  about: 'Руководил инженерными командами, строил DevOps-практики.',
  experience: [
    {
      title: { value: 'VP of Engineering' },
      employer: { value: 'Acme' },
      location: { value: 'Москва' },
      bullets: [{ value: 'Управление командой из 120 инженеров' }],
    },
  ],
  skills: [{ name: 'Cross-functional Team Leadership' }, { name: 'Amazon Web Services (AWS)' }],
  education: [],
  languages: [],
  projects: [],
} as unknown as ResumeDocument;

const observed = (
  repeatedRequirements: readonly string[],
  matchedRequirementNames: readonly string[] = [],
) =>
  ({
    id: 'role',
    title: 'VP of Engineering / Technology',
    origin: 'candidate',
    reason: null,
    evidenceRefs: [],
    family: 'other',
    aliases: [],
    confirmation: {
      state: 'observed',
      sampleSize: 20,
      observedFrom: '',
      observedTo: '',
      sources: [],
      repeatedRequirements,
      matchedRequirements: matchedRequirementNames.length,
      matchedRequirementNames,
    },
  }) as unknown as ProposedRole;

const names = (role: ProposedRole) =>
  role.confirmation.state === 'observed' ? role.confirmation.matchedRequirementNames : undefined;

describe('withResumeCoverage', () => {
  it('counts what ATS finds in the about section and the experience, not only skills', () => {
    const [role] = withResumeCoverage(
      [observed(['Управление командой', 'DevOps', 'Kubernetes'])],
      document,
    );
    expect(names(role)).toEqual(['Управление командой', 'DevOps']);
  });

  it('counts an abbreviation written in brackets', () => {
    const [role] = withResumeCoverage([observed(['AWS'])], document);
    expect(names(role)).toEqual(['AWS']);
  });

  it('keeps a requirement the candidate confirmed outside the resume', () => {
    const [role] = withResumeCoverage([observed(['Kafka'], ['Kafka'])], document);
    expect(names(role)).toEqual(['Kafka']);
  });

  it('leaves a role without observed vacancies as it is', () => {
    const role = { ...observed([]), confirmation: { state: 'too-few', sampleSize: 2 } };
    expect(withResumeCoverage([role as unknown as ProposedRole], document)).toEqual([role]);
  });
});

describe('B877: опыт из только что прочитанного резюме учитывается до подтверждения фактов', () => {
  const plan = planResumeImport(
    {
      ...parseResumeContent('Тимофеев Денис'),
      experience: [
        {
          title: 'Руководитель группы закупок',
          employer: 'Северная Верфь',
          startDate: '2020',
          current: true,
          responsibilities: ['Ведёт 40 поставщиков металла и крепежа.'],
          achievements: [],
        },
      ],
    },
    { idPrefix: 'imp0000000001' },
  );
  const memory = plan.evidence.map((fact) => ({
    id: fact.memoryId,
    kind: 'fact',
    status: 'proposed',
    statement: fact.statement,
    sourceMessageIds: ['resume-import'],
    sensitive: false,
  }));
  const deps = {
    candidateStore: {
      getSnapshot: () => ({ resume: { draft: plan.draft }, memory }),
    },
  } as unknown as Parameters<typeof masterResumeDocument>[0];

  const covered = (requirements: readonly string[]) => {
    const [role] = withResumeCoverage([observed(requirements)], masterResumeDocument(deps, 'c'));
    return names(role);
  };

  it('пункт и должность из файла засчитываются, падеж не мешает', () => {
    expect(covered(['Закупки', 'Работа с поставщиками'])).toEqual([
      'Закупки',
      'Работа с поставщиками',
    ]);
  });

  it('чужого не приписываем', () => {
    expect(covered(['Продажи', 'Складская логистика', 'Kubernetes'])).toEqual([]);
  });

  it('факт, который человек удалил, не считается', () => {
    const removed = {
      candidateStore: {
        getSnapshot: () => ({
          resume: { draft: plan.draft },
          memory: memory.map((fact) => ({ ...fact, status: 'deleted' })),
        }),
      },
    } as unknown as Parameters<typeof masterResumeDocument>[0];
    const [role] = withResumeCoverage(
      [observed(['Работа с поставщиками'])],
      masterResumeDocument(removed, 'c'),
    );
    expect(names(role)).toEqual([]);
  });
});
