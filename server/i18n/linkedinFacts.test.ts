import { beforeAll, describe, expect, it } from 'vitest';
import Fastify from 'fastify';
import { collectDraftFacts } from '../candidate/draftFacts';
import { inLanguage, registerRequestLanguage } from './requestLanguage';

const draft = {
  targetRole: 'Delivery Director',
  experience: [
    {
      id: 'e1',
      chronologyMemoryId: 'c1',
      title: 'Head of Delivery',
      employer: 'Acme',
      startDate: '2019',
      current: true,
      bulletMemoryIds: [],
    },
  ],
  skills: [{ id: 's1', name: 'Jira' }],
} as never;

const facts = () => collectDraftFacts({ memory: [], resume: { draft } });
const shown = () => facts().map((fact) => fact.title ?? fact.statement);

describe('B845: темы публикаций LinkedIn на языке кандидата', () => {
  beforeAll(() => registerRequestLanguage(Fastify()));

  it('по-русски остаются как были', () => {
    expect(inLanguage('ru', shown)).toEqual([
      'Целевая роль: Delivery Director',
      'Head of Delivery — Acme (2019 — по настоящее время)',
      'Навыки: Jira',
    ]);
  });

  it('по-английски не несут русских слов', () => {
    expect(inLanguage('en', shown)).toEqual([
      'Target role: Delivery Director',
      'Head of Delivery — Acme (2019 — present)',
      'Skills: Jira',
    ]);
  });

  it('факт под темой от языка не зависит: по нему считается её id', () => {
    const statements = () => facts().map((fact) => fact.statement);

    expect(inLanguage('en', statements)).toEqual(inLanguage('ru', statements));
  });
});
