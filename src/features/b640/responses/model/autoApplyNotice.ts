import {
  AUTO_APPLY_NOT_SENT,
  AUTO_APPLY_OUTDATED,
  AUTO_APPLY_UNANSWERED_OFFER,
  AUTO_APPLY_WITHOUT_LETTER,
  type AutoApplyAwaiting,
  type AutoApplyPlatform,
  type AutoApplyState,
  type AutoApplyStop,
  type AutoApplyUnconfirmed,
  type AutoApplyWaiting,
} from '../../../../../shared/autoApply';
import type { FormAnswerKey } from '../../../../../shared/formAnswers';
import { HH_VPN_CHECK } from '../../../../../shared/hhVpnCheck';
import { hhVpnText } from '../../../connections/hhVpn';
import { hhApplyStep } from '../../../../../shared/hhCandidateSession';
import { t } from '../../../../../shared/i18n/t';

/** Что кандидат делает, чтобы автоотклики пошли дальше. */
export type AutoApplyAction =
  | 'mandate'
  | 'consent'
  | 'plan'
  | 'resumes'
  | 'update'
  | 'hh_vpn'
  | 'sign_in'
  | 'captcha'
  | 'linkedin_sign_in'
  | 'linkedin_captcha'
  | 'linkedin_language'
  | 'continue';

export type AutoApplyNotice =
  | {
      readonly kind: 'stop';
      readonly text: string;
      readonly action: AutoApplyAction;
      /** Отклик, который не ушёл или исход которого неизвестен. */
      readonly applicationId: string | null;
      /** Стоит только эта площадка: «Продолжить» снимает её остановку. */
      readonly platform?: AutoApplyPlatform;
    }
  /** Один отклик не подтвердился или не ушёл; остальные идут дальше. */
  | {
      readonly kind: 'unconfirmed';
      readonly text: string;
      readonly taskId: string;
      readonly applicationId: string | null;
    }
  | { readonly kind: 'app'; readonly text: string }
  /** B1012: формам не хватает ответов из «Настроить». */
  | { readonly kind: 'answers'; readonly text: string }
  | { readonly kind: 'letter'; readonly text: string; readonly applicationId: string }
  | { readonly kind: 'pause_offer'; readonly text: string; readonly unanswered: number };

interface Step {
  readonly text: string;
  readonly action: AutoApplyAction;
}

/** Шаг в LinkedIn: отклики hh.ru при нём не останавливаются. */
function linkedinStep(code: string): Step | null {
  switch (code) {
    case 'linkedin_not_signed_in':
      return { text: t('Войдите в LinkedIn, чтобы автоотклики там продолжились'), action: 'linkedin_sign_in' };
    case 'linkedin_captcha':
      return { text: t('LinkedIn просит пройти проверку'), action: 'linkedin_captcha' };
    case 'linkedin_not_english':
      return { text: t('Выберите в LinkedIn английский язык, чтобы автоотклики там продолжились'), action: 'linkedin_language' };
    default:
      return null;
  }
}

/** Шаг один на все отклики: после него очередь идёт дальше. Компания — на чьём отклике встали. */
function commonStep({ code, company }: AutoApplyStop): Step | null {
  switch (code) {
    case 'apply_mandate_required':
      return { text: t('Автоотклики ждут вашего согласия на отправку'), action: 'mandate' };
    case 'automation_consent_required':
      return { text: t('Автоотклики ждут вашего согласия на отправку'), action: 'consent' };
    case 'max_plan_required':
      return { text: t('Автоотклики доступны на тарифе Max'), action: 'plan' };
    case AUTO_APPLY_OUTDATED:
      return { text: t('Обновите приложение OpenQareer, чтобы автоотклики продолжились'), action: 'update' };
    case 'quota_exhausted':
      return { text: t('Автоотклики этого месяца закончились'), action: 'plan' };
    case 'hh_resumes_not_read':
      return { text: t('Подтвердите резюме на hh.ru для автооткликов'), action: 'resumes' };
    case HH_VPN_CHECK:
      return { text: hhVpnText(), action: 'hh_vpn' };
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
      return linkedinStep(code);
  }
}

/** LinkedIn о неизвестном исходе сообщает одним кодом, остальные значат «точно не отправлен». */
function linkedinFailedText({ code, company }: AutoApplyStop): string {
  const name = company ?? 'LinkedIn';
  if (code === 'no_confirmation') {
    return t('{company}: LinkedIn не подтвердил отклик, проверьте его в LinkedIn', { company: name });
  }
  return code === 'questionnaire_required'
    ? t('{company}: работодатель просит ответить на вопросы, отклик не отправлен', { company: name })
    : t('{company}: отклик не отправлен', { company: name });
}

