import { t } from '../../../../shared/i18n/t';
import { useCallback, useEffect, useRef, useState, type Dispatch, type SetStateAction } from 'react';
import { hhVacancyIdFromUrl } from '../../../../shared/hhCandidateSession';
import { listApplications, type ApplicationView } from '../../applications/applicationsApi';
import { fetchTariffQuotas, type TariffQuotaStatus } from '../../tariffs/tariffQuotaApi';
import { useVacancyDetail } from '../../vacancies/vacancyDetailApi';
import type { LetterScreenState } from '../../vacancies/vacancyLetterController';
import type { ResumeDocument } from '../../resume/resumeTypes';
import { isTauriEnvironment } from '../../../services/desktop/desktopBridge';
import { Link, StatusLine, useIsMobile } from '../kit';
import { LoadFailed, LoadingApply } from './ApplyLoading';
import { AutoContacts } from './AutoContacts';
import { useAsync, type AsyncState } from '../responses/data/useAsync';
import { buildNodePath } from '../routes';
import { vacancyName } from '../shell/vacancyNames';
import { CtxHead } from '../shell/CtxHead';
import { useScreenChrome, useShell } from '../shell/ShellContext';
import { ApplyHero } from './ApplyHero';
import { FormStep, useQuestionnaire, type QuestionnaireState } from './FormStep';
import { LetterStep } from './LetterStep';
import { useVisibilityQuestion, type VisibilityState } from './visibilityQuestion';
import type { HhSendStepProps } from './hh/HhSendStep';
import { copyText, hhAnswers, readiness } from './model/formModel';
import {
  applyRoute,
  buildHead,
  needsPoolRoute,
  parseStep,
  resolveTarget,
  UNKNOWN_VACANCY_TITLE,
  type ApplyDestination,
  type ApplyHead,
  type ApplyStep,
  type ApplyTarget,
} from './model/applyModel';
import { QuotaBlock } from './QuotaBlock';
import { readApplicationPeriod, type ApplicationPeriod } from './model/quotaPeriod';
import { ResumeDates } from './ResumeDates';
import { useResumeLists, type ResumeLists } from './ResumeComposition';
import { ResumePending, ResumeStep } from './ResumeStep';
import { useApplyLetter } from './useApplyLetter';
import { useResumeWait } from './useResumeWait';
import { HhResumeStep } from './hh/HhResumeStep';
import { useSavedHhResumeTitle } from './hh/useHhResumes';
import { SharedHhResumes } from './hh/sharedHhResumes';
import { HhVpnLine } from './hh/HhVpnLine';
import { useHhVpnBlocked } from '../../connections/hhVpn';
import { approvedLabel, NeedsLetter, NeedsResume, SendStep } from './SendStep';
import type { ShownResume } from './useShownResume';
import type { LetterVariantsState } from './useLetterVariants';
import { openExistingFirst, sentNote, useSentElsewhere } from './existingResponse';
import { SentAlready } from './SentAlready';
import { useApplyCluster } from './useApplyCluster';
import { useClosedTarget, VacancyClosed } from './VacancyClosed';
import { Pending, useOpenedName } from './ApplyPending';
import { VacancyColumn, VacancyText } from './VacancyColumn';
import { AtsSendStep, ReadFailed } from './ats/AtsSendStep';
import { canSendAts, type AtsApplyControls } from './ats/useAtsApply';
import { useAtsFlow, type AtsFlow } from './ats/useAtsFlow';
import { UnsavedMark } from './markSent';
import { ManualSendStep } from './ManualSendStep';
import { contactOf } from './model/applyContact';
import { LetterFacts } from './LetterFacts';
import type { MatchedVacancyItem } from '../../coach/cabinetTypes';
import { screenTitle } from './screenTitle';
import { MobileApply, type MobileApplyProps } from './MobileApply';
import { useStepOpening } from './openQuestions';
import type { ManualApplyItem } from '../../../../shared/manualApply';
import { WideApply, WideHead, type SiteSent } from './wide/WideApply';
import { useSiteParts } from './siteParts';
import { WideApplyView } from './inlineApply';
import {
  useEarlyManualApply,
  useManualApply,
  type ManualApplyFlow,
  type QueueManual,
  type TakeEarlyRead,
} from './useManualApply';

