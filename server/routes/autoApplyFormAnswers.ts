import { FORM_ANSWER_KEYS, type FormAnswerKey, type FormAnswers } from '../../shared/formAnswers';
import type { AutoApplyAwaiting } from '../../shared/autoApply';
import { savedAnswerKeys } from '../../src/features/b640/apply/ats/atsAnswerRules';
import type { MandateScope } from '../../src/features/b640/apply/ats/atsMandate';
import { acceptedScope } from '../candidate/applyMandate';
import type { CandidateAutomationQueueItem, SqliteCandidateAutomationRepository } from '../candidate/sqliteCandidateAutomationRepository';
import type { SqliteQuestionnaireRepository } from '../candidate/sqliteQuestionnaireRepository';
import type { CandidateAutomationRules } from '../domain/candidateAutomation';
import type { RouteDeps } from './deps';

/** B1012: вопросы форм, на которые кандидат отвечает один раз в «Настроить», и отклики, которые их ждут. */
type Keys = readonly FormAnswerKey[];

export const formAnswersOf = (repository: SqliteCandidateAutomationRepository, candidateId: string): FormAnswers =>
  repository.getSettings(candidateId).rules.formAnswers ?? {};

const missingOf = (keys: Keys, answers: FormAnswers): Keys => keys.filter((key) => answers[key] === undefined);

/** Каких ответов не хватает форме, вопросы которой приложение уже прочитало. */
function missingInForm(forms: SqliteQuestionnaireRepository, candidateId: string, vacancyId: string, answers: FormAnswers, scope: MandateScope): Keys {
  const questions = forms.get(candidateId, vacancyId)?.questions ?? [];
  const keys = questions.flatMap(({ required, text }) => (required ? savedAnswerKeys(text, scope) ?? [] : []));
  return missingOf([...new Set(keys)], answers);
}

export interface AnswerDeps {
  readonly deps: Pick<RouteDeps, 'capabilityConsentStore' | 'candidateStore'>;
  readonly repository: SqliteCandidateAutomationRepository;
  readonly forms: SqliteQuestionnaireRepository;
}

export function itemMissing({ deps, repository, forms }: AnswerDeps, { candidateId, payload }: CandidateAutomationQueueItem): Keys {
  if (payload.platform !== 'site') return [];
  const scope = acceptedScope(deps.capabilityConsentStore, candidateId);
  return missingInForm(forms, candidateId, payload.clusterId, formAnswersOf(repository, candidateId), scope);
}

/** Вакансии вне очереди, чья форма ждёт ответов; после перезапуска сервера их найдёт следующий проход. */
const held = new WeakMap<object, Map<string, ReadonlyMap<string, Keys>>>();

const heldOf = ({ candidateStore }: AnswerDeps['deps'], candidateId: string): ReadonlyMap<string, Keys> =>
  held.get(candidateStore)?.get(candidateId) ?? new Map();

function saveHeld({ candidateStore }: AnswerDeps['deps'], candidateId: string, next: ReadonlyMap<string, Keys>): void {
  held.set(candidateStore, new Map([...(held.get(candidateStore) ?? []), [candidateId, next]]));
}

export function holdVacancy(deps: AnswerDeps['deps'], candidateId: string, clusterId: string, keys: Keys): void {
  saveHeld(deps, candidateId, new Map([...heldOf(deps, candidateId), [clusterId, keys]]));
}

/** Вакансия закрылась, ушла из подборки или на неё уже откликнулись: ответов она больше не ждёт. */
export function keepHeld(deps: AnswerDeps['deps'], candidateId: string, isOpen: (clusterId: string) => boolean): void {
  saveHeld(deps, candidateId, new Map([...heldOf(deps, candidateId)].filter(([clusterId]) => isOpen(clusterId))));
}

export function isHeld(deps: AnswerDeps['deps'], candidateId: string, clusterId: string, answers: () => FormAnswers): boolean {
  const keys = heldOf(deps, candidateId).get(clusterId);
  return keys !== undefined && missingOf(keys, answers()).length > 0;
}

/** Сколько откликов ждёт ответов и каких именно; `null` — ни одного. */
export function awaitingOf(source: AnswerDeps, candidateId: string): AutoApplyAwaiting | null {
  const { deps, repository } = source;
  if (!repository.getSettings(candidateId).enabled || !acceptedScope(deps.capabilityConsentStore, candidateId).terms) return null;
  const answers = formAnswersOf(repository, candidateId);
  const waiting = new Map<string, Keys>([
    ...[...heldOf(deps, candidateId)].map(([id, keys]) => [id, missingOf(keys, answers)] as const),
    ...repository.listApprovedQueue(candidateId).map((item) => [item.payload.clusterId, itemMissing(source, item)] as const),
  ]);
  const missing = [...waiting.values()].filter((keys) => keys.length > 0);
  if (missing.length === 0) return null;
  const asked = new Set(missing.flat());
  return { count: missing.length, keys: FORM_ANSWER_KEYS.filter((key) => asked.has(key)) };
}

const SMS_SCOPE: MandateScope = { policy: true, terms: true };
const YES = /^(?:да|yes)$/iu;
const NO = /^(?:нет|no)$/iu;

/** Последний ответ кандидата про SMS из анкеты отклика; `null` — не отвечал. */
export function recalledSms(forms: SqliteQuestionnaireRepository, candidateId: string): boolean | null {
  for (const { questions, answers } of forms.exportAll(candidateId).reverse()) {
    for (const { id, text } of questions) {
      const keys = savedAnswerKeys(text, SMS_SCOPE);
      if (keys?.length !== 1 || keys[0] !== 'sms') continue;
      const answer = answers.find(({ questionId }) => questionId === id)?.text.trim() ?? '';
      if (YES.test(answer)) return true;
      if (NO.test(answer)) return false;
    }
  }
  return null;
}

/** Прежнее приложение об ответах не знает: сохранение правил их не стирает. */
export const keepAnswers = (rules: CandidateAutomationRules, current: CandidateAutomationRules | undefined): CandidateAutomationRules =>
  rules.formAnswers || !current?.formAnswers ? rules : { ...rules, formAnswers: current.formAnswers };
