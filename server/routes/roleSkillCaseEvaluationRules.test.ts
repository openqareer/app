import { describe, expect, it } from 'vitest';
import { inLanguage } from '../i18n/requestLanguage';
import { caseEvaluationInstructions } from './roleSkillAssessmentCaseRoutes';

describe('оценка кейса говорит с кандидатом (B734)', () => {
  it('пояснение по-русски и на «вы», без «Кандидат»', () => {
    const rules = caseEvaluationInstructions().join('\n');
    expect(rules).toContain('«вы»');
    expect(rules).toContain('«Кандидат»');
    expect(rules).toMatch(/Russian/u);
  });

  it('английскому читателю — по-английски (B845)', () => {
    const rules = inLanguage('en', caseEvaluationInstructions).join('\n');
    expect(rules).toMatch(/plain English/u);
    expect(rules).not.toMatch(/Russian/u);
  });

  it('прежние правила на месте', () => {
    expect(caseEvaluationInstructions()).toContain(
      'Do not infer missing facts or claim experience the answer does not state.',
    );
  });
});
