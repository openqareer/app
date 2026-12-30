import { describe, expect, it } from 'vitest';
import { careerRoleId } from '../shared/roleProposals';
import { buildApp } from './app';
import { careerRoleRowKey } from './vacancies/careerRoleKey';
import { apps, config, noSessions, stores } from './appTestHarness';
import { SqliteCandidateStore } from './data/sqliteCandidateStore';
import { readCampaign, registerRoleLimit } from './routes/campaignContext';
import type { RouteDeps } from './routes/deps';
import { withRequestScopedCandidateReads } from './routes/requestScopedCandidateReads';

const CAREER = [
  'Бухгалтер',
  'Юрист',
  'Дизайнер',
  'Маркетолог',
  'Логист',
  'Переводчик',
  'Редактор',
  'Архитектор',
  'Агроном',
  'Геолог',
  'Фармацевт',
  'Библиотекарь',
];
const OWN = 'Вице-президент по разработке';

/** Кандидат с выбранной ролью и двенадцатью ролями «Карьеры»: в подборе тринадцать (прод, 27.12). */
async function open(roles: readonly string[] = [OWN], limit: number | null = null) {
  const store = new SqliteCandidateStore({
    databasePath: ':memory:',
    encryptionKey: config.dataEncryptionKey,
  });
  const candidate = store.createCandidate({ dataClass: 'synthetic', locale: 'ru-RU' });
  store.saveCandidateWorkspace(candidate.id, {
    resumeText: '',
    resumeSource: 'text',
    targetDirection: '',
    regions: ['ru'],
    currentSituation: '',
    constraints: '',
    urgency: 'active',
    campaign: {
      roles: [...roles],
      regions: ['ru', 'eu', 'mena'],
      remoteOnly: true,
      revision: 1,
      updatedAt: '2026-12-27T00:00:00.000Z',
      careerRoles: CAREER.map((title) => ({ id: careerRoleId(title), title })),
    },
  });
  const app = await buildApp({
    config,
    coachProvider: {
      async createTurn() {
        throw new Error('not_used');
      },
    },
    candidateStore: store,
    authService: noSessions,
    serveStatic: false,
  });
  registerRoleLimit(store, () => limit);
  apps.push(app);
  stores.push(store);
  const save = (payload: Record<string, unknown>) =>
    app.inject({
      method: 'POST',
      url: '/api/v1/candidate/campaign',
      headers: {
        authorization: `Bearer ${candidate.accessToken}`,
        origin: 'http://localhost:3000',
      },
      payload,
    });
  const saved = () => store.getCandidateWorkspace(candidate.id)?.campaign;
  const rejections = () => store.getConsultantRejections(candidate.id).map((r) => r.proposalKey);
  /** «Карьера» прочитана заново: система записала свои предложения. */
  const offer = (titles: readonly string[]) => {
    const workspace = store.getCandidateWorkspace(candidate.id)!;
    store.saveCandidateWorkspace(candidate.id, {
      ...workspace,
      campaign: {
        ...workspace.campaign!,
        careerRoles: titles.map((title) => ({ id: careerRoleId(title), title })),
      },
    });
  };
  const inSearch = () => readCampaign(store, candidate.id).roles.value;
  return { store, candidate, save, saved, rejections, offer, inSearch };
}

