import { t } from '../../../../../shared/i18n/t';
import { useEffect, useRef, useState } from 'react';
import type { HhFormAnswer } from '../../../../../shared/hhCandidateSession';
import { grantAccountCapabilityConsent } from '../../../account/accountCapabilityConsentApi';
import { CAPABILITY_CONSENT_CURRENT_VERSION } from '../../../legal/capabilityConsents';
import { ConsentDialog, useAction } from '../../account/consentParts';
import { Button, Dialog, Icon, Link, ResultLine, StatusLine, useToast } from '../../kit';
import { formAnswersTitle, hhConfirmLine } from '../model/phoneTexts';
import { HhOutdatedLine } from './HhOutdatedLine';
import { HhAlready, HhAsks, HhFormSent, HhSending, HhSignIn } from './HhPhoneStates';
import { buildNodePath } from '../../routes';
import { UNKNOWN_VACANCY_TITLE, type ApplyHead } from '../model/applyModel';
import { showHhCaptcha, showHhResponse } from './hhDesktop';
import { HhResumeEdits } from './HhResumeEdits';
import { HhResumeSheet } from './HhResumeSheet';
import { AutoUnconfirmed } from '../ats/AtsAgain';
import { useHhResumeEdits } from './useHhResumeEdits';
import { elapsedLabel, QUESTION_TEXT, uniqueResumeTitle, type HhSendQuestion } from './hhSendModel';
import { useHhApply, type HhApplyControls, type HhApplyInput } from './useHhApply';
import { WithHhResumes } from './sharedHhResumes';
import { useHhVpnBlocked } from '../../../connections/hhVpn';
import { HhVpnLine } from './HhVpnLine';
import type { HhResumesState } from './useHhResumes';
import { useStateCopy } from '../wide/useStateCopy';

export interface HhSendStepProps {
  /** Вакансия платформы: с ней сверяются резюме hh.ru (B678). */
  readonly vacancyId: string;
  /** Номер вакансии на hh.ru из её ссылки. */
  readonly hhVacancyId: string;
  readonly head: ApplyHead;
  readonly applicationId: string;
  readonly approvedLabel: string;
  readonly letterText: string;
  readonly onSent: () => Promise<void>;
  /** a01: название письма открывает шаг «Письмо». */
  readonly onLetter: () => void;
  /** К шагу «Резюме»: там создаётся резюме hh.ru под вакансию. */
  readonly onResume?: () => void;
  /** B641: анкета вакансии, если её вопросы прочитаны. */
  readonly form: HhSendForm | null;
  readonly onForm: HhApplyInput['onForm'];
  /** o04: «Отправить отклик с анкетой» — сразу спросить подтверждение. */
  readonly askNow?: boolean;
  readonly onAsked?: () => void;
}

export interface HhSendForm {
  readonly answered: number;
  readonly complete: boolean;
  /** Ответы одним текстом для вставки. */
  readonly answersText: string;
  readonly answers: readonly HhFormAnswer[];
  readonly onSubmitted: () => void;
  /** Ответ на вопрос hh.ru о показе резюме. */
  readonly visibilityAgreed: boolean;
  readonly askVisibility: () => void;
  readonly open: () => void;
}

interface PartsProps {
  readonly props: HhSendStepProps;
  readonly resumes: HhResumesState;
}

/** Что уйдёт в отклике (a01): у резюме нет отметки правок — их разбор открывается из листа выбора. */
function Parts({ props, resumes }: PartsProps) {
  const selected = resumes.snapshot?.selected ?? null;
  // B982: скрытым резюме откликаются вслепую — это видно до отправки, рядом замена.
  const hidden = resumes.snapshot?.resumes.some((item) => item.id === selected?.id && item.hidden) ?? false;
  return (
    <ul className="rows exp-rows ap-parts" aria-label={t('Что уйдёт в отклике')}>
      <li className="row">
        <div>
          <button className="row-title ap-pick" type="button" onClick={props.onLetter}>
            {t('Письмо · {approvedLabel}', { approvedLabel: props.approvedLabel })}
          </button>
          <p className="ap-lines">{props.letterText}</p>
        </div>
        <span className="tag ok">{t('готово')}</span>
      </li>
      <li className="row">
        <div>
          <button className="row-title ap-pick" type="button" onClick={resumes.openPicker}>
            {selected ? t('Резюме hh.ru «{title}»', { title: selected.title }) : t('Выбрать резюме hh.ru')}
          </button>
          {hidden ? (
            <button className="res-act" type="button" onClick={resumes.openPicker}>
              {t('Выбрать другое')}
            </button>
          ) : null}
        </div>
        {selected ? <span className={hidden ? 'tag part' : 'tag ok'}>{hidden ? t('Скрыто на hh.ru') : t('готово')}</span> : null}
      </li>
      {props.form ? (
        <li className="row">
          <div>
            <button className="row-title ap-pick" type="button" onClick={props.form.open}>
              {formAnswersTitle(props.form.answered)}
            </button>
          </div>
          {props.form.complete ? <span className="tag ok">{t('готово')}</span> : null}
        </li>
      ) : null}
    </ul>
  );
}

