import { describe, expect, it } from 'vitest';
import { inLanguage, registerRequestLanguage } from '../i18n/requestLanguage';
import { dialogueQuestions, focusPrompt, roleSkillText } from './roleSkillText';

registerRequestLanguage({ addHook: () => undefined } as never);

describe('тексты проверки навыков на языке читателя (B845)', () => {
  const run = {
    dialogueQuestions: [...dialogueQuestions()],
    cases: [{ answer: 'Навык ещё не проверен.', assessmentCase: { prompt: focusPrompt('SQL') } }],
    skills: [{ name: 'Управление командой', explanation: 'Навык ещё не проверен.' }],
  };

  it('по-русски ответ не меняется', () => {
    expect(roleSkillText(run)).toEqual(run);
  });

  it('по-английски меняются тексты openqareer, а ответ человека и навык остаются', () => {
    const read = inLanguage('en', () => roleSkillText(run)) as typeof run;
    expect(read.dialogueQuestions.join(' ')).not.toMatch(/[а-яё]/iu);
    expect(read.cases[0]!.assessmentCase.prompt).toContain('SQL');
    expect(read.cases[0]!.assessmentCase.prompt).not.toMatch(/[а-яё]/iu);
    expect(read.skills[0]!.explanation).not.toMatch(/[а-яё]/iu);
    expect(read.cases[0]!.answer).toBe('Навык ещё не проверен.');
    expect(read.skills[0]!.name).toBe('Управление командой');
  });
});
