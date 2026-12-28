import { describe, expect, it } from 'vitest';
import type { UnifiedVacancy } from '../domain/unifiedVacancy';
import { preferredApplySource } from '../../shared/hhVacancySource';
import { cardOwnRecord } from './cardOwnRecord';
import { withOwnSources } from './hhApplySources';
import { createClusterFromVacancy } from './vacancyDeduplicator';
import { resolveVacancyApplyTarget } from './vacancyApplyTarget';

const TEXT = Array.from({ length: 60 }, (_, index) => `задача${index}`).join(' ');
const OTHER_TEXT = Array.from({ length: 60 }, (_, index) => `обязанность${index}`).join(' ');

function posting(
  sourceId: string,
  externalId: string,
  url: string,
  part: Partial<UnifiedVacancy>,
): UnifiedVacancy {
  return {
    id: `${sourceId}:${externalId}`,
    fingerprint: externalId,
    title: 'Финансовый аналитик',
    company: 'Acme',
    location: 'Москва',
    isRemote: false,
    description: TEXT,
    requiredSkills: [],
    url,
    provenance: { sourceType: 'json_api', sourceId, externalId, sourceUrl: url, observedAt: '' },
    publishedAt: '2026-11-22T00:00:00.000Z',
    status: 'active',
    ...part,
  };
}
const GETMATCH_URL = 'https://getmatch.ru/vacancies/34995';
const getmatch = (part: Partial<UnifiedVacancy> = {}) =>
  posting('src-fh-getmatch', '34995', GETMATCH_URL, part);
const hh = (part: Partial<UnifiedVacancy> = {}) =>
  posting('src-hh-search', '138522719', 'https://hh.ru/vacancy/138522719', part);

function route(own: UnifiedVacancy, other: UnifiedVacancy, known = true) {
  const cluster = {
    ...createClusterFromVacancy(own),
    sources: [own.provenance, other.provenance],
  };
  const read = (id: string) => [own, ...(known ? [other] : [])].find((item) => item.id === id);
  const result = withOwnSources(cluster, read);
  return {
    ...preferredApplySource(result),
    target: resolveVacancyApplyTarget({ getVacancy: read }, result)?.url,
  };
}

describe('B787: hh.ru — площадка отклика только у той же вакансии', () => {
  it('те же компания, должность и место — hh.ru', () => {
    expect(route(getmatch(), hh({ location: 'Москва (м. Технопарк), Россия' })).hh).toBe(true);
    const remote = { isRemote: true, location: 'Весь мир' };
    expect(route(getmatch(remote), hh({ isRemote: true })).hh).toBe(true);
  });

  it.each<[string, UnifiedVacancy, UnifiedVacancy]>([
    ['другая должность', getmatch(), hh({ title: 'Системный аналитик' })],
    ['название-продолжение', getmatch(), hh({ title: 'Финансовый аналитик SQL' })],
    ['другое место', getmatch(), hh({ location: 'Минск' })],
    ['место не названо у одной', getmatch(), hh({ location: undefined })],
    ['удалённая только одна', getmatch({ isRemote: true, location: 'Весь мир' }), hh()],
    ['другая компания', getmatch(), hh({ company: 'Beta' })],
    ['другой текст', getmatch(), hh({ description: OTHER_TEXT })],
    ['текст не прочитан', getmatch(), hh({ description: '' })],
    ['снята', getmatch(), hh({ status: 'archived' })],
  ])('%s — собственная запись карточки', (_, own, other) => {
    expect(route(own, other)).toMatchObject({ hh: false, url: GETMATCH_URL, target: GETMATCH_URL });
  });

  it('записи hh.ru в пуле нет — сверить нечем', () => {
    expect(route(getmatch(), hh(), false).hh).toBe(false);
  });

  it('строка hh.ru остаётся на hh.ru', () => {
    expect(route(hh(), getmatch({ location: 'Минск' }))).toMatchObject({
      hh: true,
      url: 'https://hh.ru/vacancy/138522719',
    });
  });
});

describe('письмо и адрес отклика — из одной записи карточки', () => {
  const card = (own: UnifiedVacancy, ...others: UnifiedVacancy[]) => ({
    ...createClusterFromVacancy(own),
    sources: [own, ...others].map((item) => item.provenance),
  });
  const reader =
    (...records: UnifiedVacancy[]) =>
    (id: string) =>
      records.find((item) => item.id === id);
  const second = (part: Partial<UnifiedVacancy> = {}) =>
    posting('src-hh-search', '139910136', 'https://hh.ru/vacancy/139910136', {
      description: OTHER_TEXT,
      ...part,
    });

  it('две вакансии с одним названием: адрес той, чей текст в письме', () => {
    const stored = { ...card(second(), hh()), sources: [hh().provenance, second().provenance] };
    const result = withOwnSources(stored, reader(hh(), second()));
    expect(cardOwnRecord(stored, reader(hh(), second()))?.description).toBe(OTHER_TEXT);
    expect(preferredApplySource(result).url).toBe(second().url);
    expect(result.sources.map((item) => item.externalId)).toEqual(['139910136']);
  });

  it('основная запись снята: и письмо, и адрес — у заменившей', () => {
    const stored = { ...card(hh(), second()), textRecordId: second().id };
    const read = reader(second());
    expect(cardOwnRecord(stored, read)?.id).toBe(second().id);
    const result = withOwnSources(stored, read);
    expect(preferredApplySource(result).url).toBe(second().url);
    expect(resolveVacancyApplyTarget({ getVacancy: read }, result)?.url).toBe(second().url);
  });

  it('своя непрочитанная запись hh.ru остаётся способом отклика', () => {
    const own = hh({ description: '' });
    const result = withOwnSources(card(own, second()), reader(own, second()));
    expect(preferredApplySource(result)).toMatchObject({ hh: true, url: own.url });
  });

  it('основная ссылка чужой вакансии уступает ссылке своей записи, двойника — остаётся', () => {
    const site = (description: string) =>
      posting('ats-lever-acme', '1', 'https://jobs.lever.co/acme/1', { description });
    const primary = (other: UnifiedVacancy) =>
      withOwnSources(
        { ...card(getmatch(), other), primaryUrl: other.url },
        reader(getmatch(), other),
      ).primaryUrl;
    expect(primary(site(OTHER_TEXT))).toBe(GETMATCH_URL);
    expect(primary(site(TEXT))).toBe('https://jobs.lever.co/acme/1');
  });
});
