import { describe, expect, it } from 'vitest';
import { textTriples, triplesOverlap } from './textOverlap';

const textOverlap = (a: string, b: string) => triplesOverlap(textTriples(a), textTriples(b));

const PIPES =
  'Drive sales of industrial pipes and fittings in Kuwait, visit contractors every week, prepare quotations, follow tenders and report the pipeline to the regional manager.';
const VALVES =
  'Support valve projects across the Emirates: select actuators, answer technical questions, train distributors, keep the price list and negotiate yearly agreements with key accounts.';
const RAILWAY =
  'Хочешь присоединиться к команде железнодорожников и получать стабильную заработную плату? Стань дежурным по станции: встречай поезда, готовь маршруты, веди журнал и следи за безопасностью.';

describe('близость двух текстов (B910)', () => {
  it('выдержка и полное описание одной вакансии совпадают', () => {
    expect(textOverlap(PIPES, `<p>${PIPES}</p> ${VALVES}`)).toBeGreaterThan(0.95);
  });

  it('разные работы с одним названием далеки', () => {
    expect(textOverlap(PIPES, VALVES)).toBeLessThan(0.1);
  });

  it('латинские буквы внутри русских слов не делают текст другим', () => {
    const disguised = RAILWAY.replace(/о/gu, 'o').replace(/е/gu, 'e').replace(/а/gu, 'a');
    expect(textOverlap(RAILWAY, disguised)).toBe(1);
  });

  it('без текста ответа нет', () => {
    expect(textOverlap('', PIPES)).toBeUndefined();
    expect(textOverlap('Sales engineer in Kuwait', PIPES)).toBeUndefined();
  });
});