interface FlowProps {
  readonly target: ApplyTarget;
  /** Отклик из очереди «отправить вручную» (B787). */
  readonly manual: ManualApplyFlow | null;
  readonly queue: QueueManual;
  readonly declined: boolean;
  readonly held: boolean;
  readonly press: () => void;
  readonly cluster: ApplyCluster;
  readonly pressed: boolean;
}

type ApplyCluster =
  | (NonNullable<Parameters<typeof buildHead>[0]['cluster']> & {
      readonly descriptionSummary?: string;
      readonly salary?: MatchedVacancyItem['cluster']['salary'];
    })
  | null;

const textsOf = ({ target, cluster }: Pick<FlowProps, 'target' | 'cluster'>) => [
  cluster?.descriptionSummary,
  target.application?.vacancy?.description,
];

interface SendAsk {
  /** o04: отправка открыта кнопкой «Отправить отклик с анкетой». */
  readonly askNow: boolean;
  readonly onAsked: () => void;
  readonly sendWithForm: () => void;
  readonly visibility: VisibilityState;
}

interface BodyProps {
  readonly onLetterSend: () => void;
  readonly sentNote?: string;
  readonly vacancyId: string;
  /** Описания вакансии из прочитанных записей: на случай, если полного текста нет. */
  readonly texts: readonly (string | null | undefined)[];
  readonly head: ApplyHead;
  readonly sourceType: string;
  readonly step: ApplyStep;
  readonly setStep: (step: ApplyStep) => void;
  readonly letter: LetterScreenState;
  readonly variants: LetterVariantsState;
  /** Ответы анкеты одним текстом для вставки на площадке; пусто — анкеты нет. */
  readonly answers: string;
  readonly hhForm: HhSendStepProps['form'];
  readonly onHhForm: HhSendStepProps['onForm'];
  readonly ask: SendAsk;
  readonly resumeOk: boolean;
  /** Шаг «Резюме» уже открывали: его содержимое держим смонтированным. */
  readonly resumeSeen: boolean;
  /** Раскрытые списки состава: смена ширины окна пересобирает страницу, а они остаются. */
  readonly resumeLists: ResumeLists;
  readonly onResumeOk: ShownResume['approve'];
  readonly resume: ShownResume;
  readonly manual: ManualApplyFlow | null;
  readonly destination: ApplyDestination | null;
  readonly ats: AtsFlow;
  readonly questionnaire: QuestionnaireState;
}

/** Сайт работодателя в приложении: форма уходит одним нажатием (B787). */
function AtsSendBody({
  body,
  apply,
}: {
  readonly body: BodyProps;
  readonly apply: AtsApplyControls;
}) {
  const { letter, setStep, head, hhForm, ask, ats } = body;
  const approved = letter.approval.saved;
  const { askNow, onAsked } = ask;
  const card = useRef<HTMLDivElement>(null);
  // Анкета открывает «Отправку»: работодатель и все ответы видны до нажатия.
  useEffect(() => {
    if (!askNow) return;
    // Карточка отправки уже могла стоять выше анкеты: без этого нажатие ничего не меняло на экране.
    card.current?.scrollIntoView?.({ block: 'start' });
    card.current?.querySelector<HTMLElement>('[tabindex="-1"]')?.focus({ preventScroll: true });
    onAsked();
  }, [askNow, onAsked]);
  return (
    <>
      <div className="col" ref={card}>
        {approved ? (
          <AtsSendStep
            apply={apply}
            url={head.url}
            employer={head.company}
            applicationId={approved.applicationId}
            approvedLabel={approvedLabel(approved.approvedAt)}
            letterText={letter.draft.text}
            hasResume={Boolean(approved.resume)}
            answered={hhForm?.answered ?? 0}
            onSent={ats.onSent}
            onStep={setStep}
          />
        ) : (
          <NeedsLetter onLetter={() => setStep('letter')} />
        )}
        <UnsavedMark mark={ats.kept} />
      </div>
      <div className="col" />
    </>
  );
}

function ManualSendBody({
  body,
  manual,
}: {
  readonly body: BodyProps;
  readonly manual: ManualApplyFlow;
}) {
  return (
    <>
      <div className="col">
        <ManualSendStep
          manual={manual}
          destination={body.destination}
          letterText={body.letter.draft.text}
          letterStale={body.letter.approval.stale === true}
          letterLoading={body.letter.draft.loading}
          resume={body.letter.approval.saved?.resume ?? null}
          questionnaire={body.questionnaire}
          onStep={body.setStep}
        />
      </div>
      <div className="col" />
    </>
  );
}

