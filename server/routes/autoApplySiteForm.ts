import type { LabelFact } from '../../shared/candidateField';
import { splitName } from '../../shared/candidateName';
import type { ManualApplyReason } from '../../shared/manualApply';
import type { FormAnswerKey, FormAnswers } from '../../shared/formAnswers';
import { savedAnswer, savedAnswerKeys } from '../../src/features/b640/apply/ats/atsAnswerRules';
import { isTicked, signsTruth } from '../../src/features/b640/apply/ats/atsMandatedLabel';
import { acceptedScope } from '../candidate/applyMandate';
import type { SqliteQuestionnaireRepository } from '../candidate/sqliteQuestionnaireRepository';
import { STANDARD_QUESTION_PREFIX } from '../domain/manualApplyQuestions';
import type { ResumeCandidateInput } from '../domain/resumeDraft';
import { goesWithoutCandidate, type RequiredFields } from '../domain/siteFormFields';
import type { SiteFormProblem, SiteFormReader } from '../vacancies/siteFormReader';
import { siteFormOf } from './autoApplyPorts';
import type { RouteDeps } from './deps';

/**
 * Приложение заполняет эти формы с ошибками: у Workable теряет обязательные «Да/Нет», у Ashby форму с
 * городом не читает. До починки заполнения автоотклик на них не идёт, откликается сам кандидат.
 */
const MISFILLED_HOSTS: ReadonlySet<string> = new Set(['apply.workable.com', 'jobs.ashbyhq.com']);

/**
 * Последнее нажатие за кандидатом: приложение форму заполняет, остальное делает он. Площадка проверяет, что
 * отправляет человек (у BambooHR, Breezy, JazzHR, Personio и Zoho это `byHand` в форме приложения).
 */
const HUMAN_CHECK =
  /^(?:.+\.(?:bamboohr\.com|breezy\.hr|applytojob\.com|jobs\.personio\.(?:de|com)|zohorecruit\.(?:com|eu|in|com\.au)))$/u;
/** Временно: в обычном окне форма открылась без проверки. Снимается, когда её вопросы прочитает приложение. */
const UNPROVEN_CHECK: ReadonlySet<string> = new Set(['jobs.smartrecruiters.com']);
/** Каждая форма требует принять условия: без поручения v1.4 это делает кандидат (B1012). */
const OWN_TERMS = /^(?:www\.)?careers-page\.com$/u;
/** Обязательные вопросы этих форм заранее не читаются: среди них SMS, подпись словами, проверка прошлого. */
const UNREAD_TERMS = /^(?:recruiting\.paylocity\.com|jobs\.dayforcehcm\.com)$/u;

export type ByHandReason = Extract<ManualApplyReason, 'captcha' | 'other'>;

/** Почему отклик сразу идёт в очередь кандидата; `null` — приложение отправит его само. */
export function byHandReason(url: string | undefined, hasTermsMandate = false): ByHandReason | null {
  if (url === undefined || !URL.canParse(url)) return null;
  const { hostname } = new URL(url);
  if (HUMAN_CHECK.test(hostname) || UNPROVEN_CHECK.has(hostname)) return 'captcha';
  if (UNREAD_TERMS.test(hostname)) return 'other';
  return !hasTermsMandate && OWN_TERMS.test(hostname) ? 'other' : null;
}

/** `candidate` — вопросы ждут кандидата или их не узнать заранее; `later` — сбой или пауза площадки. */
export type SiteFormVerdict =
  | 'goes'
  | 'candidate'
  | 'later'
  /** B1012: не хватает только ответов из «Настроить». */
  | { readonly waitsFor: readonly FormAnswerKey[] };

/** Что приложение возьмёт из профиля для формы — тот же набор, что у него самого. */
export function knownContacts(candidate: ResumeCandidateInput | null): ReadonlySet<LabelFact> {
  const { firstName, lastName } = splitName(candidate?.fullName ?? '');
  const { email, phone, location, links = [] } = candidate?.contact ?? {};
  const facts: readonly (readonly [LabelFact, string | undefined])[] = [
    ['fullName', candidate?.fullName],
    ['firstName', firstName],
    ['lastName', lastName],
    ['email', email],
    ['phone', phone],
    ['city', location],
    ['linkedin', links.find((link) => /linkedin\.com\/in\//iu.test(link))],
  ];
  return new Set(facts.flatMap(([fact, value]) => (value?.trim() ? [fact] : [])));
}

/** Обязательные вопросы, которые приложение уже видело в самой форме; типовые не в счёт. */
function seenRequired(forms: SqliteQuestionnaireRepository, candidateId: string, vacancyId: string): RequiredFields {
  const questions = forms.get(candidateId, vacancyId)?.questions ?? [];
  return questions
    .filter(({ id, required }) => required && !id.startsWith(STANDARD_QUESTION_PREFIX))
    .map(({ text, kind }) => ({ label: text, kind: kind === 'text' ? kind : 'other' }));
}

/** B922: уйдёт ли отклик через форму работодателя без кандидата. Непрочитанная форма сама не уходит. */
export async function siteFormVerdict(
  deps: RouteDeps,
  forms: SqliteQuestionnaireRepository,
  readForm: SiteFormReader,
  candidateId: string,
  clusterId: string,
  report: (problem: SiteFormProblem) => void,
  answers: FormAnswers = {},
): Promise<SiteFormVerdict> {
  const form = siteFormOf(deps, clusterId);
  if (!form || MISFILLED_HOSTS.has(form.host)) return 'candidate';
  const required = await readForm(form.url, report);
  if (required === 'failed' || required === 'paused') return 'later';
  if (required === 'unreadable') return 'candidate';
  const known = knownContacts(deps.candidateStore.getResumeCandidate(candidateId));
  const scope = acceptedScope(deps.capabilityConsentStore, candidateId);
  const pages = [required, seenRequired(forms, candidateId, clusterId)];
  const goes = (isKnown: (label: string) => boolean) =>
    pages.every((fields) =>
      goesWithoutCandidate(
        fields,
        known,
        (label) => isTicked(label, scope) || isKnown(label),
        (label) => scope.terms && signsTruth(label),
      ));
  if (goes((label) => typeof savedAnswer(label, answers, scope) === 'string')) return 'goes';
  if (!goes((label) => savedAnswer(label, answers, scope) !== null)) return 'candidate';
  const labels = pages.flat().map(({ label }) => label).filter((label) => !isTicked(label, scope));
  return { waitsFor: [...new Set(labels.flatMap((label) => savedAnswerKeys(label, scope) ?? []))] };
}
