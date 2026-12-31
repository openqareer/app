import { describe, expect, it } from 'vitest';
import type { QuestionnaireQuestion } from '../../shared/applicationQuestionnaire';
import { recalledAnswers } from './recalledAnswers';

const text = (id: string, question: string): QuestionnaireQuestion => ({
  id,
  text: question,
  required: true,
  kind: 'text',
  singleLine: true,
});

const choice = (id: string, question: string, options: string[]): QuestionnaireQuestion => ({
  id,
  text: question,
  required: true,
  kind: 'choice',
  options,
});

const form = (question: QuestionnaireQuestion, answer: string) => ({
  questions: [question],
  answers: [{ questionId: question.id, text: answer }],
});

describe('ответы на ту же формулировку с другой вакансии', () => {
  it('переносит ответ под новый номер вопроса', () => {
    const earlier = [form(text('a', 'Notice period *'), '2 weeks')];
    expect(recalledAnswers([text('b', 'notice  period')], earlier, [])).toEqual([
      { questionId: 'b', text: '2 weeks' },
    ]);
  });

  it('берёт самый свежий ответ, а стёртый не воскрешает', () => {
    const question = text('a', 'Notice period');
    const next = [text('b', 'Notice period')];
    const earlier = [form(question, '2 weeks'), form(question, '1 month')];
    expect(recalledAnswers(next, earlier, [])).toEqual([{ questionId: 'b', text: '1 month' }]);
    expect(recalledAnswers(next, [...earlier, form(question, '')], [])).toEqual([]);
  });

  it('не трогает вопрос, на который уже есть ответ', () => {
    const earlier = [form(text('a', 'Notice period'), '2 weeks')];
    const saved = [{ questionId: 'b', text: 'immediately' }];
    expect(recalledAnswers([text('b', 'Notice period')], earlier, saved)).toEqual([]);
  });

  it('выбор переносит, только пока такой вариант есть', () => {
    const before = choice('a', 'English level', ['B2', 'C1']);
    const earlier = [form(before, 'C1')];
    expect(recalledAnswers([choice('b', 'English level', ['C1', 'C2'])], earlier, [])).toEqual([
      { questionId: 'b', text: 'C1' },
    ]);
    expect(recalledAnswers([choice('b', 'English level', ['Fluent'])], earlier, [])).toEqual([]);
    expect(recalledAnswers([text('b', 'English level')], earlier, [])).toEqual([]);
  });

  it.each([
    'When can you start?',
    'How many years of experience do you have with SQL?',
    'What is your level of English?',
    'LinkedIn profile URL',
    'Highest level of education',
    'Сколько лет вы руководите командой?',
    'Ваш уровень английского языка',
  ])('переносит то, что не зависит от вакансии: %s', (question) => {
    const earlier = [form(text('a', question), 'Yes')];
    expect(recalledAnswers([text('b', question)], earlier, [])).toEqual([
      { questionId: 'b', text: 'Yes' },
    ]);
  });

  it.each([
    'Are you legally authorized to work in this country?',
    'Are you eligible to work in the UK?',
    'I certify that the information above is true',
    'Have you ever been convicted of a crime?',
    'Are you Hispanic or Latino?',
    'Date of birth',
    'What are your salary expectations?',
    'Why do you want to join us?',
    'Are you an AI agent applying on behalf of a candidate?',
    'Do you have 5 years of experience in this role?',
    'If yes, how many years of experience?',
    'Please explain',
    'Согласие на обработку персональных данных',
    'Подтверждаю, что сведения про образование и стаж верны',
    'I certify that my LinkedIn profile is accurate',
    'I confirm my years of experience are stated truthfully',
    'Do you have the right to work and years of experience?',
    'Acknowledgement: your portfolio may be processed under our privacy policy',
    `Highest level of education. ${'By applying you accept everything written here. '.repeat(3)}`,
  ])('всё остальное спрашивает заново: %s', (question) => {
    const earlier = [form(text('a', question), 'Yes')];
    expect(recalledAnswers([text('b', question)], earlier, [])).toEqual([]);
  });

  it('разрешение на SMS спрашивается один раз; согласие в той же подписи не переносится', () => {
    const label = 'We may use SMS during the hiring process. Do you give us permission to text you? (required)';
    const earlier = [form(choice('a', label, ['Yes', 'No']), 'No')];
    expect(recalledAnswers([choice('b', label, ['Yes', 'No'])], earlier, [])).toEqual([
      { questionId: 'b', text: 'No' },
    ]);
    expect(recalledAnswers([choice('b', label, ['Yes', 'No'])], [], [])).toEqual([]);
    const consent = 'I consent and give permission to text you';
    expect(recalledAnswers([text('b', consent)], [form(text('a', consent), 'Yes')], [])).toEqual([]);
  });

  it('не переносит, когда формулировка в форме повторяется', () => {
    const twice = [text('a', 'Notice period'), text('c', 'Notice period')];
    const earlier = [form(text('z', 'Notice period'), '2 weeks')];
    expect(recalledAnswers(twice, earlier, [])).toEqual([]);
    const before = { questions: twice, answers: [{ questionId: 'a', text: '2 weeks' }] };
    expect(recalledAnswers([text('b', 'Notice period')], [before], [])).toEqual([]);
  });
});
