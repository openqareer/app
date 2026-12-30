import { describe, expect, it } from 'vitest';
import type { UnifiedVacancy } from '../domain/unifiedVacancy';
import { createClusterFromVacancy } from '../vacancies/vacancyDeduplicator';
import type { MatchedVacancyItem } from '../vacancies/multiSourceVacancyEngine';
import type { AutoApplyVacancy } from '../candidate/autoApplyFill';
import { createWorkRightFilter, needsWorkCountries } from './autoApplyWorkRight';
import type { RouteDeps } from './deps';

const MOSCOW = { location: 'Москва', isRemote: false };
const DUBAI = { location: 'Дубай, ОАЭ', isRemote: false };
const US_REMOTE = { location: 'Remote', isRemote: true, description: 'Location: Remote (U.S.-based). You will lead operations.' };

const record = (id: string, change: object): UnifiedVacancy =>
  ({
    id, title: 'COO', company: 'Acme', description: 'Lead operations.', requiredSkills: [], url: `https://jobs.lever.co/acme/${id}`,
    provenance: { sourceId: 'src', sourceName: 'src', sourceType: 'json_api', sourceUrl: `https://jobs.lever.co/acme/${id}`, externalId: id, observedAt: '2026-12-20T00:00:00.000Z' },
    publishedAt: '2026-12-20T00:00:00.000Z', status: 'active', ...change,
  }) as unknown as UnifiedVacancy;

function stand(records: readonly UnifiedVacancy[]) {
  let profile: object | null = null;
  const deps = {
    candidateStore: { decisionProfileRepo: { get: () => profile } },
    multiSourceEngine: { getVacancy: (id: string) => records.find((one) => one.id === id) },
  } as unknown as RouteDeps;
  const items = records.map((one) => ({ cluster: createClusterFromVacancy(one) }) as unknown as MatchedVacancyItem);
  const pass = () => {
    const filter = createWorkRightFilter(deps, 'alice');
    const taken = items.filter((item) => filter.choose(item, () => ({ clusterId: item.cluster.id }) as AutoApplyVacancy));
    filter.done();
    return taken.map(({ cluster }) => cluster.id);
  };
  return { pass, needs: () => needsWorkCountries(deps, 'alice'), setProfile: (next: object | null) => void (profile = next) };
}

describe('B922: автоотклик только туда, где кандидат вправе работать', () => {
  it('без данных уходит только Россия; ОАЭ и удалёнка «U.S.-based» пропущены, кандидата просят назвать страны', () => {
    const h = stand([record('ru', MOSCOW), record('ae', DUBAI), record('us', US_REMOTE)]);
    expect(h.needs()).toBe(false);
    expect(h.pass()).toEqual(['cluster-ru']);
    expect(h.needs()).toBe(true);
  });

  it('страны названы: просьбы нет сразу, не дожидаясь прохода', () => {
    const h = stand([record('ru', MOSCOW), record('ae', DUBAI)]);
    h.pass();
    h.setProfile({ citizenship: [], workRights: [{ country: 'AE', status: 'authorized' }] });
    expect(h.needs()).toBe(false);
    expect(h.pass()).toEqual(['cluster-ru', 'cluster-ae']);
    expect(h.needs()).toBe(false);
  });

  it('страны названы, но подошли не все вакансии: второй раз не просим', () => {
    const h = stand([record('ru', MOSCOW), record('ae', DUBAI)]);
    h.setProfile({ citizenship: ['РФ'] });
    expect(h.pass()).toEqual(['cluster-ru']);
    expect(h.needs()).toBe(false);
  });

  it('страны названы, а пропущено всё: автоотклик молчит, поэтому просьба видна', () => {
    const h = stand([record('ae', DUBAI)]);
    h.setProfile({ citizenship: ['РФ'] });
    expect(h.pass()).toEqual([]);
    expect(h.needs()).toBe(true);
  });

  it('пропускать нечего — просьбы нет', () => {
    const h = stand([record('ru', MOSCOW)]);
    h.pass();
    expect(h.needs()).toBe(false);
  });

  it('карточка из нескольких записей: место, где работать нельзя, не выбирается', () => {
    const [ru, ae] = [record('ru', MOSCOW), record('ae', DUBAI)];
    const h = stand([ru, ae]);
    void h;
    const deps = { candidateStore: { decisionProfileRepo: { get: () => null } }, multiSourceEngine: { getVacancy: () => ru } } as unknown as RouteDeps;
    const filter = createWorkRightFilter(deps, 'bob');
    const suits = filter.suits(() => true);
    expect([ru, ae].map(suits)).toEqual([true, false]);
    expect(filter.suits(() => null)(ru)).toBeNull();
    expect(filter.suits(() => false)(ae)).toBe(false);
  });
});
