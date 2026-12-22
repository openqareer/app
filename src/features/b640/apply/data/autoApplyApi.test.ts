import { beforeEach, describe, expect, it, vi } from 'vitest';
import { takeFromAutoApply } from './autoApplyApi';

const fetchMock = vi.fn<typeof fetch>();
beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal('fetch', fetchMock);
});
const answer = (status: number, body: unknown) =>
  fetchMock.mockResolvedValue(new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } }));

describe('B922: кандидат отправляет форму сам', () => {
  it('автоотклик снят или автооткликов нет: нажимать можно', async () => {
    answer(200, { data: { taken: true } });
    await expect(takeFromAutoApply('v1')).resolves.toBeUndefined();
    expect(fetchMock.mock.calls[0]![1]).toMatchObject({ method: 'POST', body: '{"vacancyId":"v1"}' });
    answer(404, { error: { code: 'route_not_found', message: 'Такого API-маршрута нет.' } });
    await expect(takeFromAutoApply('v1')).resolves.toBeUndefined();
  });

  it('отклик уже отправляется или сервер не ответил: нажимать нельзя', async () => {
    answer(409, { error: { code: 'auto_apply_running', message: 'Отклик на эту вакансию уже отправляется.' } });
    await expect(takeFromAutoApply('v1')).rejects.toMatchObject({ code: 'auto_apply_running' });
    answer(500, {});
    await expect(takeFromAutoApply('v1')).rejects.toThrow();
  });
});
