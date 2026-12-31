import { describe, expect, it } from 'vitest';
import type { FormAnswers } from '../../shared/formAnswers';
import { awaitingOf, holdVacancy, keepHeld, recalledSms, type AnswerDeps } from './autoApplyFormAnswers';

const question = (text: string, required = true) => ({ id: text, text, kind: 'choice', options: ['Да', 'Нет'], required });
const CHECK = 'Are you willing to undergo a background check?';
const DISPUTES = 'I agree to binding arbitration';
const SMS = 'Do we have permission to text you about your application?';

function source({ answers = {}, hasMandate = true, enabled = true }: { answers?: FormAnswers; hasMandate?: boolean; enabled?: boolean } = {}) {
  const item = (clusterId: string, platform = 'site') => ({ candidateId: 'alice', payload: { clusterId, platform } });
  const forms: Record<string, unknown[]> = { c1: [question(CHECK), question(DISPUTES, false)], c2: [question('Why us?')], c3: [question(CHECK)] };
  return {
    deps: { candidateStore: {}, capabilityConsentStore: { hasConsentVersion: () => hasMandate } },
    repository: {
      getSettings: () => ({ enabled, rules: { formAnswers: answers } }),
      listApprovedQueue: () => [item('c1'), item('c2'), item('c3', 'hh')],
    },
    forms: { get: (_id: string, vacancyId: string) => ({ questions: forms[vacancyId] ?? [] }) },
  } as unknown as AnswerDeps;
}

describe('B1012: отклики ждут ответов из «Настроить»', () => {
  it('считаются отклики очереди и вакансии вне её, темы идут в порядке вопросов', () => {
    const from = source();
    holdVacancy(from.deps, 'alice', 'c9', ['arbitration']);
    holdVacancy(from.deps, 'alice', 'c1', ['background']);
    expect(awaitingOf(from, 'alice')).toEqual({ count: 2, keys: ['background', 'arbitration'] });
    keepHeld(from.deps, 'alice', (id) => id !== 'c9');
    expect(awaitingOf(from, 'alice')).toEqual({ count: 1, keys: ['background'] });
  });

  it('ответ дан, хоть и «нет»: ждать нечего', () => {
    expect(awaitingOf(source({ answers: { background: false } }), 'alice')).toBeNull();
  });

  it('автоотклики выключены или поручение прежнее: строки нет', () => {
    expect(awaitingOf(source({ enabled: false }), 'alice')).toBeNull();
    expect(awaitingOf(source({ hasMandate: false }), 'alice')).toBeNull();
  });

  it('ответ про SMS берётся из последней анкеты, где он есть', () => {
    const form = (text: string | null) => ({ questions: [question(SMS)], answers: text ? [{ questionId: SMS, text }] : [] });
    const stored = (...all: object[]) => ({ exportAll: () => all }) as unknown as AnswerDeps['forms'];
    expect(recalledSms(stored(form('Да'), form('Нет'), form(null)), 'alice')).toBe(false);
    expect(recalledSms(stored(form('Yes')), 'alice')).toBe(true);
    expect(recalledSms(stored(form(null)), 'alice')).toBeNull();
  });
});
