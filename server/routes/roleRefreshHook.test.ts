import Fastify from 'fastify';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ROLE_REFRESH_PAUSE_MS } from '../vacancies/roleRefreshScheduler';
import { rebuildCampaignRoles } from '../vacancies/rebuildCampaignRoles';
import type { RouteDeps } from './deps';
import { registerRoleRefresh } from './roleRefreshHook';

vi.mock('../vacancies/rebuildCampaignRoles', () => ({
  rebuildCampaignRoles: vi.fn(async () => {}),
}));

beforeEach(() => vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] }));
afterEach(() => {
  vi.useRealTimers();
  vi.mocked(rebuildCampaignRoles).mockClear();
});

async function appWithHook() {
  const app = Fastify();
  registerRoleRefresh(app, {} as RouteDeps);
  app.route({
    method: ['GET', 'POST'],
    url: '/profile',
    handler: async (request) => {
      request.candidateId = 'candidate-1';
      return { ok: true };
    },
  });
  app.post('/refused', async (request, reply) => {
    request.candidateId = 'candidate-1';
    return reply.status(400).send({});
  });
  await app.ready();
  return app;
}

describe('B941: изменение профиля ставит пересчёт ролей', () => {
  it('удавшийся изменяющий запрос — пересчёт после паузы', async () => {
    const app = await appWithHook();

    await app.inject({ method: 'POST', url: '/profile' });
    await vi.advanceTimersByTimeAsync(ROLE_REFRESH_PAUSE_MS);

    expect(rebuildCampaignRoles).toHaveBeenCalledWith({}, 'candidate-1', expect.anything());
    await app.close();
  });

  it('чтение и отклонённый запрос ничего не запускают', async () => {
    const app = await appWithHook();

    await app.inject({ method: 'GET', url: '/profile' });
    await app.inject({ method: 'POST', url: '/refused' });
    await vi.advanceTimersByTimeAsync(ROLE_REFRESH_PAUSE_MS);

    expect(rebuildCampaignRoles).not.toHaveBeenCalled();
    await app.close();
  });
});
