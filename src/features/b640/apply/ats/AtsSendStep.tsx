import { t } from '../../../../../shared/i18n/t';
import { clockTime, dayMonth, isRussianInterface } from '../../../../../shared/i18n/dates';
import { answerLabel, formAnswersTitle } from '../model/phoneTexts';
import { grantAccountCapabilityConsent } from '../../../account/accountCapabilityConsentApi';
import { CAPABILITY_CONSENT_CURRENT_VERSION } from '../../../legal/capabilityConsents';
import { ConsentDialog, useAction } from '../../account/consentParts';
import { Button, Icon, Link, ResultLine, StatusLine } from '../../kit';
import { buildNodePath } from '../../routes';
import type { ApplyStep } from '../model/applyModel';
import { elapsedLabel } from '../hh/hhSendModel';
import { LoadFailed } from '../ApplyLoading';
import { AtsCodeAgain } from './AtsCodeAgain';
import { useStateCopy } from '../wide/useStateCopy';
import { useMarkSent } from '../hh/useMarkSent';
import { AtsAgain } from './AtsAgain';
import { AtsCode } from './AtsCode';
import type { AtsConfirmation } from './atsFormTypes';
import type { AtsObstacle } from './atsRun';
import { isLive } from './useAtsWindow';
import { canSendAts, type AtsApplyControls, type AtsApplyState } from './useAtsApply';

export interface AtsSendStepProps {
  readonly apply: AtsApplyControls;
  readonly url: string | null;
  readonly employer: string;
  readonly applicationId: string;
  readonly approvedLabel: string;
  readonly letterText: string;
  readonly hasResume: boolean;
  /** Готовых ответов анкеты. */
  readonly answered: number;
  readonly onSent: () => Promise<void>;
  readonly onStep: (step: ApplyStep) => void;
}

function Part({
  title,
  ready,
  text,
  onOpen,
}: {
  readonly title: string;
  readonly ready: boolean;
  readonly text?: string;
  readonly onOpen: () => void;
}) {
  return (
    <li className="row">
      <div>
        <button className="row-title ap-pick" type="button" onClick={onOpen}>
          {title}
        </button>
        {text ? <p className="ap-lines">{text}</p> : null}
      </div>
      {ready ? <span className="tag ok">{t('готово')}</span> : null}
    </li>
  );
}

const pad = (value: number) => String(value).padStart(2, '0');

/** «Отправлено 25.11, 14:32 · jobs.lever.co». */
export function sentText({ host, pressedAtMs }: AtsConfirmation): string {
  if (pressedAtMs === null) return t('Отправлено · {host}', { host });
  const at = new Date(pressedAtMs);
  const day = isRussianInterface()
    ? `${pad(at.getDate())}.${pad(at.getMonth() + 1)}`
    : dayMonth(at, 'short');
  const time = clockTime(at);
  return t('Отправлено {day}, {time} · {host}', { day, time, host });
}

function Done({ text, path }: { readonly text: string; readonly path: string }) {
  return (
    <>
      <ResultLine text={text} />
      <div className="actions">
        <Link className="btn is-primary" to={path}>
          <Icon name="right" />
          {t('К отклику')}
        </Link>
      </div>
    </>
  );
}

function Reading() {
  return (
    <p className="ls-state" role="status">
      {t('Загружаем анкету…')}
    </p>
  );
}

const isUnopened = (state: AtsApplyState): boolean =>
  state.kind === 'read_failed' && state.unopened === true;

function UnopenedLine() {
  return (
    <StatusLine
      state="err"
      text={t('Сайт работодателя не открылся из вашей сети. Отклик не отправлен.')}
    />
  );
}

function TryAgain(props: { readonly variant?: 'primary'; readonly onClick: () => void }) {
  return (
    <Button icon="refresh" {...props}>
      {t('Попробовать снова')}
    </Button>
  );
}

/** Анкеты нет: не открылся сайт работодателя (B979) или не прочиталась форма. */
export function ReadFailed({
  apply: { state, retry },
  url,
}: {
  readonly apply: Pick<AtsApplyControls, 'state' | 'retry'>;
  readonly url: string | null;
}) {
  if (!isUnopened(state)) return <LoadFailed text={t('Анкета не загрузилась')} onRetry={retry} />;
  return (
    <>
      <UnopenedLine />
      <div className="actions">
        <TryAgain onClick={retry} />
        {url ? <OpenOnSite url={url} state={state} /> : null}
      </div>
    </>
  );
}

function failedText(rejected: AtsObstacle | undefined, host: string): string {
  if (!rejected) return t('Отклик не отправлен. Повторите.');
  if (rejected === 'button')
    return t('Отклик не отправлен: кнопка отправки на {host} не сработала. Повторите.', { host });
  if (rejected === 'letter') return t('Письмо не приложилось, отклик не отправлен. Повторите.');
  return rejected === 'resume'
    ? t('{host} не принял резюме. Повторите.', { host })
    : t('{host} не принял письмо. Повторите.', { host });
}

