import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ManualApplyReason } from '../../../../../shared/manualApply';
import type { ApprovedVacancyLetterResult } from '../../../vacancies/vacancyLetterApi';
import { settleByHand, takeFromAutoApply } from '../data/autoApplyApi';
import type { QuestionnaireState } from '../FormStep';
import { answerOf, type AnswerDraft } from '../model/formModel';
import {
  closeAtsForm,
  readAtsAttempt,
  readAtsOutcome,
  releaseAtsAttempt,
  showAtsForm,
} from './atsDesktop';
import { isResumeFile, takesLetter } from './atsFieldPlan';
import { askedFields, atsFormInput, isOffList, missingAnswers, questionIdOf } from './atsQuestions';
import {
  allFields,
  isOffTarget,
  isSiteUnopened,
  type AtsManual,
  type AtsRunResult,
} from './atsRun';
import {
  closeCandidateWindow,
  inCandidateWindow,
  inWindow,
  keepForCandidate,
  mandateAccepted,
  openForm,
  priorAttempt,
  releaseCandidateWindow,
  sendSession,
  windowOutcome,
  type AtsApplyState,
  type AtsSession,
} from './atsSession';
import { sentItems, type AtsSentItem } from './atsSentItems';
import type { AtsAddress } from './atsTarget';
import { isLive, useAtsWindow, type AtsWindow, holdCode } from './useAtsWindow';

export type { AtsApplyState } from './atsSession';

const CAN_SEND: ReadonlySet<AtsApplyState['kind']> = new Set([
  'ready',
  'mandate',
  'refused',
  'failed',
]);

/** Нажатие ещё возможно. */
export const canSendAts = (kind: AtsApplyState['kind']): boolean => CAN_SEND.has(kind);

export interface AtsApplyInput {
  readonly vacancyId: string;
  /** `null` — форма этой вакансии не для приложения. */
  readonly address: AtsAddress | null;
  /** Открыт шаг, которому нужна форма. */
  readonly wanted: boolean;
  readonly employer: string;
  readonly approved: ApprovedVacancyLetterResult | null;
  readonly letterText: string;
  readonly questionnaire: QuestionnaireState;
  /** Отклик ушёл: отметить его и анкету. */
  readonly onSent: () => Promise<void>;
  readonly onAsk: () => void;
  readonly onManual: (reason: ManualApplyReason, host: string) => void;
  /** Форма заполнена и ждёт проверки кандидата: отклик остаётся в его очереди, даже если окно закроют. */
  readonly onCheck: (host: string) => void;
  /** Площадка ответила, что вакансия закрыта. */
  readonly onClosed: () => void;
}

/** Вопрос и ответ, который форма не взяла: изменённый ответ уже не отмечен. */
export type Rejected = ReadonlyMap<string, string>;
const NONE_REJECTED: Rejected = new Map();

/** Есть ли в форме место для письма; `unknown` — форма не прочитана или впереди её страницы. */
export type LetterPlace = 'found' | 'none' | 'unknown';

function letterPlaceOf(session: AtsSession | null): LetterPlace {
  if (!session) return 'unknown';
  const { form } = session;
  if (takesLetter(allFields(form))) return 'found';
  return form.step === 'submit' || form.isLetterless ? 'none' : 'unknown';
}

/** Есть ли в форме место для резюме: Teamtailor дорисовывает поле файла позже. */
function resumePlaceOf(session: AtsSession | null): LetterPlace {
  if (!session) return 'unknown';
  const { form } = session;
  if (allFields(form).some(isResumeFile)) return 'found';
  return form.step === 'submit' && form.adapter !== 'teamtailor' ? 'none' : 'unknown';
}

export interface AtsApplyControls {
  readonly rejected: Rejected;
  readonly state: AtsApplyState;
  readonly host: string;
  readonly letterPlace: LetterPlace;
  readonly resumePlace: LetterPlace;
  /** Вопросы, на которые кандидат ещё не ответил. */
  readonly missing: number;
  /** Вопросы формы и то, что в них встанет. */
  readonly items: readonly AtsSentItem[];
  readonly send: () => void;
  readonly retry: () => void;
  readonly cancel: () => void;
  /** Окно формы на экран: проверку и отправку в нём делает кандидат. */
  readonly showForm: () => void;
  /** Код, введённый кандидатом, — в открытую форму. */
  readonly sendCode: (code: string) => void;
  /** Кандидат подтвердил, что прежний отклик не ушёл: форма читается заново. */
  readonly again: () => Promise<void>;
  /** Повтор с экрана кода: окно с кодом закрывается. */
  readonly againFromCode: () => Promise<void>;
  /** «Не ушёл» на экране кода: попытка снимается, кандидат уходит с отклика. */
  readonly notSentFromCode: (leave: () => void) => Promise<void>;
}