/** Уходит только одобренная версия резюме (B785). */
function SendBody(props: BodyProps) {
  const { gate, retry } = props.resume;
  if (gate === 'checking') return <LoadingApply />;
  // На hh.ru уходит резюме hh.ru: наше там не нужно.
  if (gate === 'failed' && !hhVacancyIdFromUrl(props.head.url ?? '')) {
    return (
      <>
        <div className="col">
          <LoadFailed text={t('Резюме не собралось.')} onRetry={retry} />
        </div>
        <div className="col" />
      </>
    );
  }
  if (gate === 'changed') {
    return (
      <>
        <div className="col">
          <NeedsResume onResume={() => props.setStep('resume')} />
        </div>
        <div className="col" />
      </>
    );
  }
  if (props.sentNote) return <SentAlready note={props.sentNote} />;
  return <OpenSendBody {...props} />;
}

function OpenSendBody(props: BodyProps) {
  const { vacancyId, head, sourceType, setStep, letter, answers, hhForm, onHhForm, ask, manual } =
    props;
  // hh.ru в приложении уходит из входа кандидата: там же и вход, и проверка.
  const inApp = isTauriEnvironment() && Boolean(head.url && hhVacancyIdFromUrl(head.url));
  if (manual && !inApp) {
    return <ManualSendBody body={props} manual={manual} />;
  }
  const { apply, queuing } = props.ats;
  if (apply) return <AtsSendBody body={props} apply={apply} />;
  if (queuing) return <LoadingApply />;
  return (
    <>
      <div className="col">
        <SendStep
          vacancyId={vacancyId}
          head={head}
          sourceType={sourceType}
          approved={letter.approval.saved}
          letterText={letter.draft.text}
          answersText={answers}
          form={hhForm}
          onForm={onHhForm}
          askNow={ask.askNow}
          onAsked={ask.onAsked}
          onLetter={() => setStep('letter')}
          onResume={() => setStep('resume')}
        />
      </div>
      <div className="col" />
    </>
  );
}

type EditorProps = BodyProps & {
  readonly only: 'letter' | 'resume';
  /** Где стоит «Одобрить резюме», если не под листом. */
  readonly dock?: HTMLElement | null;
};

/** Своё резюме отклика; пока не известно, какое показать, — каркас листа. */
function OwnResume({
  onDocument,
  ...props
}: EditorProps & { readonly onDocument: (document: ResumeDocument | null) => void }) {
  const { resume } = props;
  if (resume.gate === 'checking') return <ResumePending error={null} onRetry={resume.retry} />;
  return (
    <ResumeStep
      vacancyId={props.vacancyId}
      approved={resume.shown}
      confirmed={props.resumeOk}
      outdated={resume.outdated}
      onConfirm={props.onResumeOk}
      dock={props.dock ?? null}
      onDocument={onDocument}
      onShown={resume.see}
      lists={props.resumeLists}
      onComposed={resume.recompose}
    />
  );
}

function EditorBody(props: EditorProps) {
  const { vacancyId, head, step, letter, variants, resumeOk, resumeSeen } = props;
  const [document, setDocument] = useState<ResumeDocument | null>(null);
  const onHh = Boolean(head.url && hhVacancyIdFromUrl(head.url));
  const isResumeShown = !onHh && resumeSeen && props.only !== 'letter';
  return (
    <>
      {props.only === 'resume' ? <ResumeDates document={document} /> : null}
      <div className="col">
        {/* Резюме собирается один раз и остаётся при переходе между шагами. */}
        {onHh && step === 'resume' ? (
          <HhResumeStep
            vacancyId={vacancyId}
            vacancyTitle={head.title}
            confirmed={resumeOk}
            onConfirm={() => void props.onResumeOk(null)}
            dock={null}
          />
        ) : null}
        {isResumeShown ? (
          <div hidden={step !== 'resume'}>
            <OwnResume {...props} onDocument={setDocument} />
          </div>
        ) : null}
        {props.only === 'resume' ? null : (
          <div hidden={step !== 'letter'}>
            <LetterStep
              letter={letter}
              variants={variants}
              head={head}
              onSend={props.onLetterSend}
            />
          </div>
        )}
      </div>
    </>
  );
}

