// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import { click, mount } from '../../kit/testDom';
import { makeItem } from './fixtures';
import { RowMenu, type RowMenuActions } from './RowMenu';

vi.mock('../../../coach/coachApi', () => ({
  getDecisionProfile: () => Promise.resolve({ searchLocations: ['Казань'] }),
}));
vi.mock('../../shell/ShellContext', () => ({ useShell: () => ({ navigate: vi.fn() }) }));

const base = makeItem({ id: 'cluster-a' });
const places = [
  { city: 'Москва', location: 'Москва', vacancyId: 'cluster-a' },
  { city: 'Казань', location: 'Казань', vacancyId: 'cluster-b' },
];
const item = { ...base, cluster: { ...base.cluster, places } };

describe('B879: «Уже откликнулись» из меню строки', () => {
  it('отмечает город, куда ушёл бы отклик', async () => {
    const applied = vi.fn(() => Promise.resolve());
    const actions = { applied } as unknown as RowMenuActions;
    const view = mount(
      <RowMenu item={item} initialView="applied" actions={actions} onClose={() => {}} />,
    );
    await vi.waitFor(() => Promise.resolve());
    await new Promise((done) => setTimeout(done, 0));
    click(view.container.querySelector('.va-m-foot button'));
    await vi.waitFor(() => expect(applied).toHaveBeenCalledWith(expect.any(String), 'cluster-b'));
    view.unmount();
  });
});