/** B641: вопросы анкеты не прочитались — кандидат отвечает в окне hh.ru, отклик отметится сам. */
function FormNeeded({ answersText }: { readonly answersText: string }) {
  const toast = useToast();
  const copy = () => {
    void Promise.resolve()
      .then(() => navigator.clipboard.writeText(answersText))
      .then(() => toast.show({ text: t('Ответы скопированы') }))
      .catch(() => toast.show({ text: t('Не получилось скопировать') }));
  };
  return (
    <>
      <StatusLine state="err" text={t('Не отправлен · работодатель просит анкету')} />
      <div className="actions">
        {answersText ? (
          <Button variant="primary" icon="copy" onClick={copy}>
            {t('Скопировать ответы')}
          </Button>
        ) : null}
        <Button icon="out" onClick={() => void showHhResponse()}>
          {t('Открыть окно hh.ru')}
        </Button>
      </div>
    </>
  );
}

/** Вопрос hh.ru до отклика: ответ кандидата на месте, отклик уходит снова с ним. */
function HhQuestion({ about, apply }: { readonly about: HhSendQuestion; readonly apply: HhApplyControls }) {
  const { text, yes } = QUESTION_TEXT[about];
  return (
    <>
      <StatusLine state="err" text={t('Не отправлен · {text}', { text })} />
      <div className="actions">
        <Button variant="primary" icon="send" onClick={apply.agree}>
          {yes}
        </Button>
        <Button onClick={apply.cancel}>{t('Отмена')}</Button>
      </div>
    </>
  );
}

/** g06z на 390: отмеченный вопрос уходит главной кнопкой тем же вызовом, что и «да» на компьютере. */
function useTick(apply: HhApplyControls) {
  const [ticked, setTicked] = useState<HhSendQuestion | null>(null);
  const mobile = useStateCopy();
  const about = apply.state.kind === 'question' ? apply.state.about : null;
  // Невидимая на широком экране галочка согласия не даёт.
  const checked = mobile && about !== null && ticked === about;
  useEffect(() => {
    if (about === null) setTicked(null);
  }, [about]);
  return {
    checked,
    set: (value: boolean) => setTicked(value ? about : null),
    submit: () => {
      setTicked(null);
      if (checked) apply.agree();
      else apply.ask();
    },
  };
}

interface OutcomeProps {
  readonly apply: HhApplyControls;
  readonly resumes: HhResumesState;
  readonly responsePath: string;
  readonly props: HhSendStepProps;
  readonly tick: ReturnType<typeof useTick>;
}

const SENT_TEXT = {
  sent: t('Отклик отправлен на hh.ru'),
  questionnaire: t('Отклик отправлен · работодатель просит заполнить анкету на hh.ru'),
  already: t('Вы уже откликнулись на hh.ru'),
} as const;

function isSent(kind: string): kind is keyof typeof SENT_TEXT {
  return Object.hasOwn(SENT_TEXT, kind);
}