interface ExhaustedQuota {
  readonly quota: TariffQuotaStatus;
  readonly period: ApplicationPeriod | null;
}

/** Закончились ли отклики тарифа: письмо не собралось и остаток равен нулю. */
function useExhaustedQuota(letter: LetterScreenState): ExhaustedQuota | null {
  const load = useCallback(() => fetchTariffQuotas(), []);
  const quotas = useAsync(load, '').state.data;
  if (!quotas || quotas.unlimited || letter.approval.saved || !letter.draft.error) return null;
  const quota = quotas.quotas.find((item) => item.key === 'applications');
  return quota && quota.remaining === 0 ? { quota, period: readApplicationPeriod(quotas) } : null;
}

interface FlowHeadProps {
  readonly head: ApplyHead;
  readonly applicationId: string | null;
}

/** Шапка контекста: над какой вакансией идёт работа. */
function FlowHead({ head, applicationId }: FlowHeadProps) {
  const opened = useOpenedName();
  return (
    <CtxHead
      kind={t('Отклик')}
      title={opened ?? vacancyName(head)}
      meta={head.source ? [head.source] : undefined}
      open={
        applicationId
          ? {
              path: buildNodePath('o01c', { responseId: applicationId }),
              label: t('Открыть: отклик'),
            }
          : undefined
      }
    />
  );
}

interface FlowState {
  readonly shown: ApplyStep;
  readonly setStep: (step: ApplyStep) => void;
  readonly head: ApplyHead;
  readonly body: BodyProps;
  readonly quota: ExhaustedQuota | null;
  readonly questionnaire: QuestionnaireState;
  /** Ещё не известно, что показать на шаге: читается одобрение письма или анкета из адреса. */
  readonly opening: boolean;
  /** Шаг ещё открывается, но текст вакансии уже слева. */
  readonly textFirst: boolean;
  /** Вакансия и письмо вместе: на 390 текст вакансии открывается из шапки. */
  readonly wide: boolean;
}

/** Анкета для шага «Отправка»: ответы одним текстом и вопросы, прочитанные в окне hh.ru (B641). */
function applyForm(
  questionnaire: QuestionnaireState,
  visibility: VisibilityState,
  setStep: Dispatch<SetStateAction<ApplyStep>>,
): Pick<BodyProps, 'answers' | 'hhForm' | 'onHhForm'> {
  const { form, draft } = questionnaire;
  const answers = form ? copyText(form.questions, draft) : '';
  const ready = form ? readiness(form.questions, draft) : null;
  return {
    answers,
    hhForm: ready
      ? {
          answered: ready.answered,
          complete: ready.missingRequired === 0,
          answersText: answers,
          answers: form ? hhAnswers(form.questions, draft) : [],
          onSubmitted: questionnaire.markSubmitted,
          visibilityAgreed: visibility.agreed,
          askVisibility: () => {
            visibility.ask();
            setStep((now) => (now === 'send' ? 'form' : now));
          },
          open: () => setStep('form'),
        }
      : null,
    // Отклик без анкеты не ушёл: прочитанные вопросы открываются сразу.
    onHhForm: async (hhForm, open) => {
      if ((await questionnaire.takeHhForm(hhForm)) && open) {
        setStep((now) => (now === 'send' ? 'form' : now));
      }
    },
  };
}

/** o04: «Отправить отклик с анкетой» сохраняет ответы и открывает подтверждение отправки. */
function useSendAsk(
  questionnaire: QuestionnaireState,
  setStep: Dispatch<SetStateAction<ApplyStep>>,
  press: () => void,
): SendAsk {
  const [askNow, setAskNow] = useState(false);
  const visibility = useVisibilityQuestion();
  const onAsked = useCallback(() => setAskNow(false), []);
  return {
    askNow,
    onAsked,
    visibility,
    sendWithForm: () => {
      press();
      questionnaire.save();
      setAskNow(true);
      setStep('send');
    },
  };
}

