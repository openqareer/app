import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SqliteAutoReplyRepository } from './candidate/sqliteAutoReplyRepository';
import { buildApp } from './app';
import { SqliteCapabilityConsentStore } from './auth/capabilityConsentStore';
import { SqliteCandidateStore } from './data/sqliteCandidateStore';
import { EMPTY_RESUME_DRAFT } from './domain/resumeDraft';
import { apps, config, noSessions, stores, successProvider } from './appTestHarness';

/** B947: ответы по поручению «Отвечать работодателям». Работодателю из теста ничего не уходит. */
const ORIGIN = { origin: 'http://localhost:3000' };
const dirs: string[] = [];
afterEach(() => {
  for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});

const ago = (minutes: number) => new Date(Date.now() - minutes * 60_000).toISOString();
const mine = { from: 'candidate' as const, text: 'Добрый день!', sentAt: ago(600) };
const asked = {
  from: 'employer' as const,
  text: 'Какой у вас уровень английского?',
  sentAt: ago(30),
};
const sync = (messages: readonly object[] = [mine, asked]) => ({
  chatId: '5100000001',
  listCount: messages.length,
  listArchived: false,
  unread: false,
  unreadAt: null,
  history: { closed: false, messages },
});
const REQUESTS = '/api/v1/candidate/chat-requests';

async function setup({ granted = true } = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'oq-auto-'));
  dirs.push(dir);
  const databasePath = join(dir, 'app.sqlite');
  const store = new SqliteCandidateStore({
    databasePath,
    encryptionKey: config.dataEncryptionKey,
  });
  stores.push(store);
  const owner = store.createCandidate({ dataClass: 'synthetic', locale: 'ru-RU' });
  store.saveResumeDraft(
    owner.id,
    {
      ...EMPTY_RESUME_DRAFT,
      languages: [{ id: 'language-1', name: 'Английский', cefr: 'C1', evidenceMemoryId: 'm-1' }],
    } as never,
    [],
  );
  const application = store.createApplication(owner.id, {
    stage: 'applied',
    vacancy: {
      title: 'Head of Platform',
      company: 'Вектор Банк',
      url: 'https://hh.ru/vacancy/120000001',
      source: 'other' as const,
    },
  });
  const consents = new SqliteCapabilityConsentStore({ databasePath });
  const version = 'employer_replies-v1.0';
  const grant = () =>
    consents.recordConsent({
      userId: owner.id,
      capability: 'employer_replies',
      versionId: version,
    });
  if (granted) grant();
  const open = async () => {
    const app = await buildApp({
      config: { ...config, databasePath },
      coachProvider: successProvider,
      candidateStore: store,
      capabilityConsentStore: consents,
      authService: noSessions,
      serveStatic: false,
    });
    apps.push(app);
    return app;
  };
  let app = await open();
  const base = `/api/v1/candidate/applications/${application.id}/chat`;
  const call = async (method: 'GET' | 'PUT' | 'POST', url: string, payload?: object) =>
    (
      await app.inject({
        method,
        url,
        headers: { authorization: `Bearer ${owner.accessToken}`, ...ORIGIN },
        payload,
      })
    ).json().data;
  const queued = async () => (await call('GET', REQUESTS)) as { id: string }[];
  const claim = async (id: string, auto = true) =>
    (await call('POST', `${REQUESTS}/${id}/claim`, auto ? { auto: true } : {})).task;
  const restart = async () => {
    app = await open();
  };
  const revoke = () => consents.revokeConsent(owner.id, 'employer_replies');
  return { base, call, queued, claim, restart, revoke, grant };
}