/** Форма работодателя: неизвестный исход — один код, остальные значат «точно не отправлен». */
function siteFailedText({ code, company }: AutoApplyStop): string {
  const name = company ?? t('Сайт работодателя');
  switch (code) {
    case 'no_confirmation':
      return t('{company}: сайт работодателя не подтвердил отклик, проверьте его', { company: name });
    case 'questionnaire_required':
      return t('{company}: работодатель просит ответить на вопросы, отклик не отправлен', { company: name });
    case 'consent_required':
      return t('{company}: в форме нужно ваше согласие, отклик не отправлен', { company: name });
    case 'form_captcha':
      return t('{company}: сайт просит пройти проверку, отклик не отправлен', { company: name });
    case 'form_account_required':
      return t('{company}: на сайте нужен вход, отклик не отправлен', { company: name });
    default:
      return t('{company}: отклик не отправлен', { company: name });
  }
}

/** Остановка на одном отклике: точно не ушёл — причина, неизвестно — просим проверить на hh.ru. */
function failedText({ code, company }: AutoApplyStop): string {
  const name = company ?? 'hh.ru';
  if (code === AUTO_APPLY_WITHOUT_LETTER) {
    return t('{company}: hh.ru принял отклик без письма, проверьте его на hh.ru', { company: name });
  }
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

function failedTextOf(stop: AutoApplyStop): string {
  if (stop.platform === 'site') return siteFailedText(stop);
  return stop.platform === 'linkedin' ? linkedinFailedText(stop) : failedText(stop);
}

function stopNotice(stop: AutoApplyStop): AutoApplyNotice {
  const isOwn = stop.platform === 'linkedin' || stop.platform === 'site';
  // У LinkedIn шаг всей площадки приходит без компании, с компанией — остановка на одном отклике.
  const common = isOwn && stop.company ? null : commonStep(stop);
  return {
    kind: 'stop',
    text: common?.text ?? failedTextOf(stop),
    action: common?.action ?? 'continue',
    applicationId: common ? null : stop.applicationId,
    ...(stop.platform ? { platform: stop.platform } : {}),
  };
}

function unconfirmedNotice({ taskId, ...outcome }: AutoApplyUnconfirmed): AutoApplyNotice {
  return { kind: 'unconfirmed', taskId, applicationId: outcome.applicationId, text: failedTextOf(outcome) };
}

function letterNotice({ count, company, applicationId, missingFact }: AutoApplyWaiting): AutoApplyNotice {
  if (missingFact) {
    const text = t('{company}: в письме есть факт, которого нет в профиле: «{fact}»', { company, fact: missingFact });
    return { kind: 'letter', applicationId, text };
  }
  const text =
    count === 1
      ? t('{company}: письмо ждёт вашего одобрения', { company })
      : t('{company}: письмо ждёт вашего одобрения, всего писем: {count}', { company, count });
  return { kind: 'letter', applicationId, text };
}

const topicOf = (key: FormAnswerKey): string => {
  switch (key) {
    case 'background':
      return t('проверка биографии');
    case 'companyRules':
      return t('правила компании');
    case 'arbitration':
      return t('арбитраж');
    case 'adult':
      return t('возраст');
    case 'sms':
      return t('SMS об отклике');
  }
};

function answersNotice({ count, keys }: AutoApplyAwaiting): AutoApplyNotice {
  return {
    kind: 'answers',
    text: t(
      '{count, plural, one {# отклик ждёт} few {# отклика ждут} many {# откликов ждут} other {# отклика ждут}} ваших ответов для форм: {topics}',
      { count, topics: keys.map(topicOf).join(', ') },
    ),
  };
}

/** Отправляет приложение на компьютере: пока оно закрыто, отклики ждут и лимит дня не тратится. */
function appNotice(count: number): AutoApplyNotice {
  return {
    kind: 'app',
    text: t(
      '{count, plural, one {# отклик ждёт} few {# отклика ждут} many {# откликов ждут} other {# отклика ждут}} отправки: откройте приложение на компьютере',
      { count },
    ),
  };
}

/**
 * B922: одна строка под «Автооткликами» — самое важное сейчас: остановка, письмо на одобрение,
 * закрытое приложение или предложение паузы. `keptAt` — при каком числе без ответа кандидат уже нажал «Оставить»: снова
 * предлагаем ещё через столько же.
 */
export function autoApplyNotice(
  state: AutoApplyState | null | undefined,
  on: boolean,
  keptAt = 0,
): AutoApplyNotice | null {
  if (!state || !on) return null;
  if (state.stop) return stopNotice(state.stop);
  if (state.unconfirmed) return unconfirmedNotice(state.unconfirmed);
  if (state.waiting) return letterNotice(state.waiting);
  if (state.awaiting) return answersNotice(state.awaiting);
  if (state.waitingForApp > 0) return appNotice(state.waitingForApp);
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