/** Вопросы очереди читаются в фоне: после сбора экран берёт их сразу (B787). */
function useQueuedQuestions(
  manual: ManualApplyFlow | null,
  { reload }: Pick<QuestionnaireState, 'reload'>,
): void {
  const state = manual?.item.state;
  useEffect(() => {
    if (state && state !== 'preparing') reload();
  }, [state, reload]);
}

/** Письмо одобрено вместе с резюме: вкладка и сам шаг показывают одно состояние. */
function useResumeStep(
  step: ApplyStep,
  setStep: (step: ApplyStep) => void,
  resume: ShownResume,
): Pick<BodyProps, 'resumeOk' | 'resumeSeen' | 'resumeLists' | 'onResumeOk'> {
  const [confirmed, setConfirmed] = useState(false);
  const resumeLists = useResumeLists();
  const [resumeSeen, setResumeSeen] = useState(step === 'resume');
  if (step === 'resume' && !resumeSeen) setResumeSeen(true);
  const onResumeOk: ShownResume['approve'] = async (choice) => {
    await resume.approve(choice);
    setConfirmed(true);
    setStep('letter');
  };
  const resumeOk = resume.gate === 'open' && (confirmed || Boolean(resume.attached));
  return { resumeOk, resumeSeen, resumeLists, onResumeOk };
}

/** Шаг «Анкета» из адреса открывается, когда анкета прочитана; до того — письмо. */
const shownStep = (step: ApplyStep, hasForm: boolean): ApplyStep =>
  step === 'form' && !hasForm ? 'letter' : step;

const withPress = (press: () => void) => (action: () => void) => () => {
  press();
  action();
};

const pressedAts = (ats: AtsFlow, press: () => void): AtsFlow =>
  ats.apply ? { ...ats, apply: { ...ats.apply, send: withPress(press)(ats.apply.send) } } : ats;

/**
 * Название вакансии: из связей по вакансии, а если их нет — из ответа об анкете. Пока оно
 * читается — известное со списка: «Вакансия» не мелькает (B798).
 */
function useNamedHead(sources: Parameters<typeof buildHead>[0]): ApplyHead {
  const read = buildHead(sources);
  const opened = useShell().journey?.vacancy;
  if (!opened || read.title !== UNKNOWN_VACANCY_TITLE) return read;
  return { ...read, title: opened.title, company: read.company || opened.company };
}

/** Состояние единого отклика: шаг, письмо, анкета и остаток откликов. */
function useApplyFlow({ target, cluster, manual, press, pressed, ...rest }: FlowProps): FlowState {
  const { search } = useShell();
  const [step, setStep] = useState(() => parseStep(search, manual ? 'send' : 'letter'));
  const { letter, variants, approvalPending, shownResume } = useApplyLetter(target.vacancyId, pressed);
  const quota = useExhaustedQuota(letter);
  const questionnaire = useQuestionnaire(target.vacancyId);
  const ask = useSendAsk(questionnaire, setStep, press);
  useQueuedQuestions(manual, questionnaire);
  const known = letter.circles.data ?? questionnaire.known;
  const head = useNamedHead({ application: target.application, known, cluster });
  const sourceType = applyRoute({ application: target.application, cluster }).source ?? 'manual';
  const ats = useAtsFlow({
    ...{ target, destination: cluster?.applyTarget ?? null, head, sourceType },
    manual: manual?.item ?? null,
    ...rest,
    ...{ step, setStep, letter, questionnaire },
  });
  const shown = shownStep(step, Boolean(questionnaire.form ?? ats.apply));
  const resume = useResumeStep(step, setStep, shownResume);
  const opening = useStepOpening({ step, shown, approvalPending, questionnaire, ats, letter });
  return {
    shown,
    setStep,
    head,
    quota,
    questionnaire,
    opening,
    textFirst: step === 'letter' || step === 'resume',
    wide: shown !== 'send' && shown !== 'form' && !quota,
    body: {
      ...{ vacancyId: target.vacancyId, sentNote: sentNote(target.application) },
      texts: textsOf({ target, cluster }),
      head,
      sourceType,
      step: shown,
      setStep,
      letter,
      variants,
      ask,
      ...applyForm(questionnaire, ask.visibility, setStep),
      // Форма сайта снова читается приложением: очередь показывается, только если она не подошла.
      manual: ats.apply ? null : manual,
      destination: cluster?.applyTarget ?? null,
      ats: pressedAts(ats, press),
      onLetterSend: withPress(press)(() => setStep('send')),
      questionnaire,
      resume: shownResume,
      ...resume,
    },
  };
}

