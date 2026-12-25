import { describe, expect, it } from 'vitest';
import type { ChatMessage } from '../../shared/applicationChat';
import type { ApplicationView } from './applicationDerivedFields';
import { employerReplies, type EmployerChat } from './todayReplies';

const NOW = '2026-12-25T12:00:00.000Z';
const day = (value: number) => `2026-12-${String(value).padStart(2, '0')}T10:00:00.000Z`;
const responded = {
  id: 'a1',
  stage: 'responded',
  stageChangedAt: day(25),
} as ApplicationView;
const theirs = (value: number, text = 'Пришлём задание.'): ChatMessage => ({
  from: 'employer',
  text,
  sentAt: day(value),
});
const mine = (value: number): ChatMessage => ({
  from: 'candidate',
  text: 'Да',
  sentAt: day(value),
});
const chat = (messages: ChatMessage[], unreadAt: string | null = null): EmployerChat => ({
  applicationId: 'a1',
  messages,
  unreadAt,
});
const kinds = (input?: EmployerChat) =>
  employerReplies([responded], input ? [input] : [], NOW).map((reply) => reply.kind);

describe('employerReplies (B942)', () => {
  it('does not revive a dialog the candidate answered before the stage was synced', () => {
    expect(kinds(chat([theirs(23), mine(24)]))).toEqual([]);
  });

  it('keeps an invitation that followed only the covering letter', () => {
    expect(kinds(chat([mine(20)]))).toEqual(['responded']);
  });

  it('drops the unread mark once the candidate has replied', () => {
    expect(kinds(chat([theirs(23), mine(24)], day(23)))).toEqual([]);
  });

  it('is not hidden by an old question when something new is unread', () => {
    expect(kinds(chat([theirs(5, 'Когда вам удобно?')], day(25)))).toEqual(['message']);
  });

  it('never turns a written refusal into a task', () => {
    const refusal = 'К сожалению, мы не готовы пригласить вас на следующий этап.';
    expect(kinds(chat([mine(20), theirs(25, refusal)]))).toEqual([]);
    expect(kinds(chat([theirs(25, 'Мы выбрали другого кандидата.')]))).toEqual([]);
  });

  it('does not read a polite apology as a refusal', () => {
    const text = 'К сожалению, в 15:00 не получится, давайте в 16:00?';
    expect(kinds(chat([theirs(25, text)]))).toEqual(['question']);
  });
});