const closeWindow = (): void => void closeCandidateWindow();

interface Box<T> {
  current: T;
}

interface Core {
  readonly latest: Box<AtsApplyInput>;
  readonly alive: Box<boolean>;
  readonly inFlight: Box<boolean>;
  /** Форма ждёт кандидата: уход с экрана её не закрывает. */
  readonly held: Box<boolean>;
  /** Кандидат подтвердил, что прежний отклик не ушёл: следующая отправка — повтор. */
  readonly repeat: Box<boolean>;
  readonly session: AtsSession | null;
  readonly show: (next: AtsApplyState) => void;
  /** Вопросы формы встают в «Анкету»; ответ не из списка стирается. */
  readonly takeForm: (next: AtsSession) => Promise<boolean>;
  readonly dropSession: () => void;
  readonly reject: (questionIds: readonly string[]) => void;
  readonly toManual: (result: AtsManual) => void;
}

const offList = (form: AtsSession['form']) => (draft: AnswerDraft) =>
  askedFields(allFields(form))
    .map((field) => ({ field, id: questionIdOf(field) }))
    .filter(({ field, id }) => isOffList(field, answerOf(draft, id)))
    .map(({ id }) => id);

function useCore(
  input: AtsApplyInput,
  setState: (next: AtsApplyState) => void,
  reject: Core['reject'],
): Core {
  const [session, setSession] = useState<AtsSession | null>(null);
  const latest = useRef(input);
  latest.current = input;
  const inFlight = useRef(false);
  const alive = useRef(true);
  const held = useRef(false);
  const repeat = useRef(false);
  const show = useCallback(
    (next: AtsApplyState) => {
      if (alive.current) setState(next);
    },
    [setState],
  );
  const takeForm = useCallback(async (next: AtsSession): Promise<boolean> => {
    const { questionnaire, address } = latest.current;
    if (!address) return false;
    const questions = atsFormInput(address.url, allFields(next.form), next.facts);
    const saved = await questionnaire.takeAtsForm(questions, offList(next.form));
    if (!saved || !alive.current) return false;
    setSession(next);
    return true;
  }, []);
  const toManual = useCallback(
    ({ reason, host, closed }: AtsManual) => {
      show({ kind: closed ? 'closed' : 'manual' });
      if (closed) latest.current.onClosed();
      else latest.current.onManual(reason, host);
      closeWindow();
    },
    [show],
  );
  return {
    latest,
    alive,
    inFlight,
    held,
    repeat,
    session,
    show,
    takeForm,
    dropSession: useCallback(() => setSession(null), []),
    reject,
    toManual,
  };
}

/** Открыть форму; прежнее нажатие показывает свой итог вместо неё. */
function useOpen({ latest, alive, show, takeForm, toManual }: Core): () => Promise<void> {
  return useCallback(async () => {
    const { address, vacancyId, employer } = latest.current;
    if (!address) return;
    show({ kind: 'reading' });
    try {
      const prior = await priorAttempt(vacancyId);
      if (prior) {
        if (isLive(prior)) keepForCandidate();
        if (prior.kind === 'sent') await latest.current.onSent().catch(() => undefined);
        show(prior);
        return;
      }
      const opened = await openForm(vacancyId, address, employer);
      if (!alive.current) return;
      if (opened.kind === 'manual') {
        toManual(opened);
        return;
      }
      show({ kind: (await takeForm(opened)) ? 'ready' : 'read_failed' });
    } catch (reason) {
      show({ kind: 'read_failed', unopened: isSiteUnopened(reason) });
    }
  }, [latest, alive, show, takeForm, toManual]);
}

/** Форма читается один раз, когда открыт её шаг; уход с экрана закрывает окно. */
function useAutoOpen(
  { alive, inFlight, held }: Core,
  wanted: boolean,
  open: () => Promise<void>,
): void {
  const started = useRef(false);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      // Идущую отправку и шаг кандидата в форме закрытие окна оборвало бы.
      if (started.current && !inFlight.current && !held.current) closeWindow();
    };
  }, [alive, inFlight, held]);
  useEffect(() => {
    if (!wanted || started.current) return;
    started.current = true;
    void open();
  }, [wanted, open]);
}

