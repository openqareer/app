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
import { normalizeCaseFacts } from './roleSkillCaseFacts';

const FACT = {
  domain: 'skill',
  statement: 'Сравнивает конверсию с контрольной группой',
  sourceExcerpt: 'сравнила конверсию с контрольной группой',
};
const FACTS_JSON = JSON.stringify({
  facts: [
    FACT,
    { domain: 'outcome', statement: 'Выдуманный результат', sourceExcerpt: 'нет такой цитаты' },
  ],
});

async function answered(factsJson?: string) {
  const rig = await createRig(8, false, {
    extraDeps: { config: { ...config, cabinetB640Usernames: ['flagged.test'] } },
    factsJson,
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
  run = runFrom(
    await rig.app.inject({
      method: 'POST',
      url: `${BASE_PATH}/${run.id}/cases/${caseId}/answer`,
      headers,
      payload: { expectedRevision: run.revision, requestId: randomUUID(), answer: CASE_ANSWER },
    }),
  );
  const send = (current: RoleSkillAssessmentRun, factIds: string[]) =>
    rig.app.inject({
      method: 'POST',
      url: `${BASE_PATH}/${run.id}/cases/${caseId}/facts`,
      headers,
      payload: { expectedRevision: current.revision, requestId: randomUUID(), factIds },
    });
  return { rig, run, send };
}

describe('B851: «Что добавить в профиль» после ответа на кейс', () => {
  it('в карточку попадают только факты с дословной цитатой из ответа', async () => {
    const { run } = await answered(FACTS_JSON);
    const facts = run.cases[0]!.profileFacts!;
    expect(facts.status).toBe('pending');
    expect(facts.items.map((item) => item.statement)).toEqual([FACT.statement]);
  });

  it('нет фактов — карточки нет, ответ оценён', async () => {
    const { run } = await answered();
    expect(run.cases[0]!.profileFacts).toBeUndefined();
    expect(run.cases[0]!.evaluation).not.toBeNull();
  });

  it('«Добавить в профиль» записывает выбранное как подтверждённое, повтор — 409', async () => {
    const { rig, run, send } = await answered(FACTS_JSON);
    const id = run.cases[0]!.profileFacts!.items[0]!.id;
    const added = await send(run, [id]);
    expect(added.statusCode).toBe(200);
    const next = runFrom(added);
    expect(next.cases[0]!.profileFacts).toMatchObject({ status: 'added' });
    expect(next.cases[0]!.profileFacts!.memoryIds).toHaveLength(1);
    expect(rig.store.getSnapshot(rig.candidate.id).memory).toHaveLength(1);
    expect((await send(next, [id])).statusCode).toBe(409);
  });

  it('«Пропустить» ничего не пишет в профиль', async () => {
    const { rig, run, send } = await answered(FACTS_JSON);
    const skipped = await send(run, []);
    expect(skipped.statusCode).toBe(200);
    expect(runFrom(skipped).cases[0]!.profileFacts!.status).toBe('skipped');
    expect(rig.store.getSnapshot(rig.candidate.id).memory).toHaveLength(0);
  });

  it('чужой идентификатор факта отклоняется', async () => {
    const { run, send } = await answered(FACTS_JSON);
    expect((await send(run, [randomUUID()])).statusCode).toBe(400);
  });
});

describe('normalizeCaseFacts', () => {
  it('отбрасывает повторы и лишнее сверх пяти', () => {
    const answer = 'Один. Два. Три. Четыре. Пять. Шесть. Семь.';
    const raw = ['Один', 'Два', 'Три', 'Четыре', 'Пять', 'Шесть', 'Один'].map((word) => ({
      domain: 'skill',
      statement: word,
      sourceExcerpt: word,
    }));
    expect(normalizeCaseFacts(answer, raw)).toHaveLength(5);
  });
});