describe('B947: само отвечает по поручению', () => {
  it('без поручения ничего не ставит в очередь', async () => {
    const { call, base, queued } = await setup({ granted: false });
    await call('PUT', base, sync());
    expect(await queued()).toEqual([]);
  });

  it('с поручением ставит ответ и показывает его после отправки', async () => {
    const { call, base, queued, claim } = await setup();
    await call('PUT', base, sync());
    const [item] = await queued();
    const task = await claim(item!.id);
    expect(task).toMatchObject({ kind: 'reply', text: 'C1', auto: true });
    expect(await call('POST', `${REQUESTS}/${item!.id}/verify`, {})).toEqual({ send: true });
    await call('POST', `${REQUESTS}/${item!.id}/result`, { outcome: 'done' });
    const view = await call('GET', base);
    expect(view.autoReplies).toEqual([
      { question: 'Какой у вас уровень английского?', answer: 'C1', sentAt: expect.any(String) },
    ]);
  });

  it('не ушедший после перепроверки не висит как «не отправлено», а дошедший записан', async () => {
    const { call, base, queued, claim } = await setup();
    await call('PUT', base, sync());
    const [item] = await queued();
    const task = await claim(item!.id);
    await call('POST', `${REQUESTS}/${item!.id}/result`, { outcome: 'failed' });
    expect((await call('GET', base)).reply).toBeNull();
    const delivered = sync();
    const mine = { from: 'candidate', text: task.text, sentAt: new Date().toISOString() };
    await call('PUT', base, {
      ...delivered,
      listCount: delivered.listCount + 1,
      history: { closed: false, messages: [...delivered.history!.messages, mine] },
    });
    expect((await call('GET', base)).autoReplies).toHaveLength(1);
  });

  it('приложение без перечитывания чата автоответ не получает', async () => {
    const { call, base, queued, claim } = await setup();
    await call('PUT', base, sync());
    const [item] = await queued();
    expect(await claim(item!.id, false)).toBeNull();
    expect(await queued()).toHaveLength(1);
  });

  it('смешанный вопрос ждёт человека', async () => {
    const { call, base, queued } = await setup();
    const mixed = { ...asked, text: 'Ваш уровень английского?\nОжидания по зарплате?' };
    await call('PUT', base, sync([mine, mixed]));
    expect(await queued()).toEqual([]);
  });

  it('вопрос старше недели само не отвечает', async () => {
    const { call, base, queued } = await setup();
    await call('PUT', base, sync([{ ...asked, sentAt: ago(8 * 24 * 60) }]));
    expect(await queued()).toEqual([]);
  });

  it.each([
    ['работодатель написал ещё', { from: 'employer', text: 'И ещё?', sentAt: ago(1) }],
    ['кандидат ответил сам', { from: 'candidate', text: 'Сам отвечу', sentAt: ago(1) }],
  ])('не отправляет, если %s', async (_name, extra) => {
    const { call, base, queued, claim } = await setup();
    await call('PUT', base, sync());
    const [item] = await queued();
    expect(await claim(item!.id)).not.toBeNull();
    // Приложение перечитало чат перед отправкой.
    await call('PUT', base, sync([mine, asked, extra]));
    expect(await call('POST', `${REQUESTS}/${item!.id}/verify`, {})).toEqual({ send: false });
    expect((await call('GET', base)).reply).toBeNull();
  });

  it('снятое поручение действует на ответ в очереди сразу', async () => {
    const { call, base, queued, claim, revoke } = await setup();
    await call('PUT', base, sync());
    const [item] = await queued();
    revoke();
    expect((await call('GET', base)).reply).toBeNull();
    expect(await claim(item!.id)).toBeNull();
  });

  it('снятое между взятием и отправкой тоже останавливает', async () => {
    const { call, base, queued, claim, revoke } = await setup();
    await call('PUT', base, sync());
    const [item] = await queued();
    await claim(item!.id);
    revoke();
    expect(await call('POST', `${REQUESTS}/${item!.id}/verify`, {})).toEqual({ send: false });
  });

  it('один вопрос — один ответ: после сбоя и перезапуска второго нет', async () => {
    const { call, base, queued, claim, restart, revoke, grant } = await setup();
    await call('PUT', base, sync());
    const [item] = await queued();
    await claim(item!.id);
    await call('POST', `${REQUESTS}/${item!.id}/result`, { outcome: 'failed' });
    await restart();
    await call('PUT', base, sync());
    expect(await queued()).toEqual([]);
    revoke();
    grant();
    await call('PUT', base, sync());
    expect(await queued()).toEqual([]);
  });

  it('сбой записи в журнал не оставляет в очереди ответ без пометки «сам»', async () => {
    const { call, base, queued } = await setup();
    const add = vi.spyOn(SqliteAutoReplyRepository.prototype, 'add').mockImplementationOnce(() => {
      throw new Error('disk');
    });
    await call('PUT', base, sync());
    expect(add).toHaveBeenCalled();
    expect(await queued()).toEqual([]);
  });

  it('непрочитанный на hh.ru чат с прочитанной историей не теряет ответ', async () => {
    const { call, base, queued, claim } = await setup();
    await call('PUT', base, { ...sync(), unread: true, unreadAt: asked.sentAt });
    const [item] = await queued();
    expect(await claim(item!.id)).toMatchObject({ text: 'C1', auto: true });
  });

  it('на повторный вопрос тот же ответ второй раз не уходит', async () => {
    const { call, base, queued, claim } = await setup();
    await call('PUT', base, sync());
    const [item] = await queued();
    await claim(item!.id);
    await call('POST', `${REQUESTS}/${item!.id}/result`, { outcome: 'done' });
    const sent = { from: 'candidate', text: 'C1', sentAt: ago(5) };
    await call('PUT', base, sync([mine, asked, sent, { ...asked, sentAt: ago(1) }]));
    expect(await queued()).toEqual([]);
  });

  it('в одном чате за сутки не больше трёх своих ответов', async () => {
    const { call, base, queued, claim } = await setup();
    const questions = [
      'Какой у вас уровень английского?',
      'Ваш уровень английского языка?',
      'Владеете ли вы английским на уровне B2?',
      'На каком уровне владеете английским не подскажете',
      'Уровень английского?',
    ];
    const history: object[] = [mine];
    let sentCount = 0;
    for (const [index, text] of questions.entries()) {
      history.push({ ...asked, text, sentAt: ago(100 - index * 10) });
      await call('PUT', base, sync(history));
      const [item] = await queued();
      if (!item) continue;
      const task = await claim(item.id);
      await call('POST', `${REQUESTS}/${item.id}/result`, { outcome: 'done' });
      history.push({ from: 'candidate', text: task.text, sentAt: ago(99 - index * 10) });
      sentCount += 1;
    }
    expect(sentCount).toBeLessThanOrEqual(3);
  });

  it('нажатие «Отправить» самим кандидатом — уже не автоответ', async () => {
    const { call, base, queued, claim, revoke } = await setup();
    await call('PUT', base, sync());
    const [item] = await queued();
    await claim(item!.id);
    await call('POST', `${REQUESTS}/${item!.id}/result`, { outcome: 'failed' });
    await call('POST', `${base}/replies`, { text: 'C1' });
    revoke();
    const [again] = await queued();
    expect(await claim(again!.id, false)).toMatchObject({ text: 'C1' });
  });
});
