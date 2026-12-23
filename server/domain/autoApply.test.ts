import { describe, expect, it } from 'vitest';
import {
  AUTO_APPLY_DEFAULT_MINIMUM_FIT,
  autoApplyMinimumFit,
  autoApplyRuleKey,
  autoAttemptId,
  contactedCompanyKeys,
  isAutoAttempt,
  mayHaveSent,
  settledOutcome,
  unansweredAutoApplies,
} from './autoApply';

const NOW = new Date('2026-12-22T12:00:00.000Z');
const daysAgo = (days: number) => new Date(NOW.getTime() - days * 86_400_000).toISOString();

describe('автоотклики: правило кандидата', () => {
  it('ключ правила не зависит от порядка и регистра ролей, но меняется вместе с ролями', () => {
    const key = autoApplyRuleKey(['CTO', 'Руководитель разработки']);
    expect(autoApplyRuleKey(['руководитель разработки', 'cto '])).toBe(key);
    expect(autoApplyRuleKey(['CTO'])).not.toBe(key);
  });

  it('порог по умолчанию — «подходит», явный порог кандидата остаётся', () => {
    expect(autoApplyMinimumFit(80)).toBe(AUTO_APPLY_DEFAULT_MINIMUM_FIT);
    expect(autoApplyMinimumFit(90)).toBe(90);
    expect(autoApplyMinimumFit(40)).toBe(40);
  });
});

describe('автоотклики: одна компания за 14 дней', () => {
  it('считает и отклики карточек, и попытки журнала, старше 14 дней не считает', () => {
    const keys = contactedCompanyKeys(
      [
        { stage: 'applied', appliedAt: daysAgo(13), vacancy: { company: 'Ромашка' } },
        { stage: 'applied', appliedAt: daysAgo(15), vacancy: { company: 'Давно' } },
        { stage: 'saved', appliedAt: null, vacancy: { company: 'Черновик' } },
        { stage: 'rejected', appliedAt: daysAgo(3), vacancy: { company: 'Отказ' } },
      ],
      [
        { company: 'Без ответа', attempted: true, occurredAt: daysAgo(1) },
        { company: 'Убрана', attempted: false, occurredAt: daysAgo(1) },
        { company: 'Старая попытка', attempted: true, occurredAt: daysAgo(20) },
      ],
      NOW,
    );
    expect([...keys].sort()).toEqual(['без ответа', 'отказ', 'ромашка']);
  });
});

describe('автоотклики: 30 отправленных без ответа', () => {
  const sent = (id: string, stage: 'applied' | 'responded', day: number) => ({
    id,
    stage,
    appliedAt: daysAgo(day),
  });

  it('считает подряд идущие без ответа после последнего ответившего', () => {
    const applications = [
      sent('old', 'applied', 9),
      sent('answered', 'responded', 8),
      sent('a', 'applied', 7),
      sent('b', 'applied', 6),
      sent('manual', 'applied', 5),
    ];
    const auto = new Set(['old', 'answered', 'a', 'b']);
    expect(unansweredAutoApplies(applications, auto)).toBe(2);
  });
});

describe('автоотклики: исход из окна hh.ru', () => {
  it('подтверждённый отклик и анкета после отклика — отправлено', () => {
    expect(settledOutcome('sent', null)).toEqual({ kind: 'delivered' });
    expect(settledOutcome('questionnaire', null)).toEqual({ kind: 'delivered' });
  });

  it('занятое окно ничего не отправило: задание возвращается', () => {
    expect(settledOutcome('failed', 'apply_running')).toEqual({ kind: 'released' });
  });

  it('прежний отклик и закрытая вакансия выходят из очереди без остановки', () => {
    expect(settledOutcome('failed', 'already_applied')).toEqual({ kind: 'dropped', code: 'already_applied' });
    expect(settledOutcome('failed', 'vacancy_closed')).toEqual({ kind: 'dropped', code: 'vacancy_closed' });
  });

  it('шаг до отправки — не отправлено, всё неизвестное — «могло уйти»', () => {
    for (const code of ['no_response_button', 'resume_not_found', 'letter_invalid', 'hh_vpn_check']) {
      expect(settledOutcome('failed', code)).toEqual({ kind: 'failed', code });
    }
    // Окно не появилось после нажатия или вход пропал: отклик мог уйти без окна.
    for (const code of ['no_confirmation', 'captcha', 'popup_missing', 'not_signed_in', 'desktop_failed']) {
      expect(settledOutcome('failed', code)).toEqual({ kind: 'attempted', code });
    }
    expect(settledOutcome('failed', null)).toEqual({ kind: 'attempted', code: 'no_confirmation' });
  });

  it('проверка VPN до отправки — отклик ждёт кандидата в очереди', () => {
    expect(settledOutcome('failed', 'hh_vpn_check', false)).toEqual({ kind: 'blocked', code: 'hh_vpn_check' });
  });

  it('вопросы, согласие и переезд решает кандидат: из очереди уходит только этот отклик', () => {
    for (const code of ['questionnaire_required', 'consent_required', 'relocation_warning']) {
      expect(settledOutcome('failed', code)).toEqual({ kind: 'skipped', code });
    }
  });

  it('приложение видело, что до отправки не дошло: отклик ждёт шага или не считается ушедшим', () => {
    for (const code of ['captcha', 'not_signed_in', 'not_english']) {
      expect(settledOutcome('failed', code, false)).toEqual({ kind: 'blocked', code });
    }
    expect(settledOutcome('failed', 'form_incomplete', false)).toEqual({ kind: 'failed', code: 'form_incomplete' });
    expect(settledOutcome('failed', 'form_incomplete')).toEqual({ kind: 'attempted', code: 'form_incomplete' });
    expect(settledOutcome('failed', 'not_started', false)).toEqual({ kind: 'released' });
    expect(settledOutcome('failed', 'external_apply', false)).toEqual({ kind: 'dropped', code: 'external_apply' });
  });
});

describe('автоотклики: учёт попыток hh.ru', () => {
  it('прежняя попытка без ясного исхода закрывает вакансию для автоотклика', () => {
    const attempt = { outcome: 'failed' as const, failureCode: 'no_confirmation' };
    expect(mayHaveSent(attempt)).toBe(true);
    expect(mayHaveSent({ outcome: null, failureCode: null })).toBe(true);
    expect(mayHaveSent({ outcome: 'failed', failureCode: 'questionnaire_required' })).toBe(false);
  });

  it('попытка автоотклика узнаётся по номеру', () => {
    expect(isAutoAttempt(autoAttemptId('item-1'))).toBe(true);
    expect(isAutoAttempt('item-1')).toBe(false);
  });
});
