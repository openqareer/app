import { getAccountCapabilityConsents } from '../../../account/accountCapabilityConsentApi';
import { serverConsentJournal } from './atsConsentJournal';
import * as desktop from './atsDesktop';
import { loadAtsFacts, loadAtsLetter, loadAtsResume } from './atsFacts';
import { isCoverLetterFile, isResumeFile } from './atsFieldPlan';
import type { AtsConfirmation, AtsFile, AtsReceipt } from './atsFormTypes';
import type { IdentityFacts } from './atsIdentity';
import { loadFormAnswers } from './atsFormAnswers';
import { withKnownOptions } from './atsKnownOptions';
import { hasApplyMandate, mandateScope, NO_SCOPE, type MandateScope } from './atsMandate';
import {
  allFields,
  formOf,
  isUnknownForm,
  runAtsForm,
  type AtsForm,
  type AtsManual,
  type AtsObstacle,
  type AtsRunDeps,
  type AtsRunResult,
} from './atsRun';
import { settleAtsConsents } from './atsSend';
import type { AtsAddress } from './atsTarget';
import type { AnswerDraft } from '../model/formModel';
import type { ApprovedVacancyLetterResult } from '../../../vacancies/vacancyLetterApi';

export type AtsCodeError = 'wrong' | 'failed';

/** B787: форма работодателя в окне приложения — открыть, узнать прежний итог, отправить. */
export type AtsApplyState =
  | { readonly kind: 'reading' }
  /** `unopened` — не открылся сам сайт работодателя. */
  | { readonly kind: 'read_failed'; readonly unopened?: boolean }
  | { readonly kind: 'ready' }
  /** Поручение ещё не дано: спрашивают один раз, отклик уходит сразу после согласия. */
  | { readonly kind: 'mandate' }
  | { readonly kind: 'sending'; readonly seconds: number }
  | { readonly kind: 'sent'; readonly receipt: AtsConfirmation }
  /** `live` — окно формы открыто, и кандидат может закончить в нём сам. */
  | {
      readonly kind: 'unconfirmed' | 'captcha';
      readonly host: string;
      readonly live: boolean;
    }
  /** Форма ждёт код из письма; `sending` — введённый код ушёл в форму. */
  | {
      readonly kind: 'code';
      readonly host: string;
      readonly live: true;
      readonly sending?: boolean;
      readonly error?: AtsCodeError;
    }
  | { readonly kind: 'refused'; readonly host: string }
  | { readonly kind: 'failed'; readonly rejected?: AtsObstacle }
  /** Вакансия закрыта: отправлять некуда. */
  | { readonly kind: 'closed' }
  /** Отклик уходит в очередь кандидата. */
  | { readonly kind: 'manual' };

export const ATS_DEPS: AtsRunDeps = {
  desktop,
  journal: serverConsentJournal,
  newId: () => crypto.randomUUID(),
};

export interface AtsSession {
  readonly form: AtsForm;
  readonly facts: IdentityFacts;
}

/** Окно формы одно на приложение: новая форма ждёт конца идущей отправки. */
let running: Promise<unknown> = Promise.resolve();

/** Дождаться окна и занять его: следующая работа начнётся только после этой. Внутри себя не вызывать. */
export function inWindow<T>(job: () => Promise<T>): Promise<T> {
  const turn = running.catch(() => undefined).then(job);
  running = turn;
  return turn;
}

/** Столько форма, открытая кандидатом, ждёт его; дольше — он её оставил. */
const CANDIDATE_WINDOW_MS = 60 * 60_000;
let candidateUntil = 0;

/** B922: форму открыл кандидат или она ждёт его шага: автоотклик это окно не закрывает. */
export function keepForCandidate(now = Date.now()): void {
  candidateUntil = now + CANDIDATE_WINDOW_MS;
}

export function releaseCandidateWindow(): void {
  candidateUntil = 0;
}

export const isCandidateWindow = (now = Date.now()): boolean => now < candidateUntil;

export type Opened =
  { readonly kind: 'form'; readonly form: AtsForm; readonly facts: IdentityFacts } | AtsManual;

/** Кандидат открывает форму: окно за ним, только пока в нём есть что заполнять. */
export function openForm(
  vacancyId: string,
  address: AtsAddress,
  employer: string,
): Promise<Opened> {
  return inWindow(async () => {
    releaseCandidateWindow();
    const opened = await readFormAt(vacancyId, address, employer);
    if (opened.kind === 'form') keepForCandidate();
    return opened;
  });
}

/** Нажатие кандидата в его форме: автоотклик встаёт за ним и окно не отбирает. */
export function inCandidateWindow<T>(job: () => Promise<T>): Promise<T> {
  keepForCandidate();
  return inWindow(async () => {
    keepForCandidate();
    return job();
  });
}

/** Форма кандидату больше не нужна. Идущий автоотклик закрытие не обрывает: оно ждёт своей очереди. */
export function closeCandidateWindow(): Promise<void> {
  return inWindow(async () => {
    releaseCandidateWindow();
    await desktop.closeAtsForm().catch(() => undefined);
  });
}

const ANSWERS_UNREAD = 'form_answers_unread';
export const isAnswersUnread = (reason: unknown): boolean => reason instanceof Error && reason.message === ANSWERS_UNREAD;

