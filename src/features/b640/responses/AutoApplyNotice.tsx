import { useState, type ReactNode } from 'react';
import { AUTO_APPLY_PAUSE_DAYS, type AutoApplyState } from '../../../../shared/autoApply';
import { t } from '../../../../shared/i18n/t';
import { isTauriEnvironment } from '../../../services/desktop/desktopBridge';
import { grantAccountCapabilityConsent } from '../../account/accountCapabilityConsentApi';
import { pauseCandidateAutomation, resumeCandidateAutomation } from '../../automation/automationApi';
import { CAPABILITY_CONSENT_CURRENT_VERSION } from '../../legal/capabilityConsents';
import { HH_RESUMES_QUERY } from '../account/hhResumesLink';
import { ConsentDialog, useAction } from '../account/consentParts';
import { markAutoCheckSeen } from '../apply/data/autoApplyApi';
import { openHhSignIn, showHhCaptcha } from '../apply/hh/hhDesktop';
import { openEasyApplyWindow, type EasyApplyWay } from '../apply/linkedin/easyApplyFailure';
import { Button, Link, StatusLine } from '../kit';
import { buildNodePath } from '../routes';
import { autoApplyNotice, type AutoApplyAction, type AutoApplyNotice as Notice } from './model/autoApplyNotice';

const KEPT_KEY = 'oq.responses.autoApplyKeptAt';

function readKept(): number {
  try {
    const value = Number(window.localStorage.getItem(KEPT_KEY));
    return Number.isInteger(value) && value > 0 ? value : 0;
  } catch {
    return 0;
  }
}

function rememberKept(count: number): void {
  try {
    window.localStorage.setItem(KEPT_KEY, String(count));
  } catch {
    // Без хранилища предложение вернётся при следующем входе.
  }
}

interface NoticeProps {
  readonly state: AutoApplyState | null | undefined;
  readonly on: boolean;
  readonly onSetup: () => void;
  /** Открыть «Настроить» на первом вопросе без ответа. */
  readonly onAnswer: () => void;
  readonly reload: () => void;
}

/** Поручение на отклики: без него сервер не отдаёт приложению ни одного отклика. */
function MandateStep({ reload }: Pick<NoticeProps, 'reload'>) {
  const [open, setOpen] = useState(false);
  const { busy, failed, run } = useAction(() => {
    setOpen(false);
    reload();
  });
  return (
    <>
      <Button size="sm" onClick={() => setOpen(true)}>
        {t('Дать согласие')}
      </Button>
      <ConsentDialog
        capability="actions_on_behalf"
        open={open}
        busy={busy}
        failed={failed}
        onGrant={() =>
          run(() =>
            grantAccountCapabilityConsent('actions_on_behalf', CAPABILITY_CONSENT_CURRENT_VERSION.actions_on_behalf),
          )
        }
        onClose={() => setOpen(false)}
      />
    </>
  );
}

/** Шаг в LinkedIn → что открыть в его окне. */
const LINKEDIN_WAYS: Readonly<Partial<Record<AutoApplyAction, EasyApplyWay>>> = {
  linkedin_sign_in: 'login',
  linkedin_captcha: 'window',
  linkedin_language: 'language',
};

/** Страница приложения: в браузере там загрузка, в самом приложении — его обновление. */
const AppPageLink = () => (
  <Link className="btn is-sm" to={buildNodePath('n06')}>{t('Приложение OpenQareer')}</Link>
);

/** Кнопка шага; `null` — в браузере окна площадки нет, шаг делают в приложении. */
function stepButton(action: AutoApplyAction, { onSetup, reload }: NoticeProps): ReactNode {
  const way = LINKEDIN_WAYS[action];
  if (way) {
    return isTauriEnvironment() ? (
      <Button size="sm" onClick={() => void openEasyApplyWindow(way, null)}>{t('Открыть LinkedIn')}</Button>
    ) : null;
  }
  switch (action) {
    case 'mandate':
      return <MandateStep reload={reload} />;
    case 'consent':
      return <Button size="sm" onClick={onSetup}>{t('Настроить')}</Button>;
    case 'plan':
      return <Link className="btn is-sm" to={buildNodePath('t03')}>{t('Подписка')}</Link>;
    case 'resumes':
      return isTauriEnvironment() ? (
        <Link className="btn is-sm" to={`${buildNodePath('n03')}?${HH_RESUMES_QUERY}`}>{t('Выбрать резюме')}</Link>
      ) : (
        <AppPageLink />
      );
    case 'update':
      return <AppPageLink />;
    case 'sign_in':
      return isTauriEnvironment() ? <Button size="sm" onClick={() => void openHhSignIn()}>{t('Войти')}</Button> : null;
    case 'captcha':
      return isTauriEnvironment() ? (
        <Button size="sm" onClick={() => void showHhCaptcha()}>{t('Открыть окно hh.ru')}</Button>
      ) : null;
    default:
      return null;
  }
}

