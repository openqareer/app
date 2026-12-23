import type { DatabaseSync } from 'node:sqlite';
import { describe, expect, it } from 'vitest';
import type { ProfilePackageStatus } from '../../shared/profilePackage';
import { countDialogsInMonth } from '../billing/consultationDialogs';
import { createCandidate, createStore, output, turnRequest } from './sqliteTestHarness';

const MSG = (n: number) => `aaaaaaaa-aaaa-4aaa-8aaa-${String(n).padStart(12, '0')}`;
const KEY = (n: number) => `bbbbbbbb-bbbb-4bbb-8bbb-${String(n).padStart(12, '0')}`;
const HOUR = 60 * 60_000;
const DAY = 24 * HOUR;

/** Кандидат рассказал о себе, получил карточку и замолчал. */
function setup(status?: ProfilePackageStatus) {
  const store = createStore();
  const { id } = createCandidate(store);
  const database = (store as unknown as { database: DatabaseSync }).database;
  const request = (n: number, stage = 'today', subject?: object) =>
    ({ ...turnRequest, messageId: MSG(n), content: `Реплика ${n}`, stage, subject }) as never;
  const ask = (n: number, stage?: string, subject?: object) => {
    const started = store.startTurn(id, KEY(n), request(n, stage, subject));
    if (started.state !== 'ready') throw new Error('expected a ready turn');
    store.completeTurn(id, KEY(n), output);
    return started;
  };
  ask(1);
  const conversationId = store.currentConsultantConversation(id, 'today')!.id;
  const packageId = status ? store.profilePackages.start(id, MSG(1), { messageIds: [MSG(1)] })! : '';
  const decide = (next: ProfilePackageStatus) =>
    store.profilePackages.update(id, packageId, store.profilePackages.get(id, packageId)!.status, {
      status: next,
    });
  if (status && status !== 'preparing') decide(status);
  const silent = (ms: number) => {
    const at = new Date(Date.now() - ms).toISOString();
    database.prepare('UPDATE consultant_conversations SET last_message_at = ?').run(at);
    database.prepare('UPDATE profile_packages SET updated_at = ?').run(at);
  };
  return {
    ...{ store, id, database, conversationId, ask, decide, silent },
    current: (stage: 'today' | 'profile' = 'today') =>
      store.currentConsultantConversation(id, stage)?.id ?? null,
    listed: () => store.listConsultantConversations(id).items.map((item) => item.id),
    opensNew: (n: number) => store.peekConsultantDialog(id, KEY(n), request(n)).opensNew,
    dialogs: () => countDialogsInMonth(database, id, new Date().toISOString()),
  };
}

describe('разговор с нерешённой карточкой', () => {
  it.each(['preparing', 'proposed', 'failed'] as const)(
    '%s: вернулся через сутки, разговор текущий, и ответ идёт в него же',
    (status) => {
      const chat = setup(status);
      chat.silent(DAY);
      expect(chat.current()).toBe(chat.conversationId);
      expect(chat.listed()).toEqual([]);
      expect(chat.opensNew(2)).toBe(false);
      chat.ask(2);
      expect(chat.current()).toBe(chat.conversationId);
      expect(chat.dialogs()).toBe(1);
    },
  );

  it.each(['applied', 'dismissed', 'reverted'] as const)(
    '%s через сутки: карточка с итогом остаётся перед глазами ещё полчаса',
    (status) => {
      const chat = setup('proposed');
      chat.silent(DAY);
      chat.decide(status);
      expect(chat.current()).toBe(chat.conversationId);
      chat.silent(HOUR);
      expect(chat.current()).toBeNull();
      expect(chat.listed()).toEqual([chat.conversationId]);
    },
  );

  it('карточка другого разговора этот не держит', () => {
    const chat = setup('proposed');
    chat.store.closeConsultantConversation(chat.id);
    chat.ask(2);
    const second = chat.current();
    chat.silent(DAY);
    expect(chat.current()).toBeNull();
    expect(chat.listed()).toEqual(expect.arrayContaining([second, chat.conversationId]));
  });

  it('«Новый разговор» закрывает и разговор с карточкой', () => {
    const chat = setup('proposed');
    chat.silent(DAY);
    chat.store.closeConsultantConversation(chat.id);
    expect(chat.current()).toBeNull();
    expect(chat.listed()).toEqual([chat.conversationId]);
  });
});

