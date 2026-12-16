// @vitest-environment jsdom
import { act } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { mount } from '../../kit/testDom';
import { rowGeoCities } from '../format';
import { makeItem } from '../list/fixtures';
import { CityPick } from './CityPick';

const navigate = vi.fn();
vi.mock('../../shell/ShellContext', () => ({ useShell: () => ({ navigate }) }));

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
  it('без выбранного — «3 города»; выбор открывает запись этого города', () => {
    const view = mount(<CityPick vacancyId="cluster-a" places={PLACES} />);
    const text = () => view.container.querySelector('.v4-city-t')!.textContent;
    expect(text()).toBe('3 города');
    const select = view.container.querySelector('select')!;
    expect(select.getAttribute('aria-label')).toBe('Город вакансии');
    expect([...select.options].filter((o) => !o.disabled).map((o) => o.textContent)).toEqual([
      'Казань',
      'Москва',
      'Тверь',
    ]);
    choose(select, 'cluster-b');
    expect(navigate).toHaveBeenCalledWith('/app/vacancies/cluster-b');
    view.unmount();
    const next = mount(<CityPick vacancyId="cluster-b" places={PLACES} />);
    expect(next.container.querySelector('.v4-city-t')!.textContent).toBe('Казань');
    next.unmount();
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
