import { DatabaseSync } from 'node:sqlite';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { letterBodyForCircle } from '../../src/features/vacancies/vacancyLetterModel';
import { SqliteCandidateAutomationRepository } from '../candidate/sqliteCandidateAutomationRepository';
import { SqliteLetterTextRepository } from '../candidate/sqliteLetterTextRepository';
import type { VacancyCluster } from '../domain/unifiedVacancy';
import { seedResume } from '../testHelpers/letterApprovalHarness';
import { createApp, login } from '../testHelpers/vacancyPitchHarness';
import { createAutoApplyFillPorts, type AutoApplyLetterWriter } from './autoApplyFillJob';
import { isQueuedLetterFactual, isQueuedLetterTrue } from './letterVacancy';
import type { ResumeEditDeps } from './resumeEditRoutes';

const started = vi.hoisted(() => ({ args: [] as unknown[] }));
vi.mock('./autoApplyFillJob', async (original) => {
  const real = await original<typeof import('./autoApplyFillJob')>();
  return {
    ...real,
    startAutoApplyFill: (...args: Parameters<typeof real.startAutoApplyFill>) => {
      started.args = args;
      return real.startAutoApplyFill(...args);
    },
  };
});

const ORIGIN = 'http://localhost:3000';
const QUEUE = '/api/v1/candidate/manual-applications';
const PITCH = '/api/v1/candidate/vacancies/cluster-99/pitch';
const APPROVAL = '/api/v1/candidate/vacancies/cluster-99/letter-approvals';
const NAME = 'Мила Пример';
const KEY = Buffer.alloc(32, 8);

const cluster: VacancyCluster = {
  id: 'cluster-99',
  canonicalTitle: 'Senior Platform Engineer',
  canonicalCompany: 'CloudScale Inc',
  canonicalLocation: 'Берлин, Германия',
  isRemote: true,
  descriptionSummary: 'Разработка платформы на Node.js и Kubernetes',
  skills: ['Node.js'],
  primaryUrl: 'https://www.linkedin.com/jobs/view/99',
  sources: [],
  firstObservedAt: '2026-09-17T00:00:00.000Z',
  lastSeenAt: '2026-09-17T00:00:00.000Z',
  status: 'active',
  vacanciesCount: 1,
};

async function setup() {
  let calls = 0;
  const created = await createApp([cluster], {
    cabinetB640: true,
    autoApply: true,
    coverLetterWriter: {
      writeCoverLetter: async () => {
        calls += 1;
        const style = ['коротко', 'тепло'][calls - 1] ?? 'иначе';
        return { body: `Здравствуйте! Пишу по вакансии ${style}. Резюме приложено.`, stage: 'openai:gpt-test' };
      },
    },
  });
  const { cookie, candidateId } = await login(created.app);
  seedResume(created.candidates, candidateId, 'Head of Platform', ['Запустил платформу']);
  const call = (method: 'GET' | 'POST', url: string, payload?: object) =>
    created.app.inject({ method, url, headers: { cookie, origin: ORIGIN }, ...(payload ? { payload } : {}) });
  /** Письмо, как его ставит в поле экран отклика. */
  const onScreen = async (body: object = { tone: 'executive' }) =>
    letterBodyForCircle(3, (await call('POST', PITCH, body)).json().data);
  const inQueue = async () => (await call('GET', `${QUEUE}/cluster-99`)).json().data.letter as string | null;
  return { ...created, call, candidateId, onScreen, inQueue };
}

type Harness = Awaited<ReturnType<typeof setup>>;

async function queued({ call, inQueue }: Harness): Promise<string> {
  await call('POST', QUEUE, { vacancyId: 'cluster-99', reason: 'linkedin' });
  return vi.waitFor(async () => {
    const letter = await inQueue();
    expect(letter).toBeTruthy();
    return letter!;
  });
}

/** Настоящий сбор письма автоотклика: тем же писателем, с которым его запускает сервер. */
async function autoLetter({ candidateId }: Harness): Promise<string | null> {
  const [app, deps, write] = started.args as [never, ResumeEditDeps, AutoApplyLetterWriter];
  return createAutoApplyFillPorts(app, deps, {} as never, write).writeLetter(candidateId, 'cluster-99');
}

