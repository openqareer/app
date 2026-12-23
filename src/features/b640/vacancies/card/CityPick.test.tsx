// @vitest-environment jsdom
import { act } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { mount } from '../../kit/testDom';
import { rowGeoCities } from '../format';
import { makeItem } from '../list/fixtures';
import { CityPick } from './CityPick';

const PLACES = [
  { city: 'Москва', location: 'Москва', vacancyId: 'cluster-a' },
  { city: 'Казань', location: 'Казань', vacancyId: 'cluster-b' },
  { city: 'Тверь', location: 'Тверь', vacancyId: 'cluster-c' },
];

const choose = (select: HTMLSelectElement, value: string) =>
  act(() => {
    select.value = value;
    select.dispatchEvent(new Event('change', { bubbles: true }));
  });

describe('B879: выбор города на карточке', () => {
  it('называет город открытой записи и «ещё N»', () => {
    const view = mount(<CityPick vacancyId="cluster-a" places={PLACES} />);
    expect(view.container.querySelector('.v4-city-t')!.textContent).toBe('Москва и ещё 2');
    const select = view.container.querySelector('select')!;
    expect(select.getAttribute('aria-label')).toBe('Город вакансии');
    expect([...select.options].map((o) => o.textContent)).toEqual(['Казань', 'Москва', 'Тверь']);
    expect(select.value).toBe('cluster-a');
    view.unmount();
  });

  it('смена города меняет адрес на месте: шага в истории нет, откуда пришли — помнится', () => {
    window.history.replaceState({ b640: 'из списка' }, '', '/app/vacancies/cluster-a');
    const length = window.history.length;
    const moved = vi.fn();
    window.addEventListener('popstate', moved);
    const view = mount(<CityPick vacancyId="cluster-a" places={PLACES} />);
    choose(view.container.querySelector('select')!, 'cluster-b');
    expect(window.location.pathname).toBe('/app/vacancies/cluster-b');
    expect(window.history.length).toBe(length);
    expect(window.history.state).toEqual({ b640: 'из списка' });
    expect(moved).toHaveBeenCalledTimes(1);
    window.removeEventListener('popstate', moved);
    view.unmount();
  });
});

describe('B879: города в строке списка', () => {
  const base = makeItem({ id: 'cluster-a', location: 'Москва' });
  const withCities = (cities: string[]) => ({
    ...base,
    cluster: {
      ...base.cluster,
      places: cities.map((city) => ({ city, location: city, vacancyId: `cluster-${city}` })),
    },
  });

  it('через запятую; при большом числе — первые два и «ещё N»', () => {
    expect(rowGeoCities(withCities(['Москва', 'Казань', 'Тверь']))).toBe('Москва, Казань, Тверь');
    expect(rowGeoCities(withCities(['Москва', 'Казань', 'Тверь', 'Уфа', 'Омск']))).toBe(
      'Москва, Казань, ещё 3',
    );
  });

  it('один город и удалёнка — как раньше', () => {
    expect(rowGeoCities(base)).toBe('Москва');
    const many = withCities(['Москва', 'Казань']);
    const remote = {
      ...many,
      cluster: { ...many.cluster, isRemote: true, canonicalLocation: 'Remote' },
    };
    expect(rowGeoCities(remote)).toContain('Удалённо');
  });
});
