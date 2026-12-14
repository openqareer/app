import { randomUUID } from 'node:crypto';
import { describe, expect, it, vi } from 'vitest';
import { config } from '../appTestHarness';
import type { RoleSkillAssessmentRun } from '../domain/roleSkillAssessment';
import {
  BASE_PATH,
  CASE_ANSWER,
  completeDialogue,
  createRig,
  decideSuggestions,
  ORIGIN,
  runFrom,
  startRun,
} from './roleSkillAssessmentRouteTestRig';

/** B851: пересмотр оценки можно отозвать, пока итог не пришёл. */
async function evaluatedRun(usernames: string[] = ['flagged.test']) {
  const rig = await createRig(8, false, {
    extraDeps: { config: { ...config, cabinetB640Usernames: usernames } },
  });
  const original = rig.deps.authService.authenticate;
  rig.deps.authService.authenticate = vi.fn((token: string | undefined) => {
    const principal = original(token as string);
    return principal ? { ...principal, username: 'flagged.test', email: null } : null;
  }) as typeof original;
  const headers = { cookie: `openqareer_session=${rig.cookieToken}`, origin: ORIGIN };
  let run = await completeDialogue(rig, await startRun(rig));
  run = runFrom(await decideSuggestions(rig, run, new Set()));
  const caseId = run.cases[0]!.assessmentCase.id;
  const post = (path: string, payload: Record<string, unknown>) =>
    rig.app.inject({
      method: 'POST',
      url: `${BASE_PATH}/${run.id}/cases/${caseId}/${path}`,
      headers,
      payload,
    });
  run = runFrom(
    await post('answer', {
      expectedRevision: run.revision,
      requestId: randomUUID(),
      answer: CASE_ANSWER,
    }),
  );
  const appeal = (current: RoleSkillAssessmentRun, requestId: string) =>
    post('appeal', {
      expectedRevision: current.revision,
      requestId,
      reason: 'Оценка пропустила исходный контекст.',
    });
  const withdraw = (appealRequestId: string, requestId: string = randomUUID()) =>
    post('appeal/withdraw', { requestId, appealRequestId });
  const stored = () => rig.store.roleSkillAssessments.get(rig.candidate.id, run.id)!;
  /** Следующий ответ модели придёт только после `release`. */
  const holdModel = () => {
    const createTurn = rig.provider.createTurn;
    const answer = createTurn.getMockImplementation()!;
    let release = () => undefined as void;
    const gate = new Promise<void>((resolve) => (release = resolve));
    createTurn.mockImplementationOnce(async (...args) => {
      await gate;
      return answer(...args);
    });
    return () => release();
  };
  return { run, appeal, withdraw, stored, holdModel };
}

async function pendingAppeal() {
  const rig = await evaluatedRun();
  const release = rig.holdModel();
  const requestId = randomUUID();
  const response = rig.appeal(rig.run, requestId);
  await vi.waitFor(() => expect(rig.stored().modelError?.action).toBe('appeal'));
  return { ...rig, release, requestId, response };
}

describe('B851: «Отозвать» пересмотр оценки', () => {
  it('возвращает прежний итог, а поздний ответ модели не записывается', async () => {
    const { run, withdraw, stored, release, requestId, response } = await pendingAppeal();
    const withdrawn = await withdraw(requestId);
    expect(withdrawn.statusCode).toBe(200);
    const next = runFrom(withdrawn);
    expect(next.status).toBe(run.status);
    expect(next.modelError).toBeNull();
    expect(next.cases[0]!.evaluation).toEqual(run.cases[0]!.evaluation);
    expect(next.cases[0]!.appealReason).toBeNull();
    release();
    expect((await response).statusCode).toBe(409);
    expect(stored().revision).toBe(next.revision);
    expect(stored().cases[0]!.evaluationHistory).toHaveLength(0);
  });

  it('после отзыва пересмотр можно отправить снова, не дожидаясь прежнего ответа', async () => {
    const { withdraw, appeal, stored, release, requestId, response } = await pendingAppeal();
    await withdraw(requestId);
    const again = await appeal(stored(), randomUUID());
    expect(again.statusCode).toBe(200);
    expect(runFrom(again).cases[0]!.evaluationHistory).toHaveLength(1);
    release();
    await response;
  });

  it('пока отозванный запрос к модели не вернулся, второй отзыв не плодит новые', async () => {
    const { withdraw, appeal, stored, holdModel, release, requestId, response } =
      await pendingAppeal();
    await withdraw(requestId);
    const releaseSecond = holdModel();
    const secondId = randomUUID();
    const second = appeal(stored(), secondId);
    await vi.waitFor(() => expect(stored().modelError?.action).toBe('appeal'));
    expect((await withdraw(secondId)).statusCode).toBe(409);
    release();
    await response;
    expect((await withdraw(secondId)).statusCode).toBe(200);
    releaseSecond();
    await second;
  });

  it('повтор отзыва отвечает тем же, отозвать готовый итог нельзя', async () => {
    const { run, appeal, withdraw } = await evaluatedRun();
    const requestId = randomUUID();
    const done = runFrom(await appeal(run, requestId));
    expect(done.modelError).toBeNull();
    expect((await withdraw(requestId)).statusCode).toBe(409);

    const pending = await pendingAppeal();
    const withdrawId = randomUUID();
    const first = await pending.withdraw(pending.requestId, withdrawId);
    const second = await pending.withdraw(pending.requestId, withdrawId);
    expect(second.statusCode).toBe(200);
    expect(runFrom(second).revision).toBe(runFrom(first).revision);
    pending.release();
    await pending.response;
  });

  it('адрес закрыт без флага кабинета', async () => {
    const { run, appeal, withdraw } = await evaluatedRun([]);
    const requestId = randomUUID();
    await appeal(run, requestId);
    expect((await withdraw(requestId)).statusCode).toBe(404);
  });
});
