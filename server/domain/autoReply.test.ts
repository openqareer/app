import { describe, expect, it } from 'vitest';
import type { ChatMessage } from '../../shared/applicationChat';
import { planAutoReply, type AutoReplyFacts } from './autoReply';

const NOW = new Date('2026-12-24T12:00:00.000Z');
const facts: AutoReplyFacts = {
  email: 'ada@example.test',
  phone: '+7 900 000-00-00',
  languages: [{ name: 'Английский', cefr: 'C1' }],
  experience: [
    { startDate: '2018-01', current: true, skills: ['Kubernetes'] },
    { startDate: '2015-01', endDate: '2017-12', current: false, skills: ['Java'] },
  ],
  statements: [],
  now: NOW,
};
const asks = (...texts: string[]): ChatMessage[] =>
  texts.map((text, index) => ({
    from: 'employer',
    text,
    sentAt: `2026-12-24T10:0${index}:00.000Z`,
  }));
const reply = (...texts: string[]) => planAutoReply(asks(...texts), facts)?.text ?? null;

describe('B947: само отвечает только по закрытому списку тем', () => {
  it.each([
    ['Ваш номер телефона?', '+7 900 000-00-00'],
    ['Здравствуйте, Ада! Подскажите, пожалуйста, ваш email?', 'ada@example.test'],
    ['Владеете ли вы английским на уровне не ниже B2?', 'Да'],
    ['Какой у вас уровень английского языка?', 'C1'],
    ['Сколько лет опыта с Kubernetes?', '9 лет'],
    ['Сколько у вас лет опыта работы?', '12 лет'],
  ])('%s', (question, answer) => {
    expect(reply(question)).toBe(answer);
  });

  it('несколько понятных вопросов — одним сообщением по номерам', () => {
    expect(reply('Ваш телефон?\nКакой у вас уровень английского?')).toBe(
      '1. +7 900 000-00-00\n2. C1',
    );
  });

  it.each([
    'Какие у вас финансовые ожидания?',
    'В каком городе вы находитесь?',
    'Готовы ли вы переехать?',
    'Какое у вас гражданство?',
    'Есть ли у вас право на работу в США?',
    'Удобно созвониться завтра в 12?',
    'Готовы принять предложение на 500 000?',
    'Сколько лет опыта в банковских продажах?',
    'Какой у вас уровень немецкого?',
    'Ваш телефон и ожидания по зарплате?',
    'Владеете ли вы английским и немецким?',
    'Владеете ли вы английским на уровне ниже B2?',
    'Почему вы ушли с прошлого места?',
  ])('ждёт человека: %s', (question) => {
    expect(reply(question)).toBeNull();
  });

  it('смешанное сообщение ждёт целиком', () => {
    expect(reply('Ваш телефон?\nКакие у вас финансовые ожидания?')).toBeNull();
    expect(reply('Ваш телефон? Пришлите копию паспорта.')).toBeNull();
    expect(reply('Приезжайте во вторник.', 'Ваш телефон?')).toBeNull();
  });

  it('нет факта в профиле или нет дат — ждёт человека', () => {
    expect(planAutoReply(asks('Ваш телефон?'), { ...facts, phone: undefined })).toBeNull();
    const undated = { ...facts, experience: [{ current: false, skills: ['Kubernetes'] }] };
    expect(planAutoReply(asks('Сколько лет опыта с Kubernetes?'), undated)).toBeNull();
  });

  it('после ответа кандидата отвечать не на что', () => {
    const answered: ChatMessage[] = [
      ...asks('Ваш телефон?'),
      { from: 'candidate', text: 'Прислал', sentAt: '2026-12-24T11:00:00.000Z' },
    ];
    expect(planAutoReply(answered, facts)).toBeNull();
  });
});

describe('B947: опыт не занижается и не завышается', () => {
  const KUBERNETES = 'Сколько лет опыта с Kubernetes?';
  const TOTAL = 'Сколько у вас лет опыта работы?';
  const place = (from: string, to: string, skills: string[], texts: string[] = []) => ({
    startDate: from,
    endDate: to,
    current: false,
    skills,
    texts,
  });
  const listed = place('2018-01', '2020-12', ['Kubernetes']);
  const answer = (question: string, change: Partial<AutoReplyFacts>) =>
    planAutoReply(asks(question), { ...facts, ...change })?.text ?? null;

  it('у другого места навыки не заполнены — ждёт человека', () => {
    expect(
      answer(KUBERNETES, { experience: [listed, place('2015-01', '2017-12', [])] }),
    ).toBeNull();
  });

  it('навык только в описании другого места — ждёт человека', () => {
    const described = place('2015-01', '2017-12', ['Java'], ['Перевёл сервисы на Kubernetes']);
    expect(answer(KUBERNETES, { experience: [listed, described] })).toBeNull();
  });

  it('все места заполнены, навык указан у двух — ответ есть', () => {
    const experience = [
      listed,
      place('2015-01', '2017-12', ['Kubernetes']),
      place('2012-01', '2014-12', ['Java']),
    ];
    expect(answer(KUBERNETES, { experience })).toBe('6 лет');
  });

  it.each(['Более 20 лет в разработке.', '10 years of experience in IT.', 'CTO, 8 лет опыта'])(
    'профиль называет другое число лет — ждёт человека: %s',
    (statement) => {
      expect(answer(TOTAL, { statements: [statement] })).toBeNull();
    },
  );

  it.each([
    '11+ лет в разработке',
    'Более 10 лет опыта',
    '12 лет опыта',
    'За последние 2 года вырастил команду в 3 раза',
  ])('не противоречие: %s', (statement) => {
    expect(answer(TOTAL, { statements: [statement] })).toBe('12 лет');
  });
});
