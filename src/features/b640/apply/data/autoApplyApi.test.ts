import { beforeEach, describe, expect, it, vi } from 'vitest';
import { claimAutoApply, takeFromAutoApply, takeLinkedinByHand } from './autoApplyApi';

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
    await expect(takeFromAutoApply('v1')).resolves.toBe('taken');
    expect(fetchMock.mock.calls[0]![1]).toMatchObject({ method: 'POST', body: '{"vacancyId":"v1"}' });
    answer(404, { error: { code: 'route_not_found', message: 'Такого API-маршрута нет.' } });
    await expect(takeFromAutoApply('v1')).resolves.toBe('taken');
  });

  it('отклик мог уйти раньше: повтор — по слову кандидата', async () => {
    answer(409, { error: { code: 'auto_apply_unconfirmed', message: 'Отклик не подтверждён' } });
    await expect(takeFromAutoApply('v1')).resolves.toBe('unknown');
    answer(409, { error: { code: 'auto_apply_sent', message: 'Отклик отправлен' } });
    await expect(takeFromAutoApply('v1', true)).resolves.toBe('sent');
    answer(200, { data: { taken: true } });
    await takeFromAutoApply('v1', true);
    expect(fetchMock.mock.lastCall![1]).toMatchObject({ body: '{"vacancyId":"v1","repeat":true}' });
  });

  it('отклик уже отправляется или сервер не ответил: нажимать нельзя', async () => {
    answer(409, { error: { code: 'auto_apply_running', message: 'Отклик на эту вакансию уже отправляется.' } });
    await expect(takeFromAutoApply('v1')).rejects.toMatchObject({ code: 'auto_apply_running' });
    answer(500, {});
    await expect(takeFromAutoApply('v1')).rejects.toThrow();
  });
});

describe('B922: кандидат отвечает в LinkedIn сам', () => {
  it('автоотклик снимается до заполнения формы; повтор — только по слову кандидата', async () => {
    answer(200, { data: { taken: true } });
    await expect(takeLinkedinByHand('v1', false)).resolves.toBe('taken');
    expect(fetchMock.mock.lastCall![1]).toMatchObject({ body: '{"vacancyId":"v1","platform":"linkedin"}' });
    answer(200, { data: { taken: true } });
    await expect(takeLinkedinByHand('v1', true)).resolves.toBe('taken');
    expect(fetchMock.mock.lastCall![1]).toMatchObject({ body: '{"vacancyId":"v1","repeat":true,"platform":"linkedin"}' });
    answer(409, { error: { code: 'auto_apply_unconfirmed', message: 'Отклик не подтверждён' } });
    await expect(takeLinkedinByHand('v1', false)).resolves.toBe('unknown');
    answer(409, { error: { code: 'auto_apply_sent', message: 'Отклик отправлен' } });
    // Прежний отклик LinkedIn покажет сам и второй не примет.
    await expect(takeLinkedinByHand('v1', false)).resolves.toBe('taken');
  });

  it('приложение само отправляет эту вакансию или сервер молчит: форма не открывается', async () => {
    answer(409, { error: { code: 'auto_apply_running', message: 'Отклик на эту вакансию уже отправляется.' } });
    await expect(takeLinkedinByHand('v1', false)).resolves.toBe('running');
    answer(500, {});
    await expect(takeLinkedinByHand('v1', false)).rejects.toThrow();
  });
});

describe('B922: новое приложение на прежнем сервере', () => {
  it('сервер не знает форм работодателей: задание берётся для остальных площадок', async () => {
    const reply = (status: number, body: unknown) =>
      new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
    fetchMock
      .mockResolvedValueOnce(reply(400, { error: { code: 'invalid_auto_apply_claim', message: 'Неверный запрос.' } }))
      .mockResolvedValueOnce(reply(200, { data: { task: null, nextCheckAt: null } }));
    await expect(claimAutoApply(['hh', 'linkedin', 'site'])).resolves.toEqual({ task: null, nextCheckAt: null });
    expect(JSON.parse(fetchMock.mock.calls[1]![1]!.body as string)).toMatchObject({ platforms: ['hh', 'linkedin'] });
  });

  it('другие отказы не повторяются', async () => {
    answer(500, {});
    await expect(claimAutoApply(['hh', 'site'])).rejects.toThrow();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
