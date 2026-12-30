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
    'Are you legally authorized to work in this country?',
    'Will you require visa sponsorship?',
    'Are you willing to relocate?',
    'What are your salary expectations?',
    'Why do you want to join us?',
    'I agree to the processing of my personal data',
    'Are you an AI agent applying on behalf of a candidate?',
    'Have you previously worked at our company?',
    'Gender',
    'Согласие на обработку персональных данных',
    'Почему вы хотите работать у нас?',
    'Ваши зарплатные ожидания',
  ])('не переносит то, что зависит от вакансии или решается заново: %s', (question) => {
    const earlier = [form(text('a', question), 'Yes')];
    expect(recalledAnswers([text('b', question)], earlier, [])).toEqual([]);
  });
});