async function finish(core: Core, result: AtsRunResult, current: AtsSession): Promise<void> {
  const { show, latest, alive } = core;
  if (result.kind === 'manual') return core.toManual(result);
  if (result.kind === 'ask') {
    const taken = await core.takeForm({ ...current, form: result.form });
    show({ kind: taken ? 'ready' : 'read_failed' });
    if (taken) latest.current.onAsk();
    core.reject(
      (result.rejected ?? []).flatMap((key) => {
        const field = result.form.page.find((item) => item.key === key);
        return field ? [questionIdOf(field)] : [];
      }),
    );
    return undefined;
  }
  if (result.kind === 'no_letter') {
    const taken = await core.takeForm({ ...current, form: result.form });
    return show({ kind: taken ? 'ready' : 'read_failed' });
  }
  if (result.kind === 'sent') {
    const { host, path, pressedAtMs } = result.receipt;
    show({ kind: 'sent', receipt: { host, path, pressedAtMs } });
    if (alive.current) closeWindow();
    return latest.current.onSent().catch(() => undefined);
  }
  if (result.kind === 'code' || result.kind === 'captcha' || result.kind === 'unconfirmed') {
    const { vacancyId, onCheck } = latest.current;
    core.held.current = (await windowOutcome(vacancyId)) !== null;
    const live = core.held.current;
    if (result.kind === 'captcha' && result.unpressed) {
      // Окно пропало до нажатия: отклик точно не ушёл, форму кандидат откроет заново.
      if (!live) {
        await settleByHand(vacancyId, false);
        return core.toManual({ kind: 'manual', reason: 'captcha', host: result.host });
      }
      onCheck(result.host);
    }
    if (result.kind !== 'code') {
      show({ kind: result.kind, host: result.host, live });
      // Проверку проходит и отклик отправляет сам кандидат: заполненная форма сразу перед ним.
      if (result.kind === 'captcha' && live && alive.current) {
        await showAtsForm(vacancyId).catch(() => false);
      }
      return undefined;
    }
    return show(live ? { ...result, live } : { kind: 'unconfirmed', host: result.host, live });
  }
  // Страница уже видела нажатие или потеряна: следующая попытка открывает её заново.
  core.dropSession();
  releaseCandidateWindow();
  return show(result);
}

/** Отклик точно не ушёл: ни одной кнопки отправки форма не приняла. */
const NOT_SENT: ReadonlySet<AtsRunResult['kind']> = new Set([
  'ask',
  'no_letter',
  'manual',
  'refused',
  'failed',
]);

async function sendNow(core: Core, open: () => Promise<void>): Promise<void> {
  const { session: current, latest, show } = core;
  // Форма отказала или потеряна: она читается заново, дальше — снова по команде кандидата.
  if (!current) return open();
  show({ kind: 'sending', seconds: 0 });
  core.reject([]);
  const { vacancyId, employer, approved, letterText, questionnaire } = latest.current;
  if (!approved) return show({ kind: 'failed' });
  let result: AtsRunResult = { kind: 'failed' };
  let isTaken = false;
  try {
    if (!(await mandateAccepted(current.form.scope))) return show({ kind: 'mandate' });
    const taken = await takeFromAutoApply(vacancyId, core.repeat.current);
    if (taken === 'sent' || taken === 'unknown') {
      core.dropSession();
      closeWindow();
    }
    if (taken === 'sent') {
      show({ kind: 'sent', receipt: { host: current.form.host, path: '', pressedAtMs: null } });
      return latest.current.onSent().catch(() => undefined);
    }
    if (taken === 'unknown') {
      return show({ kind: 'unconfirmed', host: current.form.host, live: false });
    }
    core.repeat.current = false;
    isTaken = true;
    const { draft } = questionnaire;
    result = await inCandidateWindow(() =>
      sendSession(current, { vacancyId, employer, approved, letterText, draft }),
    );
  } catch (reason) {
    if (isOffTarget(reason)) result = { kind: 'manual', reason: 'other', host: current.form.host };
  }
  const isSent = result.kind === 'sent';
  if (isTaken && (isSent || NOT_SENT.has(result.kind))) await settleByHand(vacancyId, isSent);
  return finish(core, result, current);
}

