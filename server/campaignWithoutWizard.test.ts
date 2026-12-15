import { describe, expect, it } from 'vitest';
import { candidateAuthorization, createApp } from './appTestHarness';

/**
 * B863: роль, выбранная человеком, который не прошёл мастер знакомства, не упирается в 409
 * `candidate_workspace_required`. Сервер заводит запись-заготовку; она не считается пройденным
 * мастером, и последующее прохождение мастера роль не стирает.
 */
const origin = 'http://localhost:3000';

const wizardAnswers = {
  careerGoal: 'find-job' as const,
  resumeText: 'Синтетический кандидат: руководила продуктом в финтехе.',
  resumeSource: 'text' as const,
  targetDirection: 'Senior Product Manager',
  regions: ['eu'] as const,
  currentSituation: 'Ищу работу за рубежом.',
  constraints: 'Только удалённо.',
  urgency: 'active' as const,
};

async function setup() {
  const app = await createApp();
  const headers = { authorization: candidateAuthorization(app), origin };
  return { app, headers };
}

function readWorkspace(
  app: Awaited<ReturnType<typeof createApp>>,
  headers: Record<string, string>,
) {
  return app.inject({ method: 'GET', url: '/api/v1/candidate/workspace', headers });
}

describe('выбор роли без пройденного мастера (B863)', () => {
  it('POST /campaign без записи отвечает 200, роль читается и мастер остаётся непройденным', async () => {
    const { app, headers } = await setup();

    const saved = await app.inject({
      method: 'POST',
      url: '/api/v1/candidate/campaign',
      headers,
      payload: { roles: ['Product manager'], regions: ['ru'] },
    });
    expect(saved.statusCode).toBe(200);
    expect(saved.json().data.roles).toMatchObject({
      value: ['Product manager'],
      origin: 'explicit',
    });

    const read = await app.inject({ method: 'GET', url: '/api/v1/candidate/campaign', headers });
    expect(read.json().data.roles.value).toEqual(['Product manager']);
    // Заготовка не ответы мастера: клиент по-прежнему видит «записи нет» и ведёт в мастер.
    expect((await readWorkspace(app, headers)).json().data).toBeNull();
  });

  it('мастер после выбора роли не стирает роль и сам засчитывается пройденным', async () => {
    const { app, headers } = await setup();
    await app.inject({
      method: 'POST',
      url: '/api/v1/candidate/campaign',
      headers,
      payload: { roles: ['Product manager'], regions: ['ru'] },
    });

    const completed = await app.inject({
      method: 'POST',
      url: '/api/v1/candidate/workspace/complete',
      headers,
      payload: { workspace: wizardAnswers },
    });
    expect(completed.statusCode).toBe(200);

    const read = (await readWorkspace(app, headers)).json().data;
    expect(read).toMatchObject({ targetDirection: 'Senior Product Manager', urgency: 'active' });
    expect(read.placeholder).toBeUndefined();
    const campaign = await app.inject({
      method: 'GET',
      url: '/api/v1/candidate/campaign',
      headers,
    });
    expect(campaign.json().data.roles.value).toEqual(['Product manager']);
  });

  it('PUT ответов мастера снимает заготовку и тоже оставляет роль', async () => {
    const { app, headers } = await setup();
    await app.inject({
      method: 'POST',
      url: '/api/v1/candidate/campaign',
      headers,
      payload: { roles: ['Product manager'], regions: ['ru'] },
    });
    const saved = await app.inject({
      method: 'PUT',
      url: '/api/v1/candidate/workspace',
      headers,
      payload: { workspace: wizardAnswers },
    });
    expect(saved.statusCode).toBe(200);
    const read = (await readWorkspace(app, headers)).json().data;
    expect(read).toMatchObject({ targetDirection: 'Senior Product Manager' });
    expect(read.placeholder).toBeUndefined();
    const campaign = await app.inject({
      method: 'GET',
      url: '/api/v1/candidate/campaign',
      headers,
    });
    expect(campaign.json().data.roles.value).toEqual(['Product manager']);
  });

  it('роль «Карьеры» добавляется без записи рабочего пространства', async () => {
    const { app, headers } = await setup();
    const added = await app.inject({
      method: 'POST',
      url: '/api/v1/candidate/career-roles',
      headers,
      payload: { action: 'add', title: 'Head of Product' },
    });
    expect(added.statusCode).toBe(200);
    expect(added.json().data.roles.value).toEqual(['Head of Product']);
    expect((await readWorkspace(app, headers)).json().data).toBeNull();
  });

  it('«Сегодня»: скрыть полосу изменений и отложить действие без записи — 200', async () => {
    const { app, headers } = await setup();
    const dismissed = await app.inject({
      method: 'POST',
      url: '/api/v1/candidate/today/changes/dismiss',
      headers,
    });
    expect(dismissed.statusCode).toBe(200);
    const deferred = await app.inject({
      method: 'POST',
      url: '/api/v1/candidate/today/action-defer',
      headers,
      payload: { actionId: '0123456789abcdef', tz: 'Europe/Moscow' },
    });
    expect(deferred.statusCode).toBe(200);
    expect((await readWorkspace(app, headers)).json().data).toBeNull();
  });
});