function Outcome({ apply, resumes, responsePath, props, tick }: OutcomeProps) {
  const { state } = apply;
  const mobile = useStateCopy();
  if (state.kind === 'sending') {
    if (mobile) return <HhSending text={t('Ждём ответа hh.ru · {seconds} с', { seconds: state.seconds })} />;
    return <StatusLine state="wait" text={t('Ждём ответа {host} · {time}', { host: 'hh.ru', time: elapsedLabel(state.seconds) })} />;
  }
  if (state.kind === 'signin') {
    // На 390 вход возвращает шаг к отправке: после него снова есть «Отправить отклик».
    if (mobile) return <HhSignIn onSignIn={() => { apply.cancel(); resumes.signIn(); }} />;
    const signIn = (
      <button className="res-act" type="button" onClick={resumes.signIn}>
        {t('Войти в hh.ru')}
      </button>
    );
    return <StatusLine state="err" text={t('Не отправлен · нужен вход в hh.ru')} action={signIn} className="ap-signin" />;
  }
  if (state.kind === 'unconfirmed') return <AutoUnconfirmed host="hh.ru" onAgain={apply.again} />;
  if (state.kind === 'form') {
    return <FormNeeded answersText={props.form?.answersText ?? ''} />;
  }
  if (state.kind === 'question') {
    if (!mobile) return <HhQuestion about={state.about} apply={apply} />;
    return <HhAsks agreed={apply.agreed} about={state.about} ticked={tick.checked} onTick={tick.set} />;
  }
  if (state.kind === 'error') {
    const open = (
      <button className="res-act" type="button" onClick={() => void (state.captcha ? showHhCaptcha() : showHhResponse())}>
        {t('Открыть окно hh.ru')}
      </button>
    );
    return <StatusLine state="err" text={state.text} action={state.inWindow ? open : undefined} />;
  }
  if (!isSent(state.kind)) return null;
  if (mobile && state.kind === 'already') return <HhAlready path={responsePath} />;
  return (
    <>
      <ResultLine
        text={SENT_TEXT[state.kind]}
      />
      {mobile && state.kind === 'sent' && props.form?.complete ? <HhFormSent answers={props.form.answered} /> : null}
      <div className={state.kind === 'already' ? 'actions ap-state is-link' : 'actions'}>
        <Link className="btn is-primary" to={responsePath}>
          <Icon name="right" />{t('К отклику')}
        </Link>
      </div>
    </>
  );
}

function ConfirmDialog({ apply, title, summary }: { apply: HhApplyControls; title: string; summary: string }) {
  const mobile = useStateCopy();
  const footer = (
    <>
      <Button onClick={apply.cancel}>{t('Отмена')}</Button>
      <Button variant="primary" icon="send" onClick={apply.confirm}>
        {t('Отправить')}
      </Button>
    </>
  );
  return (
    <>
      <Dialog className="hh-ask" open={apply.state.kind === 'confirm'} onClose={apply.cancel} title={t('Отправить отклик на hh.ru?')} footer={footer}>
        <p>{mobile ? summary : t('Отклик на «{title}» уйдёт от вашего имени из вашего входа в hh.ru.', { title })}</p>
      </Dialog>
      <MandateDialog apply={apply} />
    </>
  );
}

/** B787: поручение спрашивают один раз — с первым откликом; после согласия отклик уходит дальше. */
function MandateDialog({ apply }: { readonly apply: HhApplyControls }) {
  const { busy, failed, run } = useAction(apply.confirm);
  return (
    <ConsentDialog
      capability="actions_on_behalf"
      open={apply.state.kind === 'mandate'}
      busy={busy}
      failed={failed}
      onGrant={() =>
        run(() => grantAccountCapabilityConsent('actions_on_behalf', CAPABILITY_CONSENT_CURRENT_VERSION.actions_on_behalf))
      }
      onClose={apply.cancel}
    />
  );
}

function useStepApply(props: HhSendStepProps, { snapshot }: HhResumesState): HhApplyControls {
  const apply = useHhApply({
    vacancyId: props.hhVacancyId,
    cardId: props.vacancyId,
    resumeId: snapshot?.selected?.id ?? null,
    vacancyTitle: props.head.title === UNKNOWN_VACANCY_TITLE ? undefined : props.head.title,
    letter: props.letterText,
    employer: props.head.company,
    applicationId: props.applicationId,
    uniqueResumeTitle: uniqueResumeTitle(snapshot),
    onSent: props.onSent,
    onForm: props.onForm,
    ...(props.form ? { answers: props.form.answers, onFormSent: props.form.onSubmitted, visibilityAgreed: props.form.visibilityAgreed, onVisibility: props.form.askVisibility } : {}),
  });
  useAskNow(props, Boolean(snapshot?.selected), apply);
  return apply;
}