/** Открыть форму, когда окно уже наше. */
export async function readFormAt(
  vacancyId: string,
  address: AtsAddress,
  employer: string,
  automatic = false,
): Promise<Opened> {
  // Согласия не прочитаны — считаем, что их нет.
  const versions = acceptedVersions().catch((): readonly string[] => []);
  const [facts, accepted, answers] = await Promise.all([loadAtsFacts(), versions, loadFormAnswers()]);
  // Кандидат уже мог ответить: автоотклик не передаёт ему форму из-за сбоя чтения.
  if (automatic && answers === null) throw new Error(ANSWERS_UNREAD);
  try {
    const report = await desktop.openAtsForm(vacancyId, address.url);
    if (!report) throw new Error('ats_no_answer');
    const form = formOf(report, address.host, employer, undefined, mandateScope(accepted), answers ?? {});
    if ('kind' in form) return form;
    // До поручения на отклик данные кандидата на сайте работодателя не набираются.
    if (!hasApplyMandate(accepted)) return { kind: 'form', form, facts };
    const read = (key: string, query: string) => desktop.readAtsOptions(vacancyId, key, query);
    return { kind: 'form', form: await withKnownOptions(form, facts, read), facts };
  } catch (reason) {
    if (isUnknownForm(reason)) return { kind: 'manual', reason: 'other', host: address.host };
    throw reason;
  }
}

/** Что сейчас в окне, где форма уже отправлялась; `null` — такого окна нет. */
export async function windowOutcome(vacancyId: string): Promise<AtsReceipt | null> {
  return desktop.readAtsOutcome(vacancyId).catch(() => null);
}

/** Отклик подтверждён позже нажатия: итог дописывается согласиям. */
export async function settleLater(vacancyId: string): Promise<void> {
  const attempt = await desktop.readAtsAttempt(vacancyId);
  if (attempt) await settleAtsConsents(attempt, serverConsentJournal);
}

/** Прежнее нажатие: его итог показывается, второго не будет. */
export async function priorAttempt(vacancyId: string): Promise<AtsApplyState | null> {
  // Сначала окно: подтверждение в нём меняет и запись попытки.
  const seen = (await desktop.readAtsAttempt(vacancyId)) ? await windowOutcome(vacancyId) : null;
  const attempt = await desktop.readAtsAttempt(vacancyId);
  if (!attempt) return null;
  if (seen?.outcome !== 'code') await settleAtsConsents(attempt, serverConsentJournal);
  if (seen?.outcome === 'code' && attempt.result !== 'sent')
    return { kind: 'code', host: seen.host, live: true };
  if (attempt.result === 'failed') return null;
  if (attempt.result !== 'sent' && attempt.releasedAtMs !== undefined) return null;
  const host = URL.canParse(attempt.entryUrl) ? new URL(attempt.entryUrl).hostname : '';
  if (attempt.result !== 'sent') {
    const kind = seen?.outcome === 'captcha' ? 'captcha' : 'unconfirmed';
    return { kind, host, live: seen !== null };
  }
  const pressedAtMs = attempt.startedAtMs;
  return { kind: 'sent', receipt: attempt.confirmation ?? { host, path: '', pressedAtMs } };
}

async function acceptedVersions(): Promise<readonly string[]> {
  const consents = await getAccountCapabilityConsents();
  return consents.filter((item) => item.revokedAt === null).map((item) => item.versionId);
}

/** Поручение действует и сейчас разрешает всё, что разрешало при чтении формы. */
export async function mandateAccepted(read: MandateScope = NO_SCOPE): Promise<boolean> {
  const accepted = await acceptedVersions();
  const now = mandateScope(accepted);
  return hasApplyMandate(accepted) && (now.terms || !read.terms) && (now.policy || !read.policy);
}

export interface AtsSendInput {
  readonly vacancyId: string;
  readonly employer: string;
  readonly approved: Pick<ApprovedVacancyLetterResult, 'applicationId' | 'resume'>;
  readonly letterText: string;
  readonly draft: AnswerDraft;
  /** B922: отклик без нажатия кандидата; без файла резюме он не отправляется. */
  readonly automatic?: true;
  /** B1012: письмо автоотклика сверено с профилем. */
  readonly isLetterFactual?: true;
}

/** Заполнить открытую форму и нажать её кнопку. */
/** Имя, под которым уходит резюме. */
const nameOf = (resume: AtsFile | null, facts: IdentityFacts): string =>
  resume?.name.replace(/\.[^.]+$/u, '') ?? facts.fullName ?? '';

export async function sendSession(
  { form, facts }: AtsSession,
  { vacancyId, employer, approved, letterText, draft, automatic, isLetterFactual }: AtsSendInput,
  deps: AtsRunDeps = ATS_DEPS,
): Promise<AtsRunResult> {
  // Teamtailor дорисовывает поле файла позже, а у формы в несколько страниц оно бывает дальше.
  const needsFile =
    form.adapter === 'teamtailor' ||
    form.step === 'next' ||
    allFields(form).some((field) => isResumeFile(field));
  const resume = needsFile
    ? await loadAtsResume(approved.resume, facts.fullName ?? '')
    : null;
  if (automatic && !resume) throw new Error('resume_lost');
  const needsLetterFile =
    Boolean(letterText.trim()) && (form.step === 'next' || allFields(form).some(isCoverLetterFile));
  // Без файла форму с полем для него не отправим: об этом скажет сама проверка страницы.
  const letterFile = needsLetterFile
    ? await loadAtsLetter(approved.applicationId, letterText, nameOf(resume, facts)).catch(() => null)
    : null;
  const input = {
    vacancyId,
    applicationId: approved.applicationId,
    employer,
    letter: letterText,
    facts,
    resume,
    letterFile,
    draft,
    ...(automatic ? { automatic } : {}),
    ...(isLetterFactual ? { isLetterFactual } : {}),
    now: () => new Date(),
  };
  return runAtsForm(form, input, deps);
}
