import { afterEach, describe, expect, it } from 'vitest';
import { SqliteCandidateActionRepository } from '../candidate/sqliteCandidateActionRepository';
import { isStoredKey, sentVacancyKeys, vacancyKeys } from './vacancyKeys';

const TITLE = 'Финансовый директор';
const AT = '2026-12-30T09:00:00.000Z';
const keys = (company: string, title = TITLE) => vacancyKeys({ company, title });
const sentTo = (company: string) =>
  sentVacancyKeys([{ stage: 'applied', appliedAt: AT, clusterId: null, vacancy: { title: TITLE, company } }]);
/** Отклик на `sent` уже ушёл: узнаётся ли он по вакансии `next`. */
const isKnown = (sent: string, next: string) => {
  const actions = new SqliteCandidateActionRepository({ databasePath: ':memory:' });
  try {
    actions.reserveVacancy('candidate', 'before', keys(sent), AT);
    const byHash = actions.isVacancyTaken('candidate', 'after', keys(next));
    const bySnapshot = keys(next).some((key) => sentTo(sent).has(key));
    expect(byHash).toBe(bySnapshot);
    expect(actions.reserveVacancy('candidate', 'after', keys(next), AT)).toBe(!byHash);
    return byHash;
  } finally {
    actions.getDatabase().close();
  }
};
/** Порядок отправки не важен. */
const meet = (left: string, right: string) => {
  expect(isKnown(left, right)).toBe(isKnown(right, left));
  return isKnown(left, right);
};

describe('B986: компания с правовой формой и без неё', () => {
  it.each([
    ['ООО Ромашка', 'Ромашка'],
    ['ООО «Ромашка»', 'Ромашка'],
    ['Ромашка, ООО', 'РОМАШКА'],
    ['АО "Газ и сети"', 'Газ и сети'],
    ['Acme, Inc.', 'Acme'],
    ['Acme L.L.C.', 'Acme'],
    ['Acme S.A.', 'Acme'],
    ['Acme SpA', 'Acme'],
    ['Acme S.p.A.', 'Acme'],
    ['Acme Co., Ltd.', 'Acme'],
    ['Smith & Co Ltd', 'Smith & Co'],
    ['SA Recycling LLC', 'SA Recycling'],
    ['Вектор', 'Вектор'],
    ['ООО Вектор', 'ООО «Вектор»'],
    ['ООО Вектор', 'Вектор, ООО'],
    ['Acme Ltd', 'Acme Limited'],
  ])('«%s» и «%s» — одна компания', (left, right) => {
    expect(meet(left, right)).toBe(true);
  });

  it.each([
    ['ООО Вектор', 'АО Вектор'],
    ['Вектор, ООО', 'ПАО «Вектор»'],
    ['Acme Inc.', 'Acme GmbH'],
    ['Souza Sá', 'Souza'],
    ['Souza Sa\u0301', 'Souza'],
    ['Nordic Ås', 'Nordic'],
    ['SA Recycling', 'Recycling'],
    ['A. O. Smith', 'Smith'],
    ['AO Smith', 'Smith'],
    ['Smith & Co', 'Smith'],
    ['Smith and Co. Ltd', 'Smith'],
    ['Coffee Co', 'Coffee'],
    ['Relax Spa', 'Relax'],
    ['Visa', 'Vi'],
    ['Аоки', 'Ки'],
    ['Ромашка Плюс', 'ООО Ромашка'],
    ['ООО Ромашка', 'ООО Василёк'],
    ['ООО', 'АО'],
  ])('«%s» и «%s» — разные компании', (left, right) => {
    expect(meet(left, right)).toBe(false);
  });

  it('другая должность в той же компании не совпадает', () => {
    expect(keys('ООО Ромашка').some((key) => keys('Ромашка', 'Бухгалтер').includes(key))).toBe(false);
  });

  it('закрепляется прежний ключ; по имени без формы вакансию с формой только ищут', () => {
    expect(keys('ООО Ромашка')).toEqual([
      'job:ооо ромашка|финансовый директор',
      '?job:ромашка ооо|финансовый директор',
      '?job:ромашка|финансовый директор',
    ]);
    expect(keys('Ромашка').filter(isStoredKey)).toEqual(['job:ромашка|финансовый директор']);
  });

  it('«Вектор» и «ООО Вектор» заняты, а «АО Вектор» после «ООО Вектор» свободен', () => {
    const actions = new SqliteCandidateActionRepository({ databasePath: ':memory:' });
    actions.takeVacancyByHand('candidate', keys('ООО Вектор'), AT);
    const isFree = (company: string) => !actions.isVacancyTaken('candidate', '', keys(company));
    expect(['Вектор', 'ООО Вектор', 'АО Вектор'].map(isFree)).toEqual([false, false, true]);
    actions.getDatabase().close();
  });

  it('старая отправленная карточка с формой узнаётся по вакансии без неё', () => {
    const sent = sentTo('ООО Ромашка');
    expect(keys('Ромашка').some((key) => sent.has(key))).toBe(true);
  });
});

describe('B986: отпечатки, записанные до нового ключа', () => {
  let actions: SqliteCandidateActionRepository;
  afterEach(() => actions.getDatabase().close());

  it.each([
    ['job:ооо ромашка|финансовый директор', 'ООО Ромашка'],
    ['job:ромашка|финансовый директор', 'Ромашка'],
    ['job:ромашка|финансовый директор', 'ООО Ромашка'],
    ['job:ооо ромашка|финансовый директор', 'Ромашка'],
    ['job:ромашка ооо|финансовый директор', 'Ромашка'],
    ['job:acme s p a|финансовый директор', 'Acme'],
  ])('старый ключ «%s» находит вакансию «%s»', (oldKey, company) => {
    actions = new SqliteCandidateActionRepository({ databasePath: ':memory:' });
    expect(actions.reserveVacancy('candidate', 'before', [oldKey], AT)).toBe(true);
    expect(actions.isVacancyTaken('candidate', 'after', keys(company))).toBe(true);
    expect(actions.reserveVacancy('candidate', 'after', keys(company), AT)).toBe(false);
    expect(actions.reserveVacancy('candidate', 'after', keys('ООО Василёк'), AT)).toBe(true);
  });
});