/** После этих шагов отправку возобновляет сам кандидат; остальные снимаются выполненным шагом. */
const RESUMED_BY_HAND: ReadonlySet<AutoApplyAction> = new Set([
  'sign_in',
  'captcha',
  'linkedin_sign_in',
  'linkedin_captcha',
  'linkedin_language',
  'hh_vpn',
  'continue',
  'consent',
  'plan',
]);

/** Резюме hh.ru читаются только в приложении: браузер называет место и ведёт на его страницу. */
const stopText = ({ action, text }: Extract<Notice, { kind: 'stop' }>): string =>
  action === 'resumes' && !isTauriEnvironment() ? t('Подтвердите резюме на hh.ru в приложении OpenQareer') : text;

function StopLine({ notice, ...props }: NoticeProps & { readonly notice: Extract<Notice, { kind: 'stop' }> }) {
  const { busy, failed, run } = useAction(props.reload);
  const { action, applicationId } = notice;
  return (
    <StatusLine
      className="ot-auto-note"
      state="err"
      text={failed ? t('Не получилось возобновить автоотклики') : stopText(notice)}
      action={
        <>
          {stepButton(action, props)}
          {action === 'continue' && applicationId ? (
            <Link className="btn is-sm" to={buildNodePath('o01c', { responseId: applicationId })}>
              {t('Открыть отклик')}
            </Link>
          ) : null}
          {RESUMED_BY_HAND.has(action) ? (
            <Button size="sm" busy={busy} onClick={() => run(() => resumeCandidateAutomation(notice.platform))}>
              {action === 'hh_vpn' ? t('Повторить') : t('Продолжить')}
            </Button>
          ) : null}
        </>
      }
    />
  );
}

function UnconfirmedLine({ notice, reload }: Pick<NoticeProps, 'reload'> & { readonly notice: Extract<Notice, { kind: 'unconfirmed' }> }) {
  const { busy, run } = useAction(reload);
  const { applicationId, taskId, text } = notice;
  return (
    <StatusLine
      className="ot-auto-note"
      state="err"
      text={text}
      action={
        <>
          {applicationId ? (
            <Link className="btn is-sm" to={buildNodePath('o01c', { responseId: applicationId })}>
              {t('Открыть отклик')}
            </Link>
          ) : null}
          <Button size="sm" busy={busy} onClick={() => run(() => markAutoCheckSeen(taskId))}>
            {t('Скрыть')}
          </Button>
        </>
      }
    />
  );
}

function PauseOffer({ text, reload, onKeep }: Pick<NoticeProps, 'reload'> & { readonly text: string; readonly onKeep: () => void }) {
  const { busy, failed, run } = useAction(reload);
  return (
    <StatusLine
      className="ot-auto-note"
      state="wait"
      text={failed ? t('Не получилось поставить на паузу') : text}
      action={
        <>
          <Button size="sm" busy={busy} onClick={() => run(() => pauseCandidateAutomation(AUTO_APPLY_PAUSE_DAYS))}>
            {t('Поставить на паузу')}
          </Button>
          <Button size="sm" variant="quiet" onClick={onKeep}>
            {t({ id: 'autoApply.keepRunning', message: 'Оставить' })}
          </Button>
        </>
      }
    />
  );
}

/** B922: строка под «Автооткликами» — остановка с шагом, письмо на одобрение или предложение паузы. */
export function AutoApplyNotice(props: NoticeProps) {
  const [keptAt, setKeptAt] = useState(readKept);
  // В самом приложении ждать его не нужно: первый отклик оно возьмёт через минуту.
  const state = props.state && isTauriEnvironment() ? { ...props.state, waitingForApp: 0 } : props.state;
  const notice = autoApplyNotice(state, props.on, keptAt);
  if (!notice) return null;
  if (notice.kind === 'app') return <StatusLine className="ot-auto-note" state="wait" text={notice.text} />;
  if (notice.kind === 'stop') return <StopLine {...props} notice={notice} />;
  if (notice.kind === 'unconfirmed') return <UnconfirmedLine notice={notice} reload={props.reload} />;
  if (notice.kind === 'answers') {
    return (
      <StatusLine
        className="ot-auto-note"
        state="wait"
        text={notice.text}
        action={<Button size="sm" onClick={props.onAnswer}>{t('Ответить')}</Button>}
      />
    );
  }
  if (notice.kind === 'letter') {
    return (
      <StatusLine
        className="ot-auto-note"
        state="wait"
        text={notice.text}
        action={
          <Link className="btn is-sm" to={`${buildNodePath('o02', { responseId: notice.applicationId })}?step=letter`}>
            {t('Открыть письмо')}
          </Link>
        }
      />
    );
  }
  const keep = () => {
    rememberKept(notice.unanswered);
    setKeptAt(notice.unanswered);
  };
  return <PauseOffer text={notice.text} reload={props.reload} onKeep={keep} />;
}
