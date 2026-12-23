import {
  AUTO_APPLY_NOT_SENT,
  AUTO_APPLY_UNANSWERED_OFFER,
  type AutoApplyState,
  type AutoApplyStop,
  type AutoApplyWaiting,
} from '../../../../../shared/autoApply';
import { hhApplyStep } from '../../../../../shared/hhCandidateSession';
import { t } from '../../../../../shared/i18n/t';

/** Что кандидат делает, чтобы автоотклики пошли дальше. */
export type AutoApplyAction = 'mandate' | 'consent' | 'plan' | 'resumes' | 'sign_in' | 'captcha' | 'continue';

export type AutoApplyNotice =
  | {
      readonly kind: 'stop';
      readonly text: string;
      readonly action: AutoApplyAction;
      /** Отклик, который не ушёл или исход которого неизвестен. */
      readonly applicationId: string | null;
    }
  | { readonly kind: 'letter'; readonly text: string; readonly applicationId: string }
  | { readonly kind: 'pause_offer'; readonly text: string; readonly unanswered: number };

/** Шаг один на все отклики: после него очередь идёт дальше. Компания — на чьём отклике встали. */
function commonStep({ code, company }: AutoApplyStop): { readonly text: string; readonly action: AutoApplyAction } | null {
  switch (code) {
    case 'apply_mandate_required':
      return { text: t('Автоотклики ждут вашего согласия на отправку'), action: 'mandate' };
    case 'automation_consent_required':
      return { text: t('Автоотклики ждут вашего согласия на отправку'), action: 'consent' };
    case 'max_plan_required':
      return { text: t('Автоотклики доступны на тарифе Max'), action: 'plan' };
    case 'quota_exhausted':
      return { text: t('Автоотклики этого месяца закончились'), action: 'plan' };
    case 'hh_resumes_not_read':
      return { text: t('Выберите резюме hh.ru для автооткликов'), action: 'resumes' };
    case 'not_signed_in':
      return {
        text: company
          ? t('{company}: отклик не подтверждён, войдите в hh.ru', { company })
          : t('Войдите в hh.ru, чтобы автоотклики продолжились'),
        action: 'sign_in',
      };
    case 'captcha':
      return {
        text: company
          ? t('{company}: отклик не подтверждён, hh.ru просит пройти проверку', { company })
          : t('hh.ru просит пройти проверку'),
        action: 'captcha',
      };
    default:
      return null;
  }
}

/** Остановка на одном отклике: точно не ушёл — причина, неизвестно — просим проверить на hh.ru. */
function failedText({ code, company }: AutoApplyStop): string {
  const name = company ?? 'hh.ru';
  switch (hhApplyStep(code)) {
    case 'questionnaire':
      return t('{company}: работодатель просит ответить на вопросы, отклик не отправлен', { company: name });
    case 'consent':
      return t('{company}: в форме нужно ваше согласие, отклик не отправлен', { company: name });
    case 'relocation':
      return t('{company}: вакансия в другом городе, отклик не отправлен', { company: name });
    case 'visibility':
      return t('{company}: резюме скрыто на hh.ru, отклик не отправлен', { company: name });
    default:
      return AUTO_APPLY_NOT_SENT.has(code)
        ? t('{company}: отклик не отправлен', { company: name })
        : t('{company}: hh.ru не подтвердил отклик, проверьте его на hh.ru', { company: name });
  }
}

function stopNotice(stop: AutoApplyStop): AutoApplyNotice {
  const common = commonStep(stop);
  return {
    kind: 'stop',
    text: common?.text ?? failedText(stop),
    action: common?.action ?? 'continue',
    applicationId: common ? null : stop.applicationId,
  };
}

function letterNotice({ count, company, applicationId }: AutoApplyWaiting): AutoApplyNotice {
  const text =
    count === 1
      ? t('{company}: письмо ждёт вашего одобрения', { company })
      : t('{company}: письмо ждёт вашего одобрения, всего писем: {count}', { company, count });
  return { kind: 'letter', applicationId, text };
}

/**
 * B922: одна строка под «Автооткликами» — самое важное сейчас: остановка, письмо на одобрение или
 * предложение паузы. `keptAt` — при каком числе без ответа кандидат уже нажал «Оставить»: снова
 * предлагаем ещё через столько же.
 */
export function autoApplyNotice(
  state: AutoApplyState | null | undefined,
  on: boolean,
  keptAt = 0,
): AutoApplyNotice | null {
  if (!state || !on) return null;
  if (state.stop) return stopNotice(state.stop);
  if (state.waiting) return letterNotice(state.waiting);
  const { unanswered } = state;
  // Кто-то ответил — счёт пошёл заново, прежнее «Оставить» больше ни к чему.
  const since = unanswered < keptAt ? 0 : keptAt;
  if (unanswered < since + AUTO_APPLY_UNANSWERED_OFFER) return null;
  return {
    kind: 'pause_offer',
    unanswered,
    text: t(
      '{count, plural, one {На # последний автоотклик} few {На # последних автоотклика} many {На # последних автооткликов} other {На # последних автоотклика}} пока нет ответа',
      { count: unanswered },
    ),
  };
}