/** Окно подтверждения открывается один раз, когда резюме известно. */
function useAskNow({ askNow, onAsked }: HhSendStepProps, ready: boolean, apply: HhApplyControls): void {
  const ask = useRef(apply.ask);
  ask.current = apply.ask;
  useEffect(() => {
    if (!askNow || !ready) return;
    ask.current();
    onAsked?.();
  }, [askNow, ready, onAsked]);
}

/** Лист выбора резюме на «Отправке». */
function SendSheet({
  resumes,
  resumeId,
  onReview,
  onResume,
}: {
  readonly resumes: HhResumesState;
  readonly resumeId: string | null;
  readonly onReview: (optimize: boolean) => void;
  readonly onResume: (() => void) | undefined;
}) {
  return (
    <HhResumeSheet
      picker={resumes.picker}
      currentId={resumeId}
      saving={resumes.saving}
      onClose={resumes.closePicker}
      onSignIn={resumes.signIn}
      onRetry={resumes.openPicker}
      onChoose={(item, optimize) => resumes.choose(item, () => onReview(optimize))}
      onCreate={onResume ? (item) => resumes.choose(item, onResume) : undefined}
      copyId={resumes.snapshot?.copy?.copyId}
    />
  );
}

/** Шаг «Отправка» в приложении (a01): отклик через hh.ru от имени кандидата после подтверждения. */
export function HhSendStep(props: HhSendStepProps) {
  return (
    <WithHhResumes vacancyId={props.vacancyId}>
      {(resumes) => <HhSend props={props} resumes={resumes} />}
    </WithHhResumes>
  );
}

function HhSend({ props, resumes }: { readonly props: HhSendStepProps; readonly resumes: HhResumesState }) {
  const { edits, loading: editsLoading } = useHhResumeEdits(props.vacancyId, resumes.outdated ? null : resumes.snapshot);
  const [reviewing, setReviewing] = useState(false);
  const selected = resumes.snapshot?.selected;
  const resumeId = selected?.id ?? null;
  const apply = useStepApply(props, resumes);
  const tick = useTick(apply);
  const mobile = useStateCopy();
  const vpn = useHhVpnBlocked();
  const summary = hhConfirmLine(selected?.title, props.form?.answered ?? 0);
  // g06z: пока hh.ru просит вход, на 390 главной кнопки выше нет.
  const signingIn = mobile && apply.state.kind === 'signin';
  const sent = isSent(apply.state.kind);
  // B868: пока hh.ru закрыт проверкой VPN, отправки нет, а причина стоит вместо прошлого исхода.
  const held = vpn && !sent && apply.state.kind !== 'sending';
  const responsePath = buildNodePath('o01c', { responseId: props.applicationId });
  if (reviewing && editsLoading) return <StatusLine state="wait" text={t('Готовим правки')} />;
  if (reviewing && selected && edits.length > 0) {
    return <HhResumeEdits resumeId={selected.id} resumeTitle={selected.title} edits={edits} onBack={() => setReviewing(false)} />;
  }
  return (
    <section className="lead" aria-labelledby="w-title">
      <h2 className="lead-title is-long" id="w-title">
        {t('Всё одобрено — можно отправлять')}
      </h2>
      <Parts props={props} resumes={resumes} />
      {reviewing ? <HhOutdatedLine outdated={resumes.outdated} onRetry={resumes.reread} /> : null}
      {sent ? null : (
        <div className="actions">
          {signingIn || apply.state.kind === 'unconfirmed' ? null : (
            <Button variant="primary" icon="send" busy={apply.state.kind === 'sending'} disabled={!resumeId || resumes.loading || held} onClick={tick.submit}>
              {t('Отправить отклик')}
            </Button>
          )}
          <a className="btn m-ico" href={props.head.url ?? undefined} target="_blank" rel="noopener noreferrer">
            <Icon name="out" />
            {t('Вакансия на hh.ru')}
          </a>
        </div>
      )}
      {held ? (
        <HhVpnLine />
      ) : (
        <Outcome apply={apply} resumes={resumes} responsePath={responsePath} props={props} tick={tick} />
      )}
      <ConfirmDialog apply={apply} title={props.head.title} summary={summary} />
      <SendSheet resumes={resumes} resumeId={resumeId} onReview={setReviewing} onResume={props.onResume} />
    </section>
  );
}