const signatures = (letter: string | null) => (letter ?? '').split(NAME).length - 1;

beforeEach(() => {
  started.args = [];
});

describe('B965: очередь, экран и отправка берут один текст с именем', () => {
  it('ручная очередь отдаёт письмо с именем, оно же на экране', async () => {
    const harness = await setup();
    const letter = await queued(harness);
    expect(letter.endsWith(`\n\n${NAME}`)).toBe(true);
    expect(await harness.onScreen()).toBe(letter);
    // Письмо уже открыто на экране: очередь берёт его оттуда, имя одно.
    expect(await harness.inQueue()).toBe(letter);
    expect(signatures(letter)).toBe(1);
  });

  it('письмо автоотклика уходит с именем, оно же на экране, и перед отправкой верно', async () => {
    const harness = await setup();
    const letter = await autoLetter(harness);
    expect(letter?.endsWith(`\n\n${NAME}`)).toBe(true);
    expect(signatures(letter)).toBe(1);
    expect(await harness.onScreen()).toBe(letter);
    expect(await autoLetter(harness)).toBe(letter);

    const database = new DatabaseSync(harness.databasePath);
    const deps = {
      ...(started.args[1] as ResumeEditDeps),
      letterTexts: new SqliteLetterTextRepository(database, KEY),
    };
    expect(isQueuedLetterTrue(deps, harness.candidateId, 'cluster-99', letter!)).toBe(true);
    // B1012: письмо модели сверено с профилем; чужой текст или приписанная должность — нет.
    expect(isQueuedLetterFactual(deps, harness.candidateId, 'cluster-99', letter!)).toBe(true);
    expect(isQueuedLetterFactual(deps, harness.candidateId, 'cluster-99', `${letter!} Был директором.`)).toBe(false);
    // Имя в профиле сменилось: письмо с прежним именем само не уходит, подписано оно или нет.
    const draft = harness.candidates.getSnapshot(harness.candidateId).resume!.draft;
    const candidate = { ...draft.candidate, fullName: 'Анна Примерова' };
    harness.candidates.saveResumeDraft(harness.candidateId, { ...draft, candidate }, []);
    for (const text of [letter!, letter!.replace(`\n\n${NAME}`, '')]) {
      expect(isQueuedLetterTrue(deps, harness.candidateId, 'cluster-99', text)).toBe(false);
      expect(isQueuedLetterFactual(deps, harness.candidateId, 'cluster-99', text)).toBe(false);
    }
    database.close();
  });

  it('пересобранное на экране письмо встаёт в автоотклик с именем, одобренное не меняется', async () => {
    const harness = await setup();
    const { candidateId } = harness;
    const repository = new SqliteCandidateAutomationRepository({ databasePath: harness.databasePath, encryptionKey: KEY });
    repository.addQueueItem(candidateId, {
      clusterId: 'cluster-99', applicationId: 'a1', platform: 'hh', title: cluster.canonicalTitle, role: cluster.canonicalTitle,
      company: cluster.canonicalCompany, targetUrl: 'https://hh.ru/vacancy/99', requirements: { matched: 1, total: 1 },
      letterText: 'Прежнее письмо', materials: [],
    }, 'today', false);
    const text = () => repository.getQueueItemByCluster(candidateId, 'cluster-99')?.payload.letterText;

    const rebuilt = await harness.onScreen({ tone: 'executive', regenerate: true });
    expect(rebuilt.endsWith(NAME)).toBe(true);
    expect(text()).toBe(rebuilt);

    const own = 'Здравствуйте! Моё письмо без подписи.';
    const approved = await harness.call('POST', APPROVAL, {
      circle: 3, language: 'ru', tone: 'executive', body: own, usedEvidenceIds: [], includedWorkplaceIds: [],
    });
    expect(approved.statusCode, approved.body).toBe(200);
    expect(text()).toBe(own);
    await queued(harness);
    expect(await harness.inQueue()).toBe(own);
    repository.close();
  });
});