describe('карточка видна во всех разделах', () => {
  const COMPANY = { kind: 'company', id: 'northlight' };

  it.each(['preparing', 'proposed', 'failed'] as const)(
    '%s: предложена на «Сегодня», видна в «Профиле» сразу и после получаса тишины',
    (status) => {
      const chat = setup(status);
      expect(chat.current('profile')).toBe(chat.conversationId);
      chat.silent(HOUR);
      expect(chat.current('profile')).toBe(chat.conversationId);
    },
  );

  it('решение принято в другом разделе: итог с «Отменить» там же ещё полчаса', () => {
    const chat = setup('proposed');
    chat.silent(DAY);
    chat.decide('applied');
    expect(chat.current('profile')).toBe(chat.conversationId);
    chat.silent(HOUR);
    expect(chat.current('profile')).toBeNull();
  });

  it('разговор без карточки в другом разделе не показывается', () => {
    expect(setup().current('profile')).toBeNull();
  });

  it('вопрос о компании не уводит из разговора с карточкой, а без карточки начинает новый', () => {
    const held = setup('proposed');
    held.ask(2, 'today', COMPANY);
    expect(held.current()).toBe(held.conversationId);
    expect(held.dialogs()).toBe(1);

    const free = setup();
    free.ask(2, 'today', COMPANY);
    expect(free.current()).not.toBe(free.conversationId);
  });
});

describe('разговор без карточек простоял полчаса', () => {
  it('сразу виден во «Всех разговорах», один раз и до новой реплики, и после', () => {
    const chat = setup();
    expect(chat.listed()).toEqual([]);
    chat.silent(DAY);
    expect(chat.current()).toBeNull();
    expect(chat.listed()).toEqual([chat.conversationId]);
    expect(chat.store.getConsultantConversation(chat.id, chat.conversationId)?.messages).toHaveLength(2);
    chat.ask(2);
    expect(chat.listed()).toEqual([chat.conversationId]);
    expect(chat.current()).not.toBe(chat.conversationId);
  });

  it('идёт в списке по порядку и не ломает страницы', () => {
    const chat = setup();
    chat.store.closeConsultantConversation(chat.id);
    chat.ask(2);
    const second = chat.current();
    chat.database
      .prepare('UPDATE consultant_conversations SET opened_at = ? WHERE id = ?')
      .run(new Date(Date.now() - 2 * DAY).toISOString(), chat.conversationId);
    chat.silent(DAY);
    const first = chat.store.listConsultantConversations(chat.id, { limit: 1 });
    expect(first.items.map((item) => item.id)).toEqual([second]);
    const next = chat.store.listConsultantConversations(chat.id, { limit: 1, cursor: first.nextCursor! });
    expect(next.items.map((item) => item.id)).toEqual([chat.conversationId]);
  });

  it('продолжается из списка и удаляется из него', () => {
    const chat = setup();
    chat.silent(DAY);
    expect(chat.store.resumeConsultantConversation(chat.id, chat.conversationId)?.id).toBe(chat.conversationId);
    expect(chat.current()).toBe(chat.conversationId);
    expect(chat.listed()).toEqual([]);
    expect(chat.store.deleteConsultantConversation(chat.id, chat.conversationId)).toBe(false);

    const other = setup();
    other.silent(DAY);
    expect(other.store.deleteConsultantConversation(other.id, other.conversationId)).toBe(true);
    expect(other.listed()).toEqual([]);
  });

  it('квота и сводка: чтение списка ничего не закрывает, сводка по-прежнему после новой реплики', () => {
    const chat = setup();
    chat.silent(DAY);
    chat.listed();
    expect(chat.store.listPendingConsultantSummaries(chat.id)).toEqual([]);
    expect(chat.dialogs()).toBe(1);
    expect(chat.opensNew(2)).toBe(true);
    const next = chat.ask(2);
    expect(next.closedConversations).toEqual([
      { conversationId: chat.conversationId, stage: 'today', messageCount: 2 },
    ]);
    expect(chat.dialogs()).toBe(2);
  });
});