describe('B940: окно «Роли поиска» при наборе больше десяти ролей', () => {
  it('набор без изменений сохраняется: роли «Карьеры» не становятся выбором, регионы целы', async () => {
    const { save, saved, rejections } = await open();
    const response = await save({ roles: [OWN, ...CAREER], removedRoles: [] });
    expect(response.statusCode).toBe(200);
    expect(response.json().data.roles.value).toEqual([OWN, ...CAREER]);
    expect(saved()).toMatchObject({
      roles: [OWN],
      regions: ['ru', 'eu', 'mena'],
      remoteOnly: true,
    });
    expect(rejections()).toEqual([]);
  });

  it('снятая роль «Карьеры» уходит из подбора, но не отклонена и возвращается отметкой', async () => {
    const { save, saved, rejections } = await open();
    const [gone, ...left] = CAREER;
    const response = await save({ roles: [OWN, ...left], removedRoles: [gone] });
    expect(response.statusCode).toBe(200);
    expect(response.json().data.roles.value).toEqual([OWN, ...left]);
    expect(rejections()).toEqual([]);
    expect(saved()?.careerRoles).toHaveLength(CAREER.length);

    const back = await save({ roles: [OWN, ...CAREER], removedRoles: [] });
    expect([...back.json().data.roles.value].sort()).toEqual([OWN, ...CAREER].sort());
  });

  it('снятая своя роль уходит, отклонённой не считается', async () => {
    const { save, rejections } = await open([OWN, 'Пробная роль']);
    const response = await save({ roles: [OWN, ...CAREER], removedRoles: ['Пробная роль'] });
    expect(response.json().data.roles.value).toEqual([OWN, ...CAREER]);
    expect(rejections()).toEqual([]);
  });

  it('отмеченная снова роль возвращается, прежнее отклонение снимается', async () => {
    const { store, candidate, save, rejections } = await open();
    const back = CAREER[0]!;
    store.rejectConsultantProposal(candidate.id, `career-role:${careerRoleId(back)}`, 'нет');
    const response = await save({ roles: [OWN, ...CAREER], removedRoles: [] });
    expect(response.json().data.roles.value).toContain(back);
    expect(rejections()).toEqual([]);
  });

  it('сняты все роли «Карьеры» и отмечены снова: ни одна не потеряна', async () => {
    const { save } = await open();
    const alone = await save({ roles: [OWN], removedRoles: CAREER });
    expect(alone.json().data.roles.value).toEqual([OWN]);
    const all = await save({ roles: [OWN, ...CAREER], removedRoles: [] });
    expect(all.statusCode).toBe(200);
    expect(all.json().data.roles.value).toEqual([OWN, ...CAREER]);
  });

  it('тариф на пять ролей: снятая не заменяется следующей ролью «Карьеры»', async () => {
    const { save } = await open([OWN], 5);
    const ticked = [OWN, ...CAREER.slice(0, 3)];
    const response = await save({ roles: ticked, removedRoles: [CAREER[3]] });
    expect(response.statusCode).toBe(200);
    expect(response.json().data.roles.value).toEqual(ticked);
  });

  it('снятая своя роль не возвращается, когда «Карьера» предлагает её снова', async () => {
    const { save, offer, inSearch } = await open([OWN, 'Пробная роль']);
    await save({ roles: [OWN, ...CAREER], removedRoles: ['Пробная роль'] });
    offer([...CAREER, 'Пробная роль']);
    expect(inSearch()).toEqual([OWN, ...CAREER]);
  });

  it('два названия одной роли: отмеченные остаются оба, снятое не заменяется двойником', async () => {
    const [first, second] = ['CTO', 'Технический директор'] as const;
    expect(careerRoleRowKey(first)).toBe(careerRoleRowKey(second));
    const { save, offer, inSearch } = await open();
    offer([first, second]);
    expect(inSearch()).toEqual([OWN, first]);

    await save({ roles: [OWN, first, second], removedRoles: [] });
    expect(inSearch()).toEqual([OWN, first, second]);

    await save({ roles: [OWN], removedRoles: [first, second] });
    expect(inSearch()).toEqual([OWN]);
  });

  it('снятое название не уступает место неотмеченному двойнику', async () => {
    const { save, offer, inSearch } = await open();
    offer(['CTO', 'Технический директор']);
    await save({ roles: [OWN], removedRoles: ['CTO'] });
    expect(inSearch()).toEqual([OWN]);
  });

  it('прежнее тело с регионами сохраняется как раньше', async () => {
    const { save, saved } = await open();
    const response = await save({ roles: ['Другая роль'], regions: ['cis'], remoteOnly: false });
    expect(response.statusCode).toBe(200);
    expect(saved()).toMatchObject({ roles: ['Другая роль'], regions: ['cis'], remoteOnly: false });
  });

  it('одиннадцать своих ролей не сохраняются, причина названа', async () => {
    const { save, saved } = await open();
    const own = Array.from({ length: 10 }, (_, index) => `Своя роль ${index + 10}`);
    const response = await save({ roles: [OWN, ...own], removedRoles: [] });
    expect(response.statusCode).toBe(409);
    expect(response.json().error.code).toBe('too_many_roles');
    expect(saved()?.roles).toEqual([OWN]);
  });
});

it('чтение подборки одним запросом режет роли по тарифу так же, как «Карьера»', async () => {
  const { store, candidate, inSearch } = await open([OWN], 1);
  const scoped = withRequestScopedCandidateReads({ candidateStore: store } as unknown as RouteDeps);
  expect(readCampaign(scoped.candidateStore, candidate.id).roles.value).toEqual([OWN]);
  expect(inSearch()).toEqual([OWN]);
});
