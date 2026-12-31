import { describe, expect, it } from 'vitest';
import type { AutoApplyState } from '../../../../../shared/autoApply';
import { hhVpnText } from '../../../connections/hhVpn';
import { autoApplyNotice } from './autoApplyNotice';

const CALM: AutoApplyState = { stop: null, unconfirmed: null, waiting: null, unanswered: 0, waitingForApp: 0 };
const stop = (code: string, company: string | null = null): AutoApplyState => ({
  ...CALM,
  stop: { code, company, applicationId: company ? 'card-1' : null },
});

describe('B922: строка под «Автооткликами»', () => {
  it('всё идёт, автоотклики выключены или кандидату не включены — строки нет', () => {
    expect(autoApplyNotice(CALM, true)).toBeNull();
    expect(autoApplyNotice(null, true)).toBeNull();
    expect(autoApplyNotice(undefined, true)).toBeNull();
    expect(autoApplyNotice(stop('captcha'), false)).toBeNull();
  });

  it.each([
    ['apply_mandate_required', 'mandate'],
    ['automation_consent_required', 'consent'],
    ['max_plan_required', 'plan'],
    ['quota_exhausted', 'plan'],
    ['hh_resumes_not_read', 'resumes'],
    ['not_signed_in', 'sign_in'],
    ['captcha', 'captcha'],
  ])('%s зовёт к своему шагу', (code, action) => {
    expect(autoApplyNotice(stop(code), true)).toMatchObject({ kind: 'stop', action });
  });

  it('отклик без письма: просим проверить его', () => {
    expect(autoApplyNotice(stop('sent_without_letter', 'Ромашка'), true)).toMatchObject({
      action: 'continue',
      applicationId: 'card-1',
      text: 'Ромашка: hh.ru принял отклик без письма, проверьте его на hh.ru',
    });
  });

  it('неизвестный исход не выдаётся за «не отправлен»: просим проверить', () => {
    for (const code of ['no_confirmation', 'page_load_timeout', 'desktop_failed', 'hh_error']) {
      expect(autoApplyNotice(stop(code, 'Ромашка'), true)).toEqual({
        kind: 'stop',
        action: 'continue',
        applicationId: 'card-1',
        text: 'Ромашка: hh.ru не подтвердил отклик, проверьте его на hh.ru',
      });
    }
    for (const code of ['captcha', 'not_signed_in']) {
      expect(autoApplyNotice(stop(code, 'Ромашка'), true)?.text).toContain('Ромашка: отклик не подтверждён');
    }
  });

  it.each([
    ['hh', 'no_confirmation', 'Ромашка: hh.ru не подтвердил отклик, проверьте его на hh.ru'],
    ['linkedin', 'no_confirmation', 'Ромашка: LinkedIn не подтвердил отклик, проверьте его в LinkedIn'],
    ['hh', 'check_not_sent', 'Ромашка: отклик не отправлен'],
    ['linkedin', 'check_not_sent', 'Ромашка: отклик не отправлен'],
  ] as const)('%s, %s: один отклик, остальные идут дальше', (platform, code, text) => {
    const unconfirmed = { taskId: 't1', code, platform, company: 'Ромашка', applicationId: 'card-1' };
    expect(autoApplyNotice({ ...CALM, unconfirmed }, true)).toEqual({ kind: 'unconfirmed', taskId: 't1', applicationId: 'card-1', text });
  });

  it('точно не ушёл — называет причину', () => {
    expect(autoApplyNotice(stop('questionnaire_required', 'Ромашка'), true)?.text).toBe(
      'Ромашка: работодатель просит ответить на вопросы, отклик не отправлен',
    );
    expect(autoApplyNotice(stop('letter_not_kept', 'Ромашка'), true)?.text).toBe('Ромашка: отклик не отправлен');
  });

  it.each([
    ['linkedin_not_signed_in', 'linkedin_sign_in', 'Войдите в LinkedIn, чтобы автоотклики там продолжились'],
    ['linkedin_captcha', 'linkedin_captcha', 'LinkedIn просит пройти проверку'],
    ['linkedin_not_english', 'linkedin_language', 'Выберите в LinkedIn английский язык, чтобы автоотклики там продолжились'],
  ])('%s зовёт к шагу в LinkedIn', (code, action, text) => {
    expect(autoApplyNotice(stop(code), true)).toEqual({ kind: 'stop', action, text, applicationId: null });
  });

  it('площадка встала целиком: шаг, а «Продолжить» снимает только её', () => {
    const state = { ...CALM, stop: { code: 'linkedin_captcha', platform: 'linkedin' as const, company: null, applicationId: null } };
    expect(autoApplyNotice(state, true)).toEqual({
      kind: 'stop', action: 'linkedin_captcha', text: 'LinkedIn просит пройти проверку', applicationId: null, platform: 'linkedin',
    });
  });

  it('hh.ru увидел VPN: тот же текст, что на других экранах, и «Повторить»', () => {
    expect(autoApplyNotice(stop('hh_vpn_check'), true)).toEqual({
      kind: 'stop', action: 'hh_vpn', text: hhVpnText(), applicationId: null,
    });
  });

  it('приложение закрыто: говорит, сколько откликов ждёт и что сделать', () => {
    const text = (waitingForApp: number) => autoApplyNotice({ ...CALM, waitingForApp, unanswered: 40 }, true)?.text;
    expect(text(1)).toBe('1 отклик ждёт отправки: откройте приложение на компьютере');
    expect(text(3)).toBe('3 отклика ждут отправки: откройте приложение на компьютере');
    expect(text(12)).toBe('12 откликов ждут отправки: откройте приложение на компьютере');
    expect(autoApplyNotice({ ...stop('captcha'), waitingForApp: 3 }, true)?.kind).toBe('stop');
  });

  it('отклик LinkedIn называет LinkedIn, а не hh.ru', () => {
    const at = (code: string) =>
      autoApplyNotice({ ...CALM, stop: { code, platform: 'linkedin', company: 'Ромашка', applicationId: 'card-1' } }, true);
    expect(at('no_confirmation')).toEqual({
      kind: 'stop',
      action: 'continue',
      applicationId: 'card-1',
      platform: 'linkedin',
      text: 'Ромашка: LinkedIn не подтвердил отклик, проверьте его в LinkedIn',
    });
    expect(at('form_incomplete')?.text).toBe('Ромашка: отклик не отправлен');
    expect(at('questionnaire_required')?.text).toContain('просит ответить на вопросы, отклик не отправлен');
  });

  it.each([
    ['no_confirmation', 'Ромашка: сайт работодателя не подтвердил отклик, проверьте его'],
    ['questionnaire_required', 'Ромашка: работодатель просит ответить на вопросы, отклик не отправлен'],
    ['consent_required', 'Ромашка: в форме нужно ваше согласие, отклик не отправлен'],
    ['form_captcha', 'Ромашка: сайт просит пройти проверку, отклик не отправлен'],
    ['form_account_required', 'Ромашка: на сайте нужен вход, отклик не отправлен'],
    ['form_unknown', 'Ромашка: отклик не отправлен'],
  ])('форма работодателя, %s: причина и карточка отклика', (code, text) => {
    const state = { ...CALM, stop: { code, platform: 'site' as const, company: 'Ромашка', applicationId: 'card-1' } };
    expect(autoApplyNotice(state, true)).toEqual({ kind: 'stop', action: 'continue', applicationId: 'card-1', platform: 'site', text });
  });

  it('остановка важнее письма, письмо важнее предложения паузы', () => {
    const waiting = { count: 2, company: 'Василёк', applicationId: 'card-2' };
    expect(autoApplyNotice({ ...CALM, waiting: { ...waiting, missingFact: 'директор завода' } }, true)).toMatchObject({
      kind: 'letter', applicationId: 'card-2', text: 'Василёк: в письме есть факт, которого нет в профиле: «директор завода»',
    });
    const all = { ...stop('captcha'), waiting, unanswered: 40 };
    expect(autoApplyNotice(all, true)?.kind).toBe('stop');
    expect(autoApplyNotice({ ...all, stop: null }, true)).toEqual({
      kind: 'letter',
      applicationId: 'card-2',
      text: 'Василёк: письмо ждёт вашего одобрения, всего писем: 2',
    });
    expect(autoApplyNotice({ ...all, stop: null, unconfirmed: null, waiting: null }, true)?.kind).toBe('pause_offer');
  });

  it('пауза предлагается с 30 без ответа, после «Оставить» — ещё через 30, после ответа — заново', () => {
    const at = (unanswered: number, keptAt = 0) => autoApplyNotice({ ...CALM, unanswered }, true, keptAt)?.kind;
    expect(at(29)).toBeUndefined();
    expect(at(30)).toBe('pause_offer');
    expect(at(45, 30)).toBeUndefined();
    expect(at(60, 30)).toBe('pause_offer');
    expect(at(12, 45)).toBeUndefined();
    expect(at(30, 45)).toBe('pause_offer');
  });
});
