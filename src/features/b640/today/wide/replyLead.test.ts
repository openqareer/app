import { describe, expect, it } from 'vitest';
import type { TodayQueueItem } from '../../../today/todayApi';
import type { ApplicationView } from '../../../../../server/domain/applicationDerivedFields';
import { queueCardKey, silentSummary } from './todayCardsModel';
import { wideLead, wideRow } from './wideModel';

const item: TodayQueueItem = {
  kind: 'candidate_turn',
  reply: 'question',
  repliedAt: '2026-12-25T06:00:00.000Z',
  applicationId: 'a1',
  title: 'Head of Platform',
  company: 'Вектор Банк',
  eyebrow: null,
  dueAt: null,
  fit: null,
};

describe('ответ компании в «Сегодня» (B942)', () => {
  it('называет, чем ответила компания, и ведёт к отклику', () => {
    expect(wideLead(item)).toEqual({
      title: 'Вопрос от «Вектор Банк»',
      text: 'Head of Platform',
      label: 'Ответить',
      path: '/app/responses/a1',
    });
    expect(wideLead({ ...item, reply: 'responded' }).title).toBe(
      '«Вектор Банк» ответила на отклик',
    );
    expect(wideLead({ ...item, reply: 'interview' }).title).toBe(
      '«Вектор Банк» приглашает на интервью',
    );
    expect(wideRow({ ...item, reply: 'message' }, 1)).toMatchObject({
      title: 'Сообщение от «Вектор Банк»',
      sub: 'Head of Platform',
      label: 'Ответить',
    });
  });

  it('без названной компании говорит о должности', () => {
    expect(wideLead({ ...item, company: null })).toMatchObject({
      title: 'Вопрос по отклику «Head of Platform»',
      text: null,
    });
  });

  it('новый ответ — новая карточка, а не скрытая прежняя', () => {
    const later = { ...item, repliedAt: '2026-12-26T06:00:00.000Z' };
    expect(queueCardKey(later, [])).not.toBe(queueCardKey(item, []));
  });

  it('не зовёт напомнить компании, которая ответила', () => {
    const application = {
      id: 'a1',
      stage: 'responded',
      followUp: { urgency: 'overdue' },
    } as ApplicationView;
    expect(silentSummary([application], [item])).toBeNull();
    expect(silentSummary([application], [])?.remind).toHaveLength(1);
  });
});