/** Кандидат закончил в окне формы: квитанция та же, что после нажатия приложения. */
function useCandidateWindow(
  { latest }: Core,
  state: AtsApplyState,
  setState: (update: AtsApplyState | ((now: AtsApplyState) => AtsApplyState)) => void,
): AtsWindow {
  return useAtsWindow({
    vacancyId: latest.current.vacancyId,
    state,
    setState,
    onConfirmed: ({ host, path, pressedAtMs }) => {
      setState({ kind: 'sent', receipt: { host, path, pressedAtMs } });
      closeWindow();
      void settleByHand(latest.current.vacancyId, true);
      void latest.current.onSent().catch(() => undefined);
    },
  });
}

/**
 * Действия экрана кода. Пока окно ждёт код, работодатель отклик не принял: окно закрывается (код в
 * нём ввести больше нельзя) и попытка отменяется. Дальше либо уход с отклика, либо форма читается
 * заново и уходит только новым нажатием. В окне уже не код — ничего не отменяется, виден его итог.
 */
async function dropCodeAttempt(
  vacancyId: string,
  open: () => Promise<void>,
  leave?: () => void,
): Promise<void> {
  await holdCode(vacancyId, async () => {
    const seen = await readAtsOutcome(vacancyId);
    if (seen?.outcome === 'code') {
      await inWindow(closeAtsForm);
      releaseCandidateWindow();
      await releaseAtsAttempt(vacancyId);
      await settleByHand(vacancyId, false);
      if (leave) return leave();
    }
    await open();
  });
}

/** Что видно о прочитанной форме до нажатия. */
function useFormView(
  session: AtsSession | null,
  draft: AnswerDraft,
  addressHost: string,
): Pick<AtsApplyControls, 'host' | 'letterPlace' | 'resumePlace' | 'missing' | 'items'> {
  const host = session?.form.host ?? addressHost;
  return useMemo(() => {
    const fields = session ? allFields(session.form) : [];
    return {
      host,
      letterPlace: letterPlaceOf(session),
      resumePlace: resumePlaceOf(session),
      missing: missingAnswers(fields, draft),
      items: sentItems(fields, draft, host),
    };
  }, [session, draft, host]);
}

/** Форма с сайта работодателя: чтение, вопросы «Анкеты», одно нажатие и его итог (B787). */
export function useAtsApply(input: AtsApplyInput): AtsApplyControls {
  const { address, wanted, questionnaire } = input;
  const [state, setState] = useState<AtsApplyState>({ kind: 'reading' });
  const [rejected, setRejected] = useState<Rejected>(NONE_REJECTED);
  const core = useCore(input, setState, (ids) =>
    setRejected(new Map(ids.map((id) => [id, answerOf(questionnaire.draft, id)]))),
  );
  const { inFlight, alive } = core;
  const open = useOpen(core);
  core.held.current = isLive(state);
  useAutoOpen(core, wanted && address !== null, open);
  const { showForm, sendCode } = useCandidateWindow(core, state, setState);
  useSeconds(state.kind === 'sending', setState);

  const send = () => {
    if (!canSendAts(state.kind) || inFlight.current || !input.approved) return;
    inFlight.current = true;
    void sendNow(core, open).finally(() => {
      inFlight.current = false;
      if (!alive.current && !core.held.current) closeWindow();
    });
  };
  return {
    rejected,
    state,
    ...useFormView(core.session, questionnaire.draft, address?.host ?? ''),
    send,
    retry: () => void open(),
    showForm,
    sendCode,
    again: async () => {
      // Отклик мог уйти с другого компьютера: здесь своей попытки тогда нет.
      if (await readAtsAttempt(input.vacancyId)) await releaseAtsAttempt(input.vacancyId);
      core.repeat.current = true;
      await open();
    },
    againFromCode: () => dropCodeAttempt(input.vacancyId, open),
    notSentFromCode: (leave) => dropCodeAttempt(input.vacancyId, open, leave),
    cancel: () => setState((now) => (now.kind === 'mandate' ? { kind: 'ready' } : now)),
  };
}

/** Секунды ожидания ответа — как на экране hh.ru. */
function useSeconds(
  sending: boolean,
  setState: (update: (now: AtsApplyState) => AtsApplyState) => void,
): void {
  useEffect(() => {
    if (!sending) return undefined;
    const started = Date.now();
    const timer = window.setInterval(() => {
      const seconds = Math.round((Date.now() - started) / 1000);
      setState((now) => (now.kind === 'sending' ? { kind: 'sending', seconds } : now));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [sending, setState]);
}
