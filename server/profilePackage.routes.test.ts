import { randomUUID } from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ProfilePackageView } from '../shared/profilePackage';
import { buildApp } from './app';
import { config as baseConfig, noSessions, successProvider } from './appTestHarness';
import type { SessionAuth } from './auth/authService';
import { SqliteCandidateStore } from './data/sqliteCandidateStore';
import { packageOutputSchema } from './domain/profilePackagePrompt';
import { checkPackageOutput } from './domain/profilePackageCheck';
import type { PackageRequest } from './domain/profilePackageRequest';
import { EMPTY_RESUME_DRAFT, type ResumeDraft } from './domain/resumeDraft';
import { sessionCookieName } from './routes/helpers';
import type { CoachProvider } from './providers/coachProvider';
import type { ProfilePackageComposer } from './providers/profilePackageComposer';

const ORIGIN = 'http://localhost:3000';
const STORY =
  'Я старший кладовщик, у меня смена 9 человек. Перевёл склад на адресное хранение, ошибок в сборке стало меньше на 40 процентов. С отчётами пока не справляюсь.';

/** Модель отвечает одинаково, проверка ответа настоящая. */
function composerAnswering(
  answer: object | null,
): ProfilePackageComposer & { requests: PackageRequest[] } {
  const requests: PackageRequest[] = [];
  return {
    requests,
    compose: vi.fn(async (request: PackageRequest) => {
      requests.push(request);
      if (!answer) return null;
      const { content } = checkPackageOutput(request, packageOutputSchema.parse(answer));
      return { content, model: 'test', costUsd: 0, calls: 1, refused: 0 };
    }),
  };
}

const ANSWER = {
  places: [
    {
      place: 'e1',
      lines: [
        {
          text: 'Перевёл склад на адресное хранение, сократил ошибки сборки на 40 %',
          replaces: ['e1.2'],
          from: ['s2'],
        },
      ],
      team: { size: 9, from: ['s1'] },
    },
  ],
  skills: [{ name: 'Адресное хранение', from: ['s2'] }],
  weak: ['s3', 'r1'],
};

const cleanups: Array<() => Promise<void> | void> = [];
afterEach(async () => {
  for (const cleanup of cleanups.splice(0)) await cleanup();
});

async function setup(
  composer: ProfilePackageComposer | undefined,
  flagged = ['a.test'],
  coachProvider: CoachProvider = successProvider,
) {
  const config = { ...baseConfig, databasePath: ':memory:', cabinetB640Usernames: flagged };
  const store = new SqliteCandidateStore({
    databasePath: ':memory:',
    encryptionKey: config.dataEncryptionKey,
  });
  const candidate = store.createCandidate({ dataClass: 'synthetic', locale: 'ru-RU' });
  const candidateId = candidate.id;
  const principal = {
    userId: 'u',
    username: 'a.test',
    email: null,
    displayName: null,
    role: 'candidate' as const,
    isTest: true,
    candidate,
  };
  const authService: SessionAuth = {
    ...noSessions,
    authenticate: async (token: string) => (token === 'ok' ? principal : null),
  };
  const app = await buildApp({
    config,
    candidateStore: store,
    authService,
    coachProvider,
    serveStatic: false,
    profilePackageComposer: composer,
  });
  cleanups.push(async () => {
    await app.close();
    store.close();
  });
  const headers = { cookie: `${sessionCookieName(false)}=ok`, origin: ORIGIN };
  const place = {
    id: 'exp-1',
    chronologyMemoryId: 'chronology-1',
    title: 'Старший кладовщик',
    employer: 'Склад Север',
    startDate: '2021',
    current: true,
    bulletMemoryIds: [],
  };
  store.saveResumeDraft(
    candidateId,
    { ...EMPTY_RESUME_DRAFT, experience: [place] } as ResumeDraft,
    [],
  );
  store.addManualExperienceFact(candidateId, 'line-1', 'Приёмка и отгрузка товара.', 'exp-1');
  store.addManualExperienceFact(candidateId, 'line-2', 'ну склад на адреса перевели мы', 'exp-1');
  store.addManualExperienceFact(candidateId, 'raw-1', 'с отчётами беда');
  const tell = async (content: string, flag = true) => {
    const messageId = randomUUID();
    const response = await app.inject({
      method: 'POST',
      url: '/api/v1/coach/turn',
      headers: { ...headers, 'idempotency-key': randomUUID() },
      payload: { messageId, content, stage: 'today', ...(flag ? { profilePackage: true } : {}) },
    });
    expect(response.statusCode).toBe(200);
    await vi.waitFor(() =>
      expect(
        store.profilePackages.list(candidateId).some((item) => item.status === 'preparing'),
      ).toBe(false),
    );
    return messageId;
  };
  const act = (id: string, action: string, payload: object = {}) =>
    app.inject({
      method: 'POST',
      url: `/api/v1/candidate/consultant/packages/${id}/${action}`,
      headers,
      payload,
    });
  const shown = async (): Promise<ProfilePackageView[]> => {
    const response = await app.inject({
      method: 'GET',
      url: '/api/v1/candidate/consultant/current?stage=today',
      headers,
    });
    return response.json().data.packages;
  };
  const place1 = () => {
    const snapshot = store.getSnapshot(candidateId);
    const entry = snapshot.resume!.draft.experience[0]!;
    const statements = new Map(snapshot.memory.map((item) => [item.id, item.statement]));
    return { entry, lines: entry.bulletMemoryIds.map((id) => statements.get(id)) };
  };
  return { app, headers, store, candidateId, tell, act, shown, place1 };
}

