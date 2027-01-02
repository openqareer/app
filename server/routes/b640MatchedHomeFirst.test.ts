import { afterEach, describe, expect, it } from 'vitest';
import { EMPTY_RESUME_DRAFT } from '../domain/resumeDraft';
import { createB640Harness, poolItem, type PoolRow } from '../testHelpers/b640VacancyHarness';

const LIST = '/api/v1/candidate/b640/matched-vacancies';
const closers: Array<() => Promise<void>> = [];
afterEach(async () => {
  for (const close of closers.splice(0)) await close();
});

/** Дата убывает по номеру: без правила «свои выше» порядок был бы 0, 1, 2… */
const row = (index: number, location: string, extra: Partial<PoolRow> = {}): PoolRow => ({
  id: `c-${index}`,
  title: 'Инженер данных',
  company: `Компания ${index}`,
  location,
  observedAt: new Date(Date.UTC(2026, 11, 30 - index)).toISOString(),
  ...extra,
});
const ROWS = [
  row(0, 'Denver, CO'), row(1, 'Berlin, Germany'), row(2, 'Казань'), row(3, 'Taipei, Taiwan'),
  row(4, 'Remote', { isRemote: true }), row(5, 'Chicago, IL, US'), row(6, 'Москва'),
];
const PLAIN = ['c-0', 'c-1', 'c-2', 'c-3', 'c-4', 'c-5', 'c-6'];
const HOME_FIRST = ['c-2', 'c-4', 'c-6', 'c-0', 'c-1', 'c-3', 'c-5'];

interface Answer {
  readonly data: readonly { readonly cluster: { readonly id: string } }[];
  readonly meta: { readonly total: number; readonly nextOffset: number | null };
}

async function setup(location?: string) {
  const harness = await createB640Harness({ pool: () => ROWS.map(poolItem) });
  closers.push(harness.close);
  const id = harness.candidateIds['flagged.test'];
  const live = (place: string) =>
    harness.candidates.saveResumeDraft(
      id,
      {
        ...EMPTY_RESUME_DRAFT,
        targetRole: 'Инженер данных',
        candidate: { ...EMPTY_RESUME_DRAFT.candidate, contact: { location: place } },
      } as never,
      [],
    );
  if (location) live(location);
  const read = async (query = ''): Promise<Answer> =>
    (await harness.get(`${LIST}${query}`, 'flagged.test')).json();
  const ids = async (query = '') => (await read(query)).data.map(({ cluster }) => cluster.id);
  return { harness, id, live, read, ids };
}

describe('GET b640/matched-vacancies: мест в условиях нет, город есть в профиле', () => {
  it('своя страна и удалёнка выше, число прежнее, страницы без повторов и пропусков', async () => {
    const { read, ids } = await setup('Москва');
    const whole = await read();
    expect(whole.data.map(({ cluster }) => cluster.id)).toEqual(HOME_FIRST);
    expect(whole.meta.total).toBe(ROWS.length);
    const pages = [];
    for (const offset of [0, 2, 4, 6]) pages.push(...(await ids(`?offset=${offset}&limit=2`)));
    expect(pages).toEqual(HOME_FIRST);
  });

  it('город в профиле сменился — порядок сразу новый; профиль без города порядок не меняет', async () => {
    const { live, ids } = await setup();
    expect(await ids()).toEqual(PLAIN);
    live('Москва');
    expect(await ids()).toEqual(HOME_FIRST);
    live('Berlin, Germany');
    expect((await ids()).slice(0, 2)).toEqual(['c-1', 'c-4']);
  });

  it('выбранный столбец и названные места важнее; условия поиска сами не заполняются', async () => {
    const { harness, id, ids } = await setup('Москва');
    expect(await ids('?sort=date&direction=desc')).toEqual(PLAIN);
    expect(harness.candidates.decisionProfileRepo.get(id)?.searchLocations ?? []).toEqual([]);
    harness.candidates.decisionProfileRepo.put(
      id,
      { citizenship: [], languages: [], workFormats: [], searchLocations: ['Берлин'] },
      '2026-12-31T00:00:00.000Z',
    );
    expect(await ids()).toEqual(['c-1']);
  });
});