/** Шаг «Анкета»; форма сайта работодателя в приложении сначала читается (B787). */
function FormBody({ body }: { readonly body: BodyProps }) {
  const { questionnaire, ask, ats } = body;
  const kind = ats.reads ? ats.apply?.state.kind : undefined;
  if (kind === 'reading') return <LoadingApply />;
  if (kind === 'read_failed' && ats.apply) {
    return <ReadFailed apply={ats.apply} url={body.head.url} />;
  }
  if (!questionnaire.form) return null;
  return (
    <FormStep
      state={questionnaire}
      form={questionnaire.form}
      visibility={ask.visibility}
      rejected={ats.apply ? { host: ats.apply.host, answers: ats.apply.rejected } : undefined}
      viaApp={ats.apply ? (!kind || canSendAts(kind) ? 'open' : 'locked') : undefined}
      onSend={ask.sendWithForm}
    />
  );
}

/** Куда ведёт «Откликнуться» у отклика из очереди: письмо или контакт, иначе вакансия. */
function siteLink({ manual, destination }: BodyProps, onHh: boolean, url: string | null | undefined) {
  if (onHh || !manual) return { siteUrl: null };
  const contact = contactOf(destination, manual.item.title);
  return { siteUrl: contact?.href ?? url ?? null, byContact: Boolean(contact) };
}

function siteSent(item: ManualApplyItem, destination: ApplyDestination | null): SiteSent {
  const { vacancyId, applicationId, url, reason, host, title } = item;
  return { vacancyId, applicationId, url, reason, host, title, destination };
}

/** 390, отклик через hh.ru: строке резюме нужно название резюме, на котором оно основано. */
function HhPhoneApply(props: MobileApplyProps & { readonly vacancyId: string }) {
  const title = useSavedHhResumeTitle(props.vacancyId);
  return <MobileApply {...props} baseResume={title} />;
}

function PhonePage({
  body,
  head,
  onHh,
  props: base,
  sent,
}: {
  readonly body: BodyProps;
  readonly head: ApplyHead;
  readonly onHh: boolean;
  readonly props: MobileApplyProps;
  readonly sent: SiteSent | null;
}) {
  const props = { ...base, ...useSiteParts(sent, body) };
  return (
    <>
      <VacancyColumn head={head} fallbacks={body.texts} />
      {onHh ? <HhPhoneApply {...props} vacancyId={body.vacancyId} /> : <MobileApply {...props} />}
    </>
  );
}

/** Одна страница отклика: от 768 px — две колонки (v2), на 390 — листы (B843). */
function OnePage({ flow, mobile }: { readonly flow: FlowState; readonly mobile: boolean }) {
  const { body, head } = flow;
  const { letter } = body;
  const url = body.manual?.item.url ?? head.url;
  const onHh = Boolean(url && hhVacancyIdFromUrl(url));
  // g06s — по адресу вакансии, а не по очереди: вид не меняется после «Откликнуться».
  const inline = !mobile || (Boolean(url) && !onHh);
  const vpn = useHhVpnBlocked();
  // B955: новое резюме одобряют раньше отправки, кнопка стоит на месте главной.
  const [slot, setSlot] = useState<HTMLElement | null>(null);
  const approveFirst = inline && !onHh && body.resume.gate === 'changed';
  const approveWaits = useResumeWait(body.resume.gate) && inline && !onHh;
  // На странице все блоки видны сразу, шаг их не прячет.
  const at = (step: ApplyStep) =>
    inline ? { ...body, step, resumeSeen: true } : { ...body, step };
  const props = {
    step: flow.shown,
    setStep: flow.setStep,
    letter,
    variants: body.variants,
    questionnaire: flow.questionnaire,
    resumeOk: body.resumeOk,
    resume: body.resume,
    resumeSeen: body.resumeSeen,
    ...{ onSite: Boolean(body.manual ?? body.ats.apply), viaApp: body.ats.apply !== null },
    inline,
    ...siteLink(body, onHh, url),
    ...{ sentNote: body.sentNote, ...(onHh && vpn ? { hold: <HhVpnLine /> } : {}) },
    onApply: body.onLetterSend,
    hasForm: Boolean(flow.questionnaire.form ?? (body.ats.reads && body.ats.apply)),
    formFailed: body.ats.apply?.state.kind === 'read_failed',
    facts: (
      <LetterFacts
        ids={letter.draft.pitch?.usedEvidenceIds ?? []} language={letter.draft.pitch?.language}
        onRebuild={letter.approval.saved ? null : letter.draft.retry}
      />
    ),
    letterBody: <EditorBody {...at('letter')} only="letter" />,
    resumeBody: <EditorBody {...at('resume')} only="resume" dock={slot} />,
    ...(approveFirst ? { approveSlot: setSlot } : {}),
    approveWaits,
    formBody: body.questionnaire.form?.autoApply ? <AutoContacts /> : <FormBody body={body} />,
    sendBody: <SendBody {...body} />,
  };
  const queued = !onHh && url ? body.manual?.item : undefined;
  const sent = queued ? siteSent(queued, body.destination) : null;
  if (mobile) {
    return <PhonePage body={body} head={head} onHh={onHh} props={props} sent={sent} />;
  }
  const page = <WideApply props={{ ...props, kind: !url || onHh ? 'hh' : 'site' }} sent={sent} />;
  return onHh ? <SharedHhResumes vacancyId={body.vacancyId}>{page}</SharedHhResumes> : page;
}

