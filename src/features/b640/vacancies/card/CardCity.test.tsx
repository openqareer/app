// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import { mount } from '../../kit/testDom';
import { makeItem } from '../list/fixtures';
import { CardScreen } from './CardScreen';

const places = [
  { city: 'Москва', location: 'Москва', vacancyId: 'cluster-a' },
  { city: 'Казань', location: 'Казань', vacancyId: 'cluster-b' },
];
const base = makeItem({ id: 'cluster-a' });
const item = { ...base, cluster: { ...base.cluster, places } };

const card = { load: 'ready' as string, item: item as unknown };
vi.mock('./useCardData', () => ({
  useCardData: () => ({ ...card, links: { byCluster: new Map(), loading: false } }),
}));
vi.mock('../../shell/ShellContext', () => ({ useScreenChrome: () => undefined }));
vi.mock('../../account/useDesktopWidth', () => ({ useDesktopWidth: () => true }));
vi.mock('../../career/useNarrowScreen', () => ({ useNarrowScreen: () => false }));
vi.mock('./desktop/DesktopCard', () => ({
  DesktopCard: () => <p>карточка</p>,
  DesktopNotice: () => <p>загрузка</p>,
}));
vi.mock('../../../coach/coachApi', () => ({
  getDecisionProfile: () => Promise.resolve({ searchLocations: ['Казань'] }),
}));

describe('B879: карточка открывает город кандидата', () => {
  it('запись другого города не показывается — адрес меняется на месте', async () => {
    window.history.replaceState(null, '', '/app/vacancies/cluster-a');
    const length = window.history.length;
    const view = mount(<CardScreen vacancyId="cluster-a" />);
    expect(view.container.textContent).toBe('загрузка');
    await vi.waitFor(() => expect(window.location.pathname).toBe('/app/vacancies/cluster-b'));
    expect(window.history.length).toBe(length);
    expect(view.container.textContent).toBe('загрузка');
    view.unmount();
  });

  it('запись города не прочиталась — выбор города остаётся', () => {
    Object.assign(card, { load: 'failed', item: undefined });
    const view = mount(<CardScreen vacancyId="cluster-b" />);
    expect(view.container.querySelector('.v4-city-t')!.textContent).toBe('Казань и ещё 1');
    view.unmount();
  });
});
