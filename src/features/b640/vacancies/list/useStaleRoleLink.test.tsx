// @vitest-environment jsdom
import { act } from 'react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { mount, type Mounted } from '../../kit/testDom';
import { useStaleRoleLink } from './useStaleRoleLink';

const env = vi.hoisted(() => ({ search: '', navigate: vi.fn(), campaign: vi.fn() }));
vi.mock('../../shell/ShellContext', () => ({
  useShell: () => ({ search: env.search, navigate: env.navigate }),
}));
vi.mock('../../../coach/matchedVacancyApi', () => ({ getCandidateCampaign: env.campaign }));

const resetFilters = vi.fn();
let view: Mounted | null = null;
beforeEach(() => {
  vi.clearAllMocks();
  env.search = `?role=${encodeURIComponent('CTO')}`;
  env.campaign.mockResolvedValue({ roles: { value: ['Архитектор'] } });
});
afterEach(() => view?.unmount());

function Probe({ failed }: { readonly failed: boolean }) {
  useStaleRoleLink({ pool: { failed }, resetFilters });
  return null;
}

async function open(failed: boolean) {
  view = mount(<Probe failed={failed} />);
  await act(async () => undefined);
}

it('роли из адреса в поиске нет: фильтр снят, открыта подборка по ролям поиска', async () => {
  await open(true);
  expect(resetFilters).toHaveBeenCalledTimes(1);
  expect(env.navigate).toHaveBeenCalledWith('/app/vacancies');
});

it('роль в поиске, а чтение сорвалось: фильтр и ошибка с «Повторить» остаются', async () => {
  env.campaign.mockResolvedValue({ roles: { value: ['cto'] } });
  await open(true);
  expect(resetFilters).not.toHaveBeenCalled();
});

it('список прочитан, роли в адресе нет или кампания не ответила: ничего не меняем', async () => {
  await open(false);
  expect(env.campaign).not.toHaveBeenCalled();
  view!.unmount();
  env.campaign.mockRejectedValue(new Error('сбой'));
  await open(true);
  view!.unmount();
  env.search = '';
  await open(true);
  expect(resetFilters).not.toHaveBeenCalled();
  expect(env.navigate).not.toHaveBeenCalled();
});