function captchaText({ host, live }: { readonly host: string; readonly live: boolean }): string {
  if (!live) return t('Проверка на {host}', { host });
  return t('Форма заполнена. Откройте её, пройдите проверку и отправьте отклик.');
}

const errorLine = (text: string) => <StatusLine state="err" text={text} />;

function Outcome({
  state,
  host,
  path,
  onRetry,
}: {
  readonly state: AtsApplyState;
  readonly host: string;
  readonly path: string;
  readonly onRetry: () => void;
}) {
  switch (state.kind) {
    case 'reading':
      return <Reading />;
    case 'read_failed':
      return isUnopened(state) ? (
        <UnopenedLine />
      ) : (
        <LoadFailed text={t('Анкета не загрузилась')} onRetry={onRetry} />
      );
    case 'sending':
      return (
        <StatusLine
          state="wait"
          text={t('Ждём ответа {host} · {time}', { host, time: elapsedLabel(state.seconds) })}
        />
      );
    case 'code':
      return state.sending ? (
        <StatusLine state="wait" text={t('Ждём ответа {host}', { host: state.host })} />
      ) : null;
    case 'captcha':
      return <StatusLine state="wait" text={captchaText(state)} />;
    case 'unconfirmed':
      return errorLine(
        t('{host} не подтвердил отклик. Проверьте его на {host}.', { host: state.host }),
      );
    case 'closed':
      return <StatusLine state="err" text={t('Вакансию сняли, отправлять некуда')} />;
    case 'refused':
      return <StatusLine state="err" text={t('{host} не принял отклик.', { host: state.host })} />;
    case 'failed':
      return <StatusLine state="err" text={failedText(state.rejected, host)} />;
    case 'sent':
      return <Done text={sentText(state.receipt)} path={path} />;
    default:
      return null;
  }
}

/** B787: поручение спрашивают один раз — с первым откликом; после согласия отклик уходит дальше. */
function MandateDialog({ apply }: { readonly apply: AtsApplyControls }) {
  const { busy, failed, run } = useAction(apply.send);
  return (
    <ConsentDialog
      capability="actions_on_behalf"
      open={apply.state.kind === 'mandate'}
      busy={busy}
      failed={failed}
      onGrant={() =>
        run(() =>
          grantAccountCapabilityConsent(
            'actions_on_behalf',
            CAPABILITY_CONSENT_CURRENT_VERSION.actions_on_behalf,
          ),
        )
      }
      onClose={apply.cancel}
    />
  );
}

/** Сайт не открылся в приложении — вакансию открывает кандидат: на 390 кнопка остаётся с подписью. */
function OpenOnSite({ url, state }: { readonly url: string; readonly state: AtsApplyState }) {
  const unopened = isUnopened(state);
  const label = unopened ? t('Открыть вакансию') : t('Вакансия на сайте');
  return (
    <a
      className={unopened ? 'btn' : 'btn m-ico'}
      aria-label={label}
      href={url}
      target="_blank"
      rel="noopener noreferrer"
    >
      <Icon name="out" />
      {label}
    </a>
  );
}

/** Действия мимо формы: сама вакансия и отметка об отклике. */
function OtherActions({
  state,
  url,
  marking,
}: {
  readonly state: AtsApplyState;
  readonly url: string | null;
  readonly marking: ReturnType<typeof useMarkSent>;
}) {
  return (
    <>
      {url ? <OpenOnSite url={url} state={state} /> : null}
      <Button
        variant="quiet"
        icon="checkc"
        busy={marking.state.kind === 'busy'}
        disabled={state.kind === 'sending' || (state.kind === 'code' && state.sending)}
        onClick={marking.mark}
      >
        {t('Я уже откликнулся')}
      </Button>
    </>
  );
}

function SendActions({
  props,
  marking,
}: {
  props: AtsSendStepProps;
  marking: ReturnType<typeof useMarkSent>;
}) {
  const { apply, url } = props;
  const { state, missing } = apply;
  const mobile = useStateCopy();
  const answerFirst = canSendAts(state.kind) && missing > 0;
  if (state.kind === 'code') {
    return (
      <AtsCode sending={state.sending === true} error={state.error} onSend={apply.sendCode}>
        {mobile ? <AtsCodeAgain apply={apply} disabled={state.sending === true} /> : null}
        <OtherActions state={state} url={url} marking={marking} />
      </AtsCode>
    );
  }
  return (
    <div className="actions">
      {answerFirst ? (
        <Button variant="primary" icon="edit" onClick={() => props.onStep('form')}>
          {answerLabel(missing)}
        </Button>
      ) : null}
      {isLive(state) ? (
        <Button variant="primary" icon="out" onClick={apply.showForm}>
          {t('Открыть форму')}
        </Button>
      ) : null}
      {isUnopened(state) ? <TryAgain variant="primary" onClick={apply.retry} /> : null}
      {'live' in state || answerFirst || state.kind === 'closed' || isUnopened(state) ? null : (
        <Button
          variant="primary"
          icon="send"
          busy={state.kind === 'sending'}
          disabled={!canSendAts(state.kind)}
          onClick={apply.send}
        >
          {t('Отправить отклик')}
        </Button>
      )}
      <OtherActions state={state} url={url} marking={marking} />
    </div>
  );
}

