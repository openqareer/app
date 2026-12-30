import { afterEach, describe, expect, it } from 'vitest';
import { SqliteCandidateActionRepository } from '../candidate/sqliteCandidateActionRepository';
import { sentVacancyKeys, vacancyKeys } from './vacancyKeys';

const TITLE = 'Финансовый директор';
const AT = '2026-12-30T09:00:00.000Z';
const keys = (company: string, title = TITLE) => vacancyKeys({ company, title });
const meet = (left: string, right: string) => keys(left).some((key) => keys(right).includes(key));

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
  ])('«%s» и «%s» — одна компания', (left, right) => {
    expect(meet(left, right)).toBe(true);
  });

  it.each([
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

  it('прежний ключ остаётся, новый стоит рядом; имени без формы второй ключ не нужен', () => {
    expect(keys('ООО Ромашка')).toEqual([
      'job:ооо ромашка|финансовый директор',
      'job:ромашка|финансовый директор',
    ]);
    expect(keys('Ромашка')).toEqual(['job:ромашка|финансовый директор']);
  });

  it('старая отправленная карточка с формой узнаётся по вакансии без неё', () => {
    const sent = sentVacancyKeys([
      { stage: 'applied', appliedAt: AT, clusterId: 'a', vacancy: { title: TITLE, company: 'ООО Ромашка' } },
    ]);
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
  ])('старый ключ «%s» находит вакансию «%s»', (oldKey, company) => {
    actions = new SqliteCandidateActionRepository({ databasePath: ':memory:' });
    expect(actions.reserveVacancy('candidate', 'before', [oldKey], AT)).toBe(true);
    expect(actions.isVacancyTaken('candidate', 'after', keys(company))).toBe(true);
    expect(actions.reserveVacancy('candidate', 'after', keys(company), AT)).toBe(false);
    expect(actions.reserveVacancy('candidate', 'after', keys('ООО Василёк'), AT)).toBe(true);
  });
});
