// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import { mount } from '../../kit/testDom';
import { makeItem } from './fixtures';
import { useApplyTarget } from './useApplyTarget';

vi.mock('../../../coach/coachApi', () => ({
  getDecisionProfile: () => Promise.resolve({ searchLocations: ['Казань'] }),
}));

const base = makeItem({ id: 'cluster-a' });
const places = [
  { city: 'Москва', location: 'Москва', vacancyId: 'cluster-a' },
  { city: 'Казань', location: 'Казань', vacancyId: 'cluster-b' },
];

function Target({ several }: { several: boolean }) {
  return <p>{useApplyTarget(several ? { ...base.cluster, places } : base.cluster)}</p>;
}

describe('B879: «Откликнуться» в строке списка', () => {
  it('идёт в город из географии кандидата — тот же, что откроет карточка', async () => {
    const view = mount(<Target several />);
    await vi.waitFor(() => expect(view.container.textContent).toBe('cluster-b'));
    view.unmount();
  });

  it('один город — запись самой строки', () => {
    const view = mount(<Target several={false} />);
    expect(view.container.textContent).toBe('cluster-a');
    view.unmount();
  });
});