/** Ответы формы целиком: вопрос и то, что в него встанет. */
function Answers({ items }: Pick<AtsApplyControls, 'items'>) {
  if (items.length === 0) return null;
  return (
    <details className="more-n">
      <summary>
        <Icon name="down" />
        {t('Ответы · {count}', { count: items.length })}
      </summary>
      <ul className="cb-list" aria-label={t('Ответы')}>
        {items.map((item) => (
          <li className="cb-item" key={item.key}>
            <div className="cb-main">
              <p className="cb-l">{item.question}</p>
              <p className="cb-t">{item.answer}</p>
            </div>
          </li>
        ))}
      </ul>
    </details>
  );
}

const UNREAD: ReadonlySet<AtsApplyState['kind']> = new Set(['reading', 'read_failed']);

function titleOf({ state, missing }: AtsApplyControls): string {
  if (state.kind === 'closed') return t('Вакансия закрыта');
  if (state.kind === 'code') return t('На почту пришёл код');
  if (state.kind === 'captcha') return t('Пройдите проверку');
  if (state.kind === 'unconfirmed') return t('Отклик не подтверждён');
  return missing > 0 || isUnopened(state)
    ? t('Отправьте отклик')
    : t('Всё одобрено — можно отправлять');
}

/** Письмо «готово», только когда в форме есть поле для него. */
function LetterPart({
  props: { apply, approvedLabel, letterText, onStep },
  done,
}: {
  readonly props: AtsSendStepProps;
  readonly done: boolean;
}) {
  const { host, letterPlace } = apply;
  return (
    <>
      <Part
        title={t('Письмо · {approvedLabel}', { approvedLabel })}
        text={letterText}
        ready={letterPlace === 'found'}
        onOpen={() => onStep('letter')}
      />
      {letterPlace === 'none' && !done ? (
        <li className="row">
          <StatusLine
            state="err"
            text={t('На {host} нет поля для письма, отклик уйдёт без него', { host })}
          />
        </li>
      ) : null}
    </>
  );
}

/** Резюме «готово», пока не видно, что форме его некуда приложить. */
function ResumePart({
  props: { apply, hasResume, onStep },
  done,
}: {
  readonly props: AtsSendStepProps;
  readonly done: boolean;
}) {
  const { host, resumePlace } = apply;
  return (
    <>
      <Part
        title={t('Резюме')}
        ready={hasResume && resumePlace !== 'none'}
        onOpen={() => onStep('resume')}
      />
      {resumePlace === 'none' && !done ? (
        <li className="row">
          <StatusLine
            state="err"
            text={t('На {host} нет поля для резюме, отклик уйдёт без него', { host })}
          />
        </li>
      ) : null}
    </>
  );
}

/** Шаг «Отправка» в приложении: форма сайта работодателя уходит одним нажатием (B787). */
export function AtsSendStep(props: AtsSendStepProps) {
  const { apply, onStep, answered } = props;
  const { state } = apply;
  const marking = useMarkSent(props.onSent);
  const path = buildNodePath('o01c', { responseId: props.applicationId });
  const marked = state.kind !== 'sent' && marking.state.kind === 'done';
  const done = marked || state.kind === 'sent';
  return (
    <section className="lead" aria-labelledby="w-title">
      <h2 className="lead-title is-long" id="w-title" tabIndex={-1}>
        {done ? t('Отклик отправлен') : titleOf(apply)}
      </h2>
      <ul className="rows exp-rows ap-parts" aria-label={t('Что уйдёт в отклике')}>
        <li className="row">
          <div>
            <div className="row-title">{props.employer || apply.host}</div>
            {props.employer ? <p className="ap-lines">{apply.host}</p> : null}
          </div>
        </li>
        <LetterPart props={props} done={done} />
        <ResumePart props={props} done={done} />
        {answered > 0 ? (
          <Part
            title={formAnswersTitle(answered)}
            ready={!UNREAD.has(state.kind) && apply.missing === 0}
            onOpen={() => onStep('form')}
          />
        ) : null}
      </ul>
      <Answers items={apply.items} />
      {done ? null : <SendActions props={props} marking={marking} />}
      {marked ? (
        <Done text={t('Отклик отмечен как отправленный')} path={path} />
      ) : (
        <Outcome state={state} host={apply.host} path={path} onRetry={apply.retry} />
      )}
      {state.kind === 'unconfirmed' && !state.live && !done ? (
        <AtsAgain onAgain={apply.again} />
      ) : null}
      {marking.state.kind === 'error' ? <StatusLine state="err" text={marking.state.text} /> : null}
      <MandateDialog apply={apply} />
    </section>
  );
}
