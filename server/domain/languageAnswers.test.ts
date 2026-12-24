import { describe, expect, it } from 'vitest';
import { languageAnswers } from './languageAnswers';
import { isSalaryExpectation } from './salaryQuestion';

const ask = (text: string) => [{ id: 'q', text, required: true, kind: 'text' as const }];
const answer = (text: string, cefr?: string) =>
  languageAnswers(ask(text), [{ name: 'Английский', cefr }])[0]?.text;

describe('B947 вопросы робота и рекрутера', () => {
  it('отвечает «Да» на уровень не ниже спрошенного и молчит иначе', () => {
    const question = 'Владеете ли вы английским на уровне не ниже B2?';
    expect(answer(question, 'C1')).toBe('Да');
    expect(answer(question, 'B1')).toBeUndefined();
    expect(answer(question)).toBeUndefined();
    expect(answer('Какой у вас уровень английского?', 'C1')).toBe('C1');
    expect(answer('Владеете ли вы немецким на B2?', 'C1')).toBeUndefined();
  });

  it('на перечень уровней называет свой, а на «ниже» не отвечает', () => {
    expect(answer('Какой у вас уровень английского: B1, B2 или C1?', 'B2')).toBe('B2');
    expect(answer('Каким уровнем английского вы владеете?', 'C1')).toBe('C1');
    expect(answer('Ваш уровень английского ниже B2?', 'C1')).toBeUndefined();
  });

  it('«финансовые ожидания» — вопрос о зарплате', () => {
    const [question] = ask('Подскажите, пожалуйста, какие у вас финансовые ожидания?');
    expect(isSalaryExpectation(question!)).toBe(true);
  });
});
