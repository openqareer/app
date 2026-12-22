import { knownAtsAddress } from '../../../../../shared/atsForm';
import type { AutoApplyResult, SiteAutoApplyTask } from '../../../../../shared/autoApply';
import type { ManualApplyReason } from '../../../../../shared/manualApply';
import { saveAtsForm } from '../data/questionnaireApi';
import { draftOf } from '../model/formModel';
import * as desktop from './atsDesktop';
import { atsFormInput } from './atsQuestions';
import { allFields, type AtsRunDeps, type AtsRunResult } from './atsRun';
import {
  ATS_DEPS,
  inWindow,
  isCandidateWindow,
  keepForCandidate,
  priorAttempt,
  readFormAt,
  sendSession,
  type Opened,
} from './atsSession';

/** Что делает приложение с формой работодателя; подменяется в тестах. */
export interface SiteTaskSources {
  readonly prior: typeof priorAttempt;
  readonly open: typeof readFormAt;
  readonly saveForm: typeof saveAtsForm;
  readonly send: typeof sendSession;
  readonly submit: typeof desktop.submitAtsForm;
  readonly close: () => Promise<unknown>;
}

const SOURCES: SiteTaskSources = {
  prior: priorAttempt,
  open: readFormAt,
  saveForm: saveAtsForm,
  send: sendSession,
  submit: desktop.submitAtsForm,
  close: desktop.closeAtsForm,
};

/** Нажатие было, подтверждения нет: второй раз отклик сам не уходит. */
const UNKNOWN: AutoApplyResult = { outcome: 'failed', failureCode: 'no_confirmation' };
/** До нажатия кнопки отправки не дошло. */
const notSent = (failureCode: string): AutoApplyResult => ({ outcome: 'failed', failureCode, submitted: false });

const MANUAL_CODES: Partial<Record<ManualApplyReason, string>> = {
  captcha: 'form_captcha',
  account_required: 'form_account_required',
};
const manualCode = (reason: ManualApplyReason): string => MANUAL_CODES[reason] ?? 'form_unknown';

/** Что случилось на пути к кнопке: по этому, а не по догадке, отличаем «не ушёл» от «неизвестно». */
interface Seen {
  pressed: boolean;
  consent: boolean;
  refused: boolean;
}

/**
 * Без нажатия кандидата форма уходит только простая: одна страница и ни одной галочки согласия.
 * Галочку и переход дальше кандидат подтверждает сам.
 */
function guarded(seen: Seen, submit: SiteTaskSources['submit'], maySend: () => Promise<boolean>): AtsRunDeps {
  return {
    ...ATS_DEPS,
    journal: {
      ...ATS_DEPS.journal,
      record: async () => {
        seen.consent = true;
        throw new Error('consent_required');
      },
      // Ни одного согласия не записано: и итог записывать нечему.
      result: async () => undefined,
    },
    desktop: {
      ...ATS_DEPS.desktop,
      nextAtsStep: async () => {
        throw new Error('form_many_pages');
      },
      submitAtsForm: async (...request) => {
        if (!(await maySend().catch(() => false))) {
          seen.refused = true;
          throw new Error('auto_apply_refused');
        }
        seen.pressed = true;
        return submit(...request);
      },
    },
  };
}

/** `null` — шаги прервались: что случилось до этого, видно по `seen`. */
function resultOf(result: AtsRunResult | null, seen: Seen): AutoApplyResult {
  if (seen.pressed) return result?.kind === 'sent' ? { outcome: 'sent' } : UNKNOWN;
  if (seen.refused) return notSent('not_started');
  if (seen.consent) return notSent('consent_required');
  if (!result) return notSent('form_not_filled');
  if (result.kind === 'ask') return notSent('questionnaire_required');
  return notSent(result.kind === 'manual' ? manualCode(result.reason) : 'form_not_filled');
}

async function fillAndSend(
  task: SiteAutoApplyTask,
  opened: Extract<Opened, { kind: 'form' }>,
  maySend: () => Promise<boolean>,
  sources: SiteTaskSources,
): Promise<AutoApplyResult> {
  const { vacancyId, applicationId, company, letter, resume, url } = task;
  const seen: Seen = { pressed: false, consent: false, refused: false };
  try {
    const questions = atsFormInput(url, allFields(opened.form), opened.facts);
    const draft = draftOf(await sources.saveForm(vacancyId, questions));
    const input = {
      vacancyId,
      employer: company,
      approved: { applicationId, resume },
      letterText: letter,
      draft,
      resumeRequired: true as const,
    };
    const result = await sources.send(opened, input, guarded(seen, sources.submit, maySend));
    // Код из письма или проверка: окно ждёт кандидата на его отклике.
    if (result.kind === 'code' || result.kind === 'captcha') keepForCandidate();
    return resultOf(result, seen);
  } catch {
    return resultOf(null, seen);
  }
}

async function run(
  task: SiteAutoApplyTask,
  maySend: () => Promise<boolean>,
  sources: SiteTaskSources,
): Promise<AutoApplyResult> {
  try {
    const prior = await sources.prior(task.vacancyId);
    // Прежнее нажатие без ответа: второго не будет, проверяет кандидат.
    if (prior) return prior.kind === 'sent' ? notSent('already_applied') : UNKNOWN;
  } catch {
    return notSent('not_started');
  }
  try {
    const address = knownAtsAddress(task.url);
    if (!address) return notSent('form_not_opened');
    const opened = await sources.open(task.vacancyId, address);
    return opened.kind === 'manual'
      ? notSent(manualCode(opened.reason))
      : await fillAndSend(task, opened, maySend, sources);
  } catch {
    return notSent('form_not_opened');
  } finally {
    if (!isCandidateWindow()) await sources.close().catch(() => undefined);
  }
}

/** B922: один автоотклик через форму работодателя — теми же шагами, что по кнопке кандидата. */
export function sendSiteTask(
  task: SiteAutoApplyTask,
  maySend: () => Promise<boolean>,
  sources: SiteTaskSources = SOURCES,
): Promise<AutoApplyResult> {
  return inWindow(async () => {
    // В окне форм кандидат: его форму не закрываем, этот отклик уйдёт позже.
    if (isCandidateWindow()) return notSent('apply_running');
    return run(task, maySend, sources);
  });
}
