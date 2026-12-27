import { expect, it, vi } from 'vitest';

const api = vi.hoisted(() => ({ apiFetch: vi.fn(), readDataObject: vi.fn() }));
vi.mock('../../../coach/apiClient', () => api);

const { closeManualApply } = await import('./manualApplyApi');

it.each([
  ['closed', { failureCode: 'vacancy_closed' }],
  ['skip', {}],
] as const)('отклик выходит из очереди: %s', async (how, body) => {
  await closeManualApply('v1', how);
  const [path, request] = api.apiFetch.mock.lastCall!;
  expect(path).toContain(`/v1/${how}`);
  expect(JSON.parse(request.body)).toEqual(body);
});