describe('пакет правок профиля', () => {
  it('рассказ даёт один пакет, внесение целиком и отмена из «Истории» возвращает всё', async () => {
    const composer = composerAnswering(ANSWER);
    const { app, headers, store, candidateId, tell, act, shown, place1 } = await setup(composer);
    const before = store.getSnapshot(candidateId);
    const messageId = await tell(STORY);

    const [pack] = await shown();
    expect(pack).toMatchObject({ messageId, status: 'proposed' });
    expect(
      store.getSnapshot(candidateId).memory.filter((item) => item.status === 'proposed'),
    ).toEqual([]);
    expect(pack!.lines.map((line) => line.kind)).toEqual(['result', 'teamSize', 'skill']);
    expect(JSON.stringify(pack)).not.toContain('raw-1');
    expect(store.getSnapshot(candidateId).memory).toEqual(before.memory);

    const applied = await act(pack!.id, 'apply');
    expect(applied.json().data).toMatchObject({ status: 'applied', appliedCount: 3 });
    expect(place1().lines).toEqual([
      'Приёмка и отгрузка товара.',
      'Перевёл склад на адресное хранение, сократил ошибки сборки на 40 %.',
    ]);
    expect(place1().entry.teamSize).toBe(9);
    const after = store.getSnapshot(candidateId);
    expect(after.memory.map((item) => item.id)).not.toContain('raw-1');
    expect(after.memory.map((item) => item.id)).not.toContain('line-2');
    const created = after.memory.find((item) => item.statement.startsWith('Перевёл'))!;
    expect(created.sourceMessageIds).toEqual([messageId]);

    // Второе нажатие ничего не удваивает.
    expect((await act(pack!.id, 'apply')).statusCode).toBe(200);
    expect(place1().lines).toHaveLength(2);

    const history = await app.inject({
      method: 'GET',
      url: '/api/v1/candidate/profile/history',
      headers,
    });
    const [entry] = history.json().data.entries;
    expect(entry).toMatchObject({
      section: 'package',
      label: 'Рассказ об опыте',
      appliedText: '3 правки',
    });
    expect(entry.details).toHaveLength(3);
    expect(entry.packageLines[1]).toEqual({ kind: 'teamSize', group: 'Склад Север', text: '9' });
    const reverted = await app.inject({
      method: 'POST',
      url: `/api/v1/candidate/profile/history/${entry.id}/revert`,
      headers,
      payload: {},
    });
    expect(reverted.statusCode).toBeLessThan(300);

    const restored = store.getSnapshot(candidateId);
    expect(restored.resume!.draft).toEqual(before.resume!.draft);
    const words = (memory: typeof before.memory) =>
      memory.map(({ id, statement, status }) => ({ id, statement, status }));
    expect(words(restored.memory)).toEqual(words(before.memory));
    expect((await shown())[0]).toMatchObject({ status: 'reverted' });

    // «Вернуть» снова предлагает тот же пакет, и он снова вносится.
    expect((await act(pack!.id, 'restore')).json().data.status).toBe('proposed');
    expect((await act(pack!.id, 'apply')).json().data.status).toBe('applied');
    expect(place1().lines).toHaveLength(2);
  });

  it('исключённая строка не вносится, поправленная вносится словами кандидата', async () => {
    const { tell, act, shown, place1 } = await setup(composerAnswering(ANSWER));
    await tell(STORY);
    const [pack] = await shown();
    const [result, team] = pack!.lines;
    expect(
      (await act(pack!.id, 'apply', { edits: [{ id: result!.id, text: '' }] })).statusCode,
    ).toBe(400);
    expect(
      (
        await act(pack!.id, 'apply', {
          excluded: [team!.id],
          edits: [{ id: result!.id, text: 'Внедрил адресное хранение.' }],
        })
      ).statusCode,
    ).toBe(200);
    expect(place1().entry.teamSize).toBeUndefined();
    expect(place1().lines).toContain('Внедрил адресное хранение.');
  });

  it('«Вернуть» после отмены показывает весь список: выключенные строки на месте и выключены', async () => {
    const { tell, act, shown, place1 } = await setup(composerAnswering(ANSWER));
    await tell(STORY);
    const [pack] = await shown();
    const off = pack!.lines[0]!;
    const decision = { excluded: [off.id] };
    const again = async () => {
      expect((await act(pack!.id, 'apply', decision)).statusCode).toBe(200);
      expect((await shown())[0]!.lines.map((line) => line.id)).not.toContain(off.id);
      await act(pack!.id, 'revert');
      return (await act(pack!.id, 'restore')).json().data as ProfilePackageView;
    };
    for (const restored of [await again(), await again()]) {
      expect(restored.lines.map((line) => line.id)).toEqual(pack!.lines.map((line) => line.id));
      expect(restored.lines.filter((line) => line.kept?.off).map((line) => line.id)).toEqual([
        off.id,
      ]);
    }

    // Включённая после возврата вносится и снимает свою сырую запись.
    expect((await act(pack!.id, 'apply')).statusCode).toBe(200);
    expect(place1().lines).toContain(off.text);
    expect(place1().lines).not.toContain('ну склад на адреса перевели мы');
  });

  it('отклонённый пакет ничего не меняет и возвращается', async () => {
    const { tell, act, shown, place1 } = await setup(composerAnswering(ANSWER));
    await tell(STORY);
    const [pack] = await shown();
    expect((await act(pack!.id, 'dismiss')).json().data.status).toBe('dismissed');
    expect(place1().lines).toHaveLength(2);
    expect((await act(pack!.id, 'apply')).statusCode).toBe(409);
    expect((await act(pack!.id, 'restore')).json().data.status).toBe('proposed');
  });

  it('второй рассказ продолжает невнесённый пакет: решение остаётся одно', async () => {
    const composer = composerAnswering(ANSWER);
    const { tell, shown } = await setup(composer);
    await tell(STORY);
    const second = await tell('Ещё я обучил 4 новых кладовщиков за год.');
    const packages = await shown();
    expect(packages).toHaveLength(1);
    expect(packages[0]!.messageId).toBe(second);
    expect(composer.requests[1]!.sentences.length).toBeGreaterThan(
      composer.requests[0]!.sentences.length,
    );
  });

  it('дополнение получает прежнюю карточку: поправленное рукой есть, выключенного нет', async () => {
    const composer = composerAnswering(ANSWER);
    const { tell, act, shown } = await setup(composer);
    await tell(STORY);
    const [pack] = await shown();
    const [result, team] = pack!.lines;
    const mine = 'Перевёл склад на адреса, ошибок меньше на 40 %.';
    const draft = { excluded: [team!.id], edits: [{ id: result!.id, text: mine }] };
    await act(pack!.id, 'draft', draft);
    await tell('Ещё я веду учёт паллет.');

    const [first, second] = composer.requests;
    expect(first!.card).toBeUndefined();
    expect(second!.card!.map(({ line }) => line.kind)).toEqual(['result', 'skill']);
    expect(second!.card![0]).toMatchObject({ edited: true, line: { kept: { text: mine } } });
    const added = second!.sentences.filter(({ key }) => second!.added!.includes(key));
    expect(added.map(({ text }) => text)).toEqual(['Ещё я веду учёт паллет.']);
  });

  it('карточка вошла в новый рассказ: в прошлом разговоре только новая, прежнюю не внести', async () => {
    const { app, headers, store, candidateId, tell, act, shown, place1 } = await setup(
      composerAnswering(ANSWER),
    );
    await tell(STORY);
    const [old] = await shown();
    await tell('Ещё я обучил 4 новых кладовщиков за год и принял склад.');
    const [merged] = await shown();
    const url = `/api/v1/candidate/consultant-history/${store.closeConsultantConversation(candidateId)}`;
    const past = async () => (await app.inject({ url, headers })).json().data.packages;
    expect((await past()).map(({ id }: ProfilePackageView) => id)).toEqual([merged!.id]);
    expect((await act(old!.id, 'apply?from=history')).statusCode).toBe(404);
    expect(place1().entry.teamSize).toBeUndefined();
    expect((await act(merged!.id, 'apply?from=history')).statusCode).toBe(200);
    expect(await past()).toMatchObject([{ id: merged!.id, status: 'applied' }]);
  });

  it('строки второго пакета знают свои прежние, слов кандидата в метках нет', async () => {
    const { tell, shown, store, candidateId } = await setup(composerAnswering(ANSWER));
    await tell(STORY);
    const [first] = await shown();
    await tell('Ещё я обучил 4 новых кладовщиков за год.');
    const [second] = await shown();
    expect(second!.id).not.toBe(first!.id);
    expect(second!.lines.map((line) => line.continues)).toEqual(
      first!.lines.map((line) => [`${first!.id}:${line.id}`]),
    );
    const [stored] = store.profilePackages.list(candidateId);
    expect(stored!.content.lines[0]!.source?.[0]).toMatch(/^[\da-f]{12}$/u);
    expect(JSON.stringify(second)).not.toContain('"source"');
  });

  it('исключённое и поправленное при внесении не возвращается с ответом на вопрос', async () => {
    const composer = composerAnswering({
      ...ANSWER,
      clarify: 'За какой срок ошибок стало меньше?',
    });
    const { tell, act, shown } = await setup(composer);
    await tell(STORY);
    const [pack] = await shown();
    const [result, , skill] = pack!.lines;
    const edits = [{ id: result!.id, text: 'Внедрил адресное хранение.' }];
    const decision = { excluded: [skill!.id], edits };
    expect((await act(pack!.id, 'apply', decision)).statusCode).toBe(200);
    await tell('за четыре месяца');
    const answered = (await shown()).find((item) => item.status === 'proposed')!;
    const kept = Object.fromEntries(answered.lines.map((line) => [line.kind, line.kept]));
    expect(kept).toEqual({ result: { off: true }, skill: { off: true } });

    // Включённое здесь после внесения, отмены и «Вернуть» снова выключенным не становится.
    expect((await act(answered.id, 'apply')).statusCode).toBe(200);
    await act(answered.id, 'revert');
    const restored = (await act(answered.id, 'restore')).json().data as ProfilePackageView;
    expect(restored.lines.some((line) => line.kept ?? line.continues)).toBe(false);
  });

  /** Решение кандидата приходит, пока модель собирает второй пакет. */
  async function decideMeanwhile(answers: readonly [object, object], action: string) {
    const [first, second] = answers.map(composerAnswering);
    const during: { act?: () => Promise<unknown> } = {};
    const compose = vi.fn(async (request: PackageRequest) => {
      if (!during.act) return first!.compose(request);
      await during.act();
      return second!.compose(request);
    });
    const context = await setup({ compose });
    await context.tell(STORY);
    const [pack] = await context.shown();
    during.act = async () => expect((await context.act(pack!.id, action)).statusCode).toBe(200);
    await context.tell('Ещё я обучил 4 новых кладовщиков за год.');
    return { ...context, first: pack!, packages: await context.shown() };
  }

  it('«Не нужно» во время сборки: отклонённое пришло выключенным, карточка одна', async () => {
    const trained = { text: 'Обучил 4 новых кладовщиков за год', from: ['s4'] };
    const [place] = ANSWER.places;
    const more = { ...ANSWER, places: [{ ...place!, lines: [...place!.lines, trained] }] };
    const { packages, first } = await decideMeanwhile([ANSWER, more], 'dismiss');
    expect(packages).toHaveLength(1);
    expect(packages[0]!.id).not.toBe(first.id);
    const on = packages[0]!.lines.filter((line) => !line.kept?.off).map((line) => line.text);
    expect(on).toEqual(['Обучил 4 новых кладовщиков за год.']);
  });

  it('внесли во время сборки: новое в «О себе» включено и заменяет внесённое', async () => {
    const about = (text: string, from: string[]) => ({
      ...ANSWER,
      about: { mode: 'all', text, from },
    });
    const old = 'Старший кладовщик со сменой 9 человек, перевёл склад на адресное хранение.';
    const next = `${old} Обучил 4 новых кладовщиков за год.`;
    const { packages, act, store, candidateId } = await decideMeanwhile(
      [about(old, ['s1', 's2']), about(next, ['s1', 's2', 's4'])],
      'apply',
    );
    const offered = packages.find((item) => item.status === 'proposed')!;
    const line = offered.lines.find(({ kind }) => kind === 'about')!;
    expect(line.kept).toBeUndefined();
    const excluded = offered.lines.filter(({ kept }) => kept?.off).map(({ id }) => id);
    expect((await act(offered.id, 'apply', { excluded })).statusCode).toBe(200);
    expect(store.getSnapshot(candidateId).resume!.draft.candidate.about).toBe(next);
  });

  it('удалённая беседа уносит отвергнутые тексты, внесённое и его отмена остаются', async () => {
    const context = await setup(composerAnswering(ANSWER));
    const { tell, act, shown, store, candidateId, place1 } = context;
    const before = place1();
    await tell(STORY);
    const [pack] = await shown();
    const skill = pack!.lines.find(({ kind }) => kind === 'skill')!;
    expect((await act(pack!.id, 'apply', { excluded: [skill.id] })).statusCode).toBe(200);
    const applied = store.profilePackages.get(candidateId, pack!.id)!;
    store.profilePackages.update(candidateId, pack!.id, 'applied', {
      status: 'applied',
      content: { ...applied.content, pastLines: applied.content.excludedLines },
    });
    const conversation = store.currentConsultantConversation(candidateId, 'today')!.id;
    store.closeConsultantConversation(candidateId);
    expect(store.deleteConsultantConversation(candidateId, conversation)).toBe(true);
    const left = store.profilePackages.get(candidateId, pack!.id)!;
    expect(left.content.lines).toEqual(applied.content.lines);
    expect(left.content).not.toHaveProperty('excludedLines');
    expect(left.content).not.toHaveProperty('pastLines');
    expect(JSON.stringify(left)).not.toContain(skill.text);
    expect((await act(pack!.id, 'revert')).statusCode).toBe(200);
    expect(place1()).toEqual(before);
  });

  it('решение по невнесённой карточке хранится: видно после перезагрузки и в новом рассказе', async () => {
    const { tell, act, shown, store, candidateId, place1 } = await setup(composerAnswering(ANSWER));
    await tell(STORY);
    const [pack] = await shown();
    const [result, team, skill] = pack!.lines;
    const own = 'Внедрил адресное хранение.';
    const draft = { excluded: [team!.id, skill!.id], edits: [{ id: result!.id, text: own }] };
    expect((await act(pack!.id, 'draft', draft)).statusCode).toBe(200);
    const kept = async () => (await shown())[0]!.lines.map((line) => line.kept);
    expect(await kept()).toEqual([{ text: own }, { off: true }, { off: true }]);

    // Каждое изменение приходит целиком: включённое снова ничего за собой не оставляет.
    await act(pack!.id, 'draft', { ...draft, excluded: [skill!.id] });
    expect(await kept()).toEqual([{ text: own }, undefined, { off: true }]);
    expect(place1().entry.teamSize).toBeUndefined();

    await tell('Ещё я обучил 4 новых кладовщиков за год.');
    const [next] = await shown();
    expect(next!.id).not.toBe(pack!.id);
    expect(await kept()).toEqual([{ text: own }, undefined, { off: true }]);

    // Вносится то, что на экране, а не сохранённое.
    expect((await act(next!.id, 'apply', { excluded: [next!.lines[1]!.id] })).statusCode).toBe(200);
    expect(place1().lines).not.toContain(own);
    expect(place1().entry.teamSize).toBeUndefined();
    expect(store.getSnapshot(candidateId).resume!.draft.skills).toHaveLength(1);
  });

  it('решение ставится только своему ждущему пакету и только его строкам', async () => {
    const { tell, act, shown } = await setup(composerAnswering(ANSWER));
    await tell(STORY);
    const [pack] = await shown();
    const off = { excluded: [pack!.lines[0]!.id] };
    expect((await act(randomUUID(), 'draft', off)).statusCode).toBe(404);
    expect((await act(pack!.id, 'draft', { excluded: ['l99'] })).statusCode).toBe(400);
    // Стёртая строка — ещё не ошибка: кандидат её пишет.
    const blank = { edits: [{ id: pack!.lines[0]!.id, text: '' }] };
    expect((await act(pack!.id, 'draft', blank)).statusCode).toBe(200);
    expect((await act(pack!.id, 'dismiss')).statusCode).toBe(200);
    expect((await act(pack!.id, 'draft', off)).statusCode).toBe(409);
  });

  it('испорченный пакет не закрывает разговор и не мешает соседнему', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const { app, headers, tell, act, shown, store } = await setup(composerAnswering(ANSWER));
    await tell(STORY);
    const [first] = await shown();
    expect((await act(first!.id, 'dismiss')).statusCode).toBe(200);
    await tell(STORY);
    const { database } = store as unknown as { database: DatabaseSync };
    database
      .prepare("UPDATE profile_packages SET content_cipher = 'сломано' WHERE id = ?")
      .run(first!.id);
    const response = await app.inject({
      method: 'GET',
      url: '/api/v1/candidate/consultant/current?stage=today',
      headers,
    });
    expect(response.statusCode).toBe(200);
    const { messages, packages } = response.json().data;
    expect(messages.length).toBeGreaterThanOrEqual(4);
    expect(packages).toHaveLength(1);
    expect(packages[0].id).not.toBe(first!.id);
    expect((await act(first!.id, 'revert')).statusCode).toBe(404);
    expect((await act(packages[0].id, 'apply')).statusCode).toBe(200);
    const reported = warn.mock.calls.filter(([text]) =>
      String(text).includes('profile-package-unreadable'),
    );
    expect(reported).toHaveLength(1);
    warn.mockRestore();
  });

  it('отказ модели оставляет повтор, вопрос пакета не заводит', async () => {
    const failing = await setup(composerAnswering(null));
    await failing.tell(STORY);
    const [pack] = await failing.shown();
    expect(pack!.status).toBe('failed');
    expect((await failing.act(pack!.id, 'retry')).statusCode).toBe(202);

    const composer = composerAnswering(ANSWER);
    const asking = await setup(composer);
    await asking.tell('Какие вакансии мне смотреть первыми?');
    await asking.tell(STORY, false);
    expect(composer.requests).toHaveLength(0);
    expect(await asking.shown()).toEqual([]);
  });

  it('отмена снимает и размер команды, который профиль прочитал из внесённой строки', async () => {
    const lines = [{ text: 'Нанял 5 инженеров за год', from: ['s1'] }];
    const { tell, act, shown, store, candidateId } = await setup(
      composerAnswering({ places: [{ place: 'e1', lines }] }),
    );
    const before = store.getSnapshot(candidateId).resume!.draft;
    await tell('За год я нанял 5 инженеров в свою команду на складе.');
    const [pack] = await shown();
    expect((await act(pack!.id, 'apply')).statusCode).toBe(200);
    expect((await act(pack!.id, 'revert')).json().data.status).toBe('reverted');
    expect(store.getSnapshot(candidateId).resume!.draft).toEqual(before);
  });

  it('длинное «О себе» и повтор исключения переживают внесение, отмену и возврат', async () => {
    const long = `${'Веду склад. '.repeat(500)}`.trim();
    const { tell, act, shown, store, candidateId, place1 } = await setup(
      composerAnswering({
        ...ANSWER,
        about: {
          mode: 'all',
          text: 'Старший кладовщик, перевёл склад на адресное хранение.',
          from: ['s1'],
        },
      }),
    );
    const { draft } = store.getSnapshot(candidateId).resume!;
    store.saveResumeDraft(
      candidateId,
      { ...draft, candidate: { ...draft.candidate, about: long } },
      [],
    );
    await tell(STORY);
    const [pack] = await shown();
    const about = pack!.lines.find((item) => item.kind === 'about')!;
    expect(about.previous).toBe(long);
    const excluded = [pack!.lines.find((item) => item.kind === 'result')!.id];
    expect((await act(pack!.id, 'apply', { excluded })).statusCode).toBe(200);
    await act(pack!.id, 'revert');
    await act(pack!.id, 'restore');
    expect((await act(pack!.id, 'apply', { excluded })).statusCode).toBe(200);
    expect(place1().lines).toContain('ну склад на адреса перевели мы');
  });

  it('повтор не забирает пакеты другого разговора', async () => {
    const { tell, act, shown, store, candidateId } = await setup(composerAnswering(null));
    const first = await tell(STORY);
    store.closeConsultantConversation(candidateId);
    await tell('Ещё я обучил 4 новых кладовщиков за год и принял склад.');
    const [pack] = await shown();
    expect((await act(pack!.id, 'retry')).statusCode).toBe(202);
    expect(store.profilePackages.list(candidateId).map((item) => item.messageId)).toContain(first);
    expect(store.profilePackages.list(candidateId)).toHaveLength(2);
  });

  it('спорный срок: остальное вносится, ответ собирается вместе с рассказом и без повтора вопроса', async () => {
    const composer = composerAnswering({
      places: [{ place: 'e1', lines: [], team: { size: 9, from: ['s1'] } }],
      clarify: 'За какой срок ошибок стало меньше?',
    });
    const { tell, act, shown } = await setup(composer);
    await tell(STORY);
    const [pack] = await shown();
    expect(pack!.clarify).toBe('За какой срок ошибок стало меньше?');
    expect((await act(pack!.id, 'apply')).statusCode).toBe(200);
    await tell('за четыре месяца');
    const answered = composer.requests[1]!;
    expect(answered).toMatchObject({ question: pack!.clarify, clarified: true });
    expect(answered.sentences.map(({ text }) => text).join(' ')).toContain('адресное хранение');
  });

  const QUESTION = 'За какой срок ошибок стало меньше?';
  const DISPUTED = {
    places: [{ place: 'e1', lines: [], team: { size: 9, from: ['s1'] } }],
    clarify: QUESTION,
  };
  const storyIn = (request: PackageRequest) => request.sentences.map(({ text }) => text).join(' ');

  it('ответ слышен и после отмены, и после встречного вопроса, а «спасибо» ответом не считается', async () => {
    const composer = composerAnswering(DISPUTED);
    const { tell, act, shown } = await setup(composer);
    await tell(STORY);
    const [pack] = await shown();
    await act(pack!.id, 'apply');
    await act(pack!.id, 'revert');
    await tell('спасибо');
    await tell('а зачем?');
    expect(composer.requests).toHaveLength(1);
    await tell('за четыре месяца');
    expect(composer.requests[1]).toMatchObject({ question: QUESTION, clarified: true });
    expect(storyIn(composer.requests[1]!)).toContain('адресное хранение');
    // Отменённый пакет вошёл в новый: вернуть его рядом нельзя.
    expect((await shown()).map((item) => item.status)).toEqual(['proposed']);
  });

  it('вопрос не повторяется, когда к ответу добавили ещё один рассказ', async () => {
    const composer = composerAnswering(DISPUTED);
    const { tell, shown } = await setup(composer);
    await tell(STORY);
    await tell('за четыре месяца');
    await tell('Ещё я обучил 4 новых кладовщиков за год.');
    expect(composer.requests[2]!.clarified).toBe(true);
    const { replies, sentences } = composer.requests[2]!;
    expect(sentences.filter(({ key }) => replies?.includes(key)).map(({ text }) => text)).toEqual([
      'за четыре месяца',
      'Ещё я обучил 4 новых кладовщиков за год.',
    ]);
    const packages = await shown();
    expect(packages).toHaveLength(1);
    expect(packages[0]!.clarify).toBeUndefined();
  });

  it('«не внесено» переходит в новую карточку, а у внесённой остаётся один раз', async () => {
    const ask = 'Исправь должность: я был начальником склада.';
    const { tell, act, shown } = await setup(composerAnswering(DISPUTED));
    await tell(`${STORY} ${ask}`);
    await tell('за четыре месяца');
    const [pack] = await shown();
    expect(pack!.undone).toEqual([{ where: 'place', text: ask }]);
    await act(pack!.id, 'apply');
    await tell('Ещё я обучил 4 новых кладовщиков за год.');
    const told = (await shown()).flatMap(({ undone }) => undone ?? []);
    expect(told).toEqual([{ where: 'place', text: ask }]);
  });

  it('несобранный ответ не теряет ни рассказа, ни вопроса', async () => {
    const composer = composerAnswering(DISPUTED);
    const { tell, act, shown } = await setup(composer);
    await tell(STORY);
    await act((await shown())[0]!.id, 'apply');
    vi.mocked(composer.compose).mockResolvedValueOnce(null);
    await tell('за четыре месяца');
    await tell('Ещё я обучил 4 новых кладовщиков за год.');
    const last = composer.requests.at(-1)!;
    expect(last.clarified).toBe(true);
    expect(last.question).toContain(QUESTION);
    expect(storyIn(last)).toContain('адресное хранение');
    expect(storyIn(last)).toContain('за четыре месяца');
  });

  it('пакет из одного вопроса внести нельзя', async () => {
    const { tell, act, shown } = await setup(
      composerAnswering({ clarify: 'За какой срок ошибок стало меньше?' }),
    );
    await tell(STORY);
    const [pack] = await shown();
    expect(pack).toMatchObject({ status: 'proposed', lines: [] });
    expect((await act(pack!.id, 'apply')).statusCode).toBe(409);
  });

  it('строка места, вместо которой встала новая, уходит из памяти и возвращается отменой', async () => {
    const { tell, act, shown, store, candidateId } = await setup(composerAnswering(ANSWER));
    const words = () => store.getSnapshot(candidateId).memory.map((item) => item.statement);
    await tell(STORY);
    const [pack] = await shown();
    await act(pack!.id, 'apply');
    expect(words()).not.toContain('ну склад на адреса перевели мы');
    await act(pack!.id, 'revert');
    expect(words()).toContain('ну склад на адреса перевели мы');
  });

  it('место удалили после внесения: отмена пакета не возвращает его записи, место возвращает', async () => {
    const composer = composerAnswering({
      places: [
        {
          place: 'e1',
          lines: [{ text: 'Перевёл склад на адреса', replaces: ['e1.2'], from: ['s2'] }],
        },
      ],
    });
    const { store, candidateId, tell, act } = await setup(composer);
    store.addManualExperienceFact(candidateId, 'note', 'Готов к сменному графику.');
    await tell(STORY);
    const [pack] = store.profilePackages.list(candidateId);
    expect((await act(pack!.id, 'apply')).statusCode).toBe(200);
    const kept = store.getSnapshot(candidateId).resume!.draft;
    store.saveResumeDraft(candidateId, { ...kept, experience: [] }, []);
    expect((await act(pack!.id, 'revert')).statusCode).toBe(200);

    const known = () => {
      const started = store.startTurn(candidateId, randomUUID(), {
        messageId: randomUUID(),
        content: 'Что улучшить?',
        phase: 'discovery',
      });
      return started.state === 'ready' ? JSON.stringify(started.input.knowledgeContext) : '';
    };
    const memory = () => store.getSnapshot(candidateId).memory.map((item) => item.statement);
    const aboutPlace = /на адреса|Приёмка|Склад Север/u;
    // Консультант, сбор пакета, письма и сообщения читают эту память.
    expect(known()).toContain('сменному графику');
    expect(known()).not.toMatch(aboutPlace);
    expect(memory().join('\n')).not.toMatch(aboutPlace);
    await tell(STORY);
    expect(JSON.stringify(composer.requests.at(-1)!.facts)).not.toMatch(aboutPlace);

    store.saveResumeDraft(candidateId, kept, []);
    expect(memory()).toContain('ну склад на адреса перевели мы');
    expect(memory()).toContain('Приёмка и отгрузка товара.');
  });

  it('просьбу консультант выполняет целиком, факт рядом с ней собирается пакетом', async () => {
    const plan =
      'План на неделю:\n1. Обновите резюме.\n2. Отберите 10 вакансий.\n3. Напишите трём знакомым.\n\nПервый шаг — резюме. Второй — отбор. Третий — знакомые. Четвёртый — созвон. С чего начнём?';
    const provider: CoachProvider = {
      createTurn: async (input, key) => {
        const answered = await successProvider.createTurn(input, key);
        return { ...answered, result: { ...answered.result, message: plan } };
      },
    };
    const composer = composerAnswering(ANSWER);
    const { store, candidateId, tell, shown } = await setup(composer, ['a.test'], provider);

    await tell('Составь мне план поиска. У меня смена 9 человек, перевёл склад на адреса.');
    expect(store.getSnapshot(candidateId).messages.at(-1)!.content).toContain(plan);
    expect((await shown())[0]?.status).toBe('proposed');
  });

  it('без нового кабинета отметка запроса ничего не меняет', async () => {
    const composer = composerAnswering(ANSWER);
    const { tell } = await setup(composer, []);
    await tell(STORY);
    expect(composer.requests).toHaveLength(0);
  });

  it('чужой пакет недоступен', async () => {
    const one = await setup(composerAnswering(ANSWER));
    await one.tell(STORY);
    const [pack] = await one.shown();
    const other = await setup(composerAnswering(ANSWER));
    expect((await other.act(pack!.id, 'apply')).statusCode).toBe(404);
    expect((await other.act('не-id', 'apply')).statusCode).toBe(404);
  });
});