type ScreenProps = {
  readonly flow: FlowState;
  readonly salary: NonNullable<ApplyCluster>['salary'];
};

/** Страница от 768 px (макет v2): крошка, шапка и две колонки. */
function WideScreen({ flow, salary }: ScreenProps) {
  const { head, quota, opening, body, shown } = flow;
  return (
    <div
      className="page ap-wide"
      data-b640-node="o02"
      data-b640-section="apply"
      data-apply-step={shown}
    >
      {quota ? (
        <WideApplyView.Provider value="hh">
          <QuotaBlock head={head} {...quota} />
        </WideApplyView.Provider>
      ) : (
        <>
          <WideHead head={head} vacancyId={body.vacancyId} salary={salary} withText />
          <VacancyColumn head={head} fallbacks={body.texts} />
          {opening ? <LoadingApply /> : <OnePage flow={flow} mobile={false} />}
        </>
      )}
    </div>
  );
}

/** Окно отклика на 390 (g06). */
function PhoneScreen({
  flow,
  salary,
  applicationId,
}: ScreenProps & { readonly applicationId: string | null }) {
  const { head, quota, opening, body, shown } = flow;
  const wide = flow.wide && (!opening || flow.textFirst);
  return (
    <div
      className={wide ? 'page two split-editor' : 'page two'}
      data-b640-node="o02"
      data-b640-section="apply"
      data-apply-step={shown}
    >
      {quota ? null : <ApplyHero head={head} salary={salary} withText={!opening || wide} />}
      {quota ? (
        <QuotaBlock head={head} {...quota} />
      ) : (
        <FlowHead head={head} applicationId={applicationId} />
      )}
      {opening && !quota && wide ? (
        <>
          <VacancyColumn head={head} fallbacks={body.texts} />
          <div className="col">
            <LoadingApply />
          </div>
        </>
      ) : null}
      {opening && !quota && !wide ? <LoadingApply /> : null}
      {!quota && !opening ? <OnePage flow={flow} mobile /> : null}
    </div>
  );
}

function ApplyFlow(props: FlowProps) {
  const flow = useApplyFlow(props);
  const mobile = useIsMobile();
  const { shown, head, quota, opening, body } = flow;
  const wide = flow.wide && (!opening || flow.textFirst);
  // Плотные отступы и два окна — признаки макета 390; страница от 768 px их не берёт.
  const phoneData = {
    ...(quota || shown === 'resume' || (shown === 'send' && !isTauriEnvironment())
      ? {}
      : { mtight: '1' }),
    ...(wide ? { 'main-right': '1' } : {}),
    // Открытое «Что поменять» — лист снизу (признак макета `data-vsheet`).
    ...(body.variants.wishOpen ? { vsheet: '1' } : {}),
  };
  useScreenChrome({
    crumb: quota ? t('Закончились отклики') : head.title,
    ...screenTitle({ mobile, source: head.source, quota: Boolean(quota) }),
    rootData: mobile ? phoneData : {},
  });
  const salary = props.cluster?.salary;
  if (!mobile) return <WideScreen flow={flow} salary={salary} />;
  return (
    <PhoneScreen flow={flow} salary={salary} applicationId={props.target.application?.id ?? null} />
  );
}

