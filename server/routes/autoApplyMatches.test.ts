import { afterEach, describe, expect, it } from 'vitest';
import { SqliteCandidateAutomationRepository } from '../candidate/sqliteCandidateAutomationRepository';
import { needsWorkCountries } from './autoApplyWorkRight';
import { createB640Harness, poolItem } from '../testHelpers/b640VacancyHarness';

const MATCHES = '/api/v1/candidate/b640/auto-apply/matches';
const RULES = '/api/v1/candidate/automation/rules';
const closers: Array<() => Promise<void> | void> = [];
afterEach(async () => {
  for (const close of closers.splice(0).reverse()) await close();
});

/** Подходящая строка подборки с формой работодателя. */
function row(id: string, title = 'Инженер данных', location = 'Москва', primaryUrl = `https://jobs.lever.co/acme/84b0f708-e0b1-4535-a34e-5baa5e1400${id}`) {
  const item = poolItem({ id, title, company: `Компания ${id}`, location });
  const cluster = { ...item.cluster, primaryUrl, sources: [{ sourceId: 'site', sourceType: 'site', sourceUrl: primaryUrl }] };
  return { ...item, cluster, explanation: { ...item.explanation, roleMatch: 'target', fitView: { state: 'ready', requirements: [], result: { status: 'assessed', dataState: 'known', coveragePercent: 90, coverage: { total: 4 }, conditionBlocks: [] } } } } as never;
}

async function setup(pool: readonly unknown[] = [], usernames = ['flagged.test']) {
  const h = await createB640Harness({ pool: () => pool as never, billing: true, autoApplyUsernames: usernames });
  closers.push(h.close);
  const repository = new SqliteCandidateAutomationRepository({ databasePath: h.databasePath, encryptionKey: Buffer.alloc(32, 8) });
  closers.push(() => repository.close());
  const candidateId = h.candidateIds['flagged.test'];
  const put = (payload: object) =>
    h.app.inject({ method: 'PUT', url: RULES, headers: { authorization: `Bearer ${h.tokens['flagged.test']}` }, payload });
  return { ...h, repository, candidateId, put };
}

describe('B1012: сколько вакансий подходит под правило', () => {
  it('считает и при выключенных автооткликах, без вакансий с откликом и стран без права на работу', async () => {
    const h = await setup([row('a1'), row('a2'), row('a3', 'Повар'), row('a4', 'Инженер данных', 'Дубай, ОАЭ')]);
    expect(h.repository.getSettings(h.candidateId).enabled).toBe(false);
    const count = async () => (await h.post(MATCHES, { roles: ['Инженер данных'], platforms: ['site'] }, 'flagged.test')).json().data.count;
    expect(await count()).toBe(2);
    h.candidates.createApplication(h.candidateId, { clusterId: 'a1', stage: 'applied' });
    expect(await count()).toBe(1);
    // Счёт по черновику правил не выдаёт себя за проход автооткликов.
    expect(needsWorkCountries({ candidateStore: h.candidates }, h.candidateId)).toBe(false);
  });

  it('лишнее поле не принимается, без флага адреса нет', async () => {
    const body = { roles: ['Инженер данных'], platforms: ['site'] };
    expect((await (await setup()).post(MATCHES, { ...body, candidateId: 'x' }, 'flagged.test')).statusCode).toBe(400);
    expect((await (await setup([], ['other.test'])).post(MATCHES, body, 'flagged.test')).statusCode).toBe(404);
  });
});

describe('B1012: ответы хранятся с правилами', () => {
  const rules = { roles: ['Инженер данных'], minimumMatchPercent: 80, platforms: ['site'], excludeStopCompanies: true };

  it('прежнее приложение их не стирает, незнакомый вопрос не принимается', async () => {
    const h = await setup();
    const answers = () => h.repository.getSettings(h.candidateId).rules.formAnswers;
    expect((await h.put({ ...rules, formAnswers: { background: true, sms: false } })).statusCode).toBe(200);
    expect(answers()).toEqual({ background: true, sms: false });
    expect((await h.put(rules)).statusCode).toBe(200);
    expect(answers()).toEqual({ background: true, sms: false });
    expect((await h.put({ ...rules, formAnswers: { salary: true } })).statusCode).toBe(400);
  });
});
