import { describe, expect, it } from 'vitest';
import type { ApplicationView } from '../../applications/applicationsApi';
import { groupApplication, preferredVacancyId, rememberCity, savedEntry } from './cityChoice';
import { makeItem } from './list/fixtures';

/** Свои id на каждый тест: выбор человека живёт весь сеанс. */
function cluster(prefix: string) {
  const places = ['Москва', 'Казань', 'Орёл'].map((city, index) => ({
    city,
    location: city,
    vacancyId: `cluster-${prefix}${index}`,
  }));
  return { ...makeItem({ id: `cluster-${prefix}0` }).cluster, places };
}

const entry = (stage: string, starred = false) =>
  ({ id: `app-${stage}`, stage, starred }) as unknown as ApplicationView;

describe('B879: город по умолчанию', () => {
  const none = new Map<string, ApplicationView>();

  it('город из географии кандидата, иначе сама запись', () => {
    const vacancy = cluster('g');
    expect(preferredVacancyId(vacancy, none, ['Сочи', 'орел'])).toBe('cluster-g2');
    expect(preferredVacancyId(vacancy, none, ['Сочи'])).toBe('cluster-g0');
    expect(preferredVacancyId(vacancy, none, [])).toBe('cluster-g0');
  });

  it('отклик важнее географии, выбор человека важнее отклика', () => {
    const vacancy = cluster('a');
    const byCluster = new Map([['cluster-a1', entry('applied')]]);
    expect(preferredVacancyId(vacancy, byCluster, ['Орёл'])).toBe('cluster-a1');
    rememberCity('cluster-a2');
    expect(preferredVacancyId(vacancy, byCluster, [])).toBe('cluster-a2');
    rememberCity('cluster-a0');
    expect(preferredVacancyId(vacancy, byCluster, [])).toBe('cluster-a0');
  });
});

describe('B879: отметки общей строки', () => {
  it('отклик в другом городе виден на строке, а у записи другого города отклика нет', () => {
    const vacancy = cluster('m');
    const byCluster = new Map([['cluster-m1', entry('applied')]]);
    expect(groupApplication(byCluster, vacancy)?.stage).toBe('applied');
    // Карточка читает свою запись: в этом городе можно откликнуться отдельно.
    expect(byCluster.get('cluster-m0')).toBeUndefined();
    // А в городе с откликом карточка открывается по нему и повтора не предлагает.
    expect(preferredVacancyId(vacancy, byCluster, ['Москва'])).toBe('cluster-m1');
  });

  it('«сохранено» в другом городе меняет ту же карточку, а не заводит вторую', () => {
    const vacancy = cluster('s');
    const byCluster = new Map([['cluster-s2', entry('saved', true)]]);
    expect(groupApplication(byCluster, vacancy)?.id).toBe('app-saved');
    expect(savedEntry(byCluster, vacancy)?.id).toBe('app-saved');
  });

  it('отклик в своей записи не прячет звезду другого города', () => {
    const vacancy = cluster('t');
    const byCluster = new Map([
      ['cluster-t0', entry('applied')],
      ['cluster-t1', entry('saved', true)],
    ]);
    expect(groupApplication(byCluster, vacancy)?.stage).toBe('applied');
    expect(savedEntry(byCluster, vacancy)?.stage).toBe('saved');
    // Открытый отклик остаётся открытым, даже если раньше выбирали другой город.
    rememberCity('cluster-t2');
    expect(preferredVacancyId(vacancy, byCluster, [])).toBe('cluster-t0');
  });
});