/** До отправки: отклик, который кандидат отправляет сам, собран заранее (B787). */
function WithManual({
  target,
  cluster,
  early,
}: Omit<FlowProps, 'manual' | 'queue' | 'declined' | 'held' | 'press' | 'pressed'> & {
  readonly early?: TakeEarlyRead;
}) {
  const source = applyRoute({ application: target.application, cluster }).source;
  const { manual, queue, declined, held, ...pressing } = useManualApply(target, source, early);
  if (manual === 'loading') {
    return (
      <Pending loading fallbacks={textsOf({ target, cluster })}>
        <LoadingApply />
      </Pending>
    );
  }
  return (
    <ApplyFlow
      target={target}
      cluster={cluster}
      manual={manual}
      queue={queue}
      declined={declined}
      held={held}
      {...pressing}
    />
  );
}

/**
 * Отклик не отправлен: площадка сверяется с вакансией подбора (B678). Пока она не определена,
 * экран ничего не называет и действий не предлагает: после открытия площадка не меняется.
 */
function FromPool({ target }: { readonly target: ApplyTarget }) {
  const early = useEarlyManualApply(target);
  const { state, retry } = useApplyCluster(target.vacancyId);
  if (state.status === 'gone') {
    return <VacancyClosed title={target.application?.vacancy?.title} closedAt={state.closedAt} />;
  }
  if (state.status === 'ready') {
    return <WithManual target={target} cluster={state.cluster} early={early} />;
  }
  return (
    <Pending loading={state.status !== 'failed'} fallbacks={textsOf({ target, cluster: null })}>
      {state.status === 'failed' ? (
        <LoadFailed text={t('Отклик не загрузился.')} onRetry={retry} />
      ) : (
        <LoadingApply />
      )}
    </Pending>
  );
}

async function loadApplications(signal: AbortSignal): Promise<readonly ApplicationView[]> {
  return listApplications(signal);
}

interface ApplyTargetProps {
  readonly state: AsyncState<readonly ApplicationView[]>;
  readonly target: ApplyTarget | null;
  readonly onRetry: () => void;
}

/** Единый экран отклика (O2): резюме, письмо и отправка под одну вакансию. */
export function ApplyScreen({ responseId }: { readonly responseId: string }) {
  useSentElsewhere(responseId);
  const load = useCallback(
    async (signal: AbortSignal) =>
      openExistingFirst(responseId, await loadApplications(signal), signal),
    [responseId],
  );
  const { state, reload } = useAsync(load, t('Отклик не загрузился.'));
  const target = state.data ? resolveTarget(responseId, state.data) : null;
  const opened = useShell().journey?.vacancy?.vacancyId;
  const vacancyId = target?.vacancyId ?? (state.data ? undefined : opened) ?? '';
  const text = useVacancyDetail(vacancyId, vacancyId !== '');
  return (
    <VacancyText.Provider value={text}>
      <ApplyTargetScreen state={state} target={target} onRetry={reload} />
    </VacancyText.Provider>
  );
}

function ApplyTargetScreen({ state, target, onRetry }: ApplyTargetProps) {
  const closed = useClosedTarget(target);
  if (closed) {
    return <VacancyClosed title={target?.application?.vacancy?.title} closedAt={closed.closedAt} />;
  }
  if (!state.data) {
    return (
      <Pending loading={state.status !== 'error'}>
        {state.status === 'error' ? (
          <LoadFailed text={state.error} onRetry={onRetry} />
        ) : (
          <LoadingApply />
        )}
      </Pending>
    );
  }
  if (!target) {
    return (
      <Pending>
        <StatusLine
          state="err"
          text={t('У этого отклика нет вакансии из подбора: письмо собрать не из чего')}
          action={
            <Link className="btn is-sm" to={buildNodePath('o01')}>
              {t('К откликам')}
            </Link>
          }
        />
      </Pending>
    );
  }
  return needsPoolRoute(target.application) ? (
    <FromPool key={target.vacancyId} target={target} />
  ) : (
    <WithManual key={target.vacancyId} target={target} cluster={null} />
  );
}
