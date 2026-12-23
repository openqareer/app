import { knownAtsAddress } from '../../../../../shared/atsForm';
import type { AutoApplyResult, SiteAutoApplyTask } from '../../../../../shared/autoApply';
import type { ManualApplyReason } from '../../../../../shared/manualApply';
import { saveAtsForm } from '../data/questionnaireApi';
import type { AnswerDraft } from '../model/formModel';
import * as desktop from './atsDesktop';
import type { AtsReceipt } from './atsFormTypes';
import { identityFact, identityOf } from './atsIdentity';
import { atsFormInput, questionIdOf } from './atsQuestions';
import { allFields, type AtsManual, type AtsRunDeps, type AtsRunResult } from './atsRun';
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
  /** Ещё один взгляд на то же окно после нажатия; ничего не нажимает. */
  readonly outcome: typeof desktop.readAtsOutcome;
  readonly pause: (ms: number) => Promise<unknown>;
  readonly close: () => Promise<unknown>;
}

const SOURCES: SiteTaskSources = {
  prior: priorAttempt,
  open: readFormAt,
  saveForm: saveAtsForm,
  send: sendSession,
  submit: desktop.submitAtsForm,
  outcome: desktop.readAtsOutcome,
  pause: (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
  close: desktop.closeAtsForm,
};

/** Позже форму работодателя проверить негде: окно ждёт благодарности или ошибки ещё две минуты. */
const OUTCOME_POLL_MS = 5_000;
export const OUTCOME_LOOKS = 24;

/** Нажатие было, подтверждения нет: второй раз отклик сам не уходит. */
const UNKNOWN: AutoApplyResult = { outcome: 'failed', failureCode: 'no_confirmation' };
/** До нажатия кнопки отправки не дошло. */
const notSent = (failureCode: string): AutoApplyResult => ({
  outcome: 'failed',
  failureCode,
  submitted: false,
});

const MANUAL_CODES: Partial<Record<ManualApplyReason, string>> = {
  captcha: 'form_captcha',
  account_required: 'form_account_required',
};

/** Что случилось на пути к кнопке: по этому, а не по догадке, отличаем «не ушёл» от «неизвестно». */
interface Seen {
  pressed: boolean;
  refused: boolean;
}

/** Приложение само видело, что кнопка не нажата; «уже отправлено» — это прежнее нажатие. */
const isUnpressed = ({ outcome, reason, pressedAtMs }: AtsReceipt): boolean =>
  pressedAtMs === null &&
  (outcome === 'not_submitted' || outcome === 'captcha') &&
  reason !== 'already_submitted';

/** Сайт промолчал сразу после нажатия: смотрим в то же окно, пока он не ответит. */
async function waitForAnswer(
  vacancyId: string,
  receipt: AtsReceipt | null,
  { outcome, pause }: SiteTaskSources,
): Promise<AtsReceipt | null> {
  if (receipt?.outcome !== 'unconfirmed' || receipt.pressedAtMs === null) return receipt;
  for (let look = 0; look < OUTCOME_LOOKS; look += 1) {
    await pause(OUTCOME_POLL_MS);
    const seen = await outcome(vacancyId).catch(() => null);
    if (!seen) return receipt;
    // Ошибка, найденная позже, не доказывает, что отклик не ушёл: исход остаётся неизвестным.
    if (seen.outcome === 'rejected') return receipt;
    if (seen.outcome !== 'unconfirmed') return { ...seen, pressedAtMs: receipt.pressedAtMs };
  }
  return receipt;
}

/**
 * Без нажатия кандидата форма уходит только простая, в одну страницу. Обязательную галочку об
 * обработке данных ставит поручение кандидата, и запись о ней есть до нажатия.
 */
function guarded(
  seen: Seen,
  sources: SiteTaskSources,
  maySend: () => Promise<boolean>,
): AtsRunDeps {
  const { journal } = ATS_DEPS;
  const allowed = async (): Promise<void> => {
    if (await maySend().catch(() => false)) return;
    seen.refused = true;
    throw new Error('auto_apply_refused');
  };
  return {
    ...ATS_DEPS,
    journal: {
      record: async (entry) => {
        try {
          await journal.record(entry);
        } catch (error) {
          // Без записи о согласии кнопка не нажимается: этот же отклик уйдёт позже.
          seen.refused = true;
          throw error;
        }
      },
      result: (id, result) => journal.result(id, seen.pressed ? result : 'failed'),
    },
    desktop: {
      ...ATS_DEPS.desktop,
      nextAtsStep: async () => {
        throw new Error('form_many_pages');
      },
      // Многие формы забирают файл, как только он выбран: разрешение нужно уже для заполнения.
      fillAtsForm: async (...request) => {
        await allowed();
        return ATS_DEPS.desktop.fillAtsForm(...request);
      },
      submitAtsForm: async (...request) => {
        await allowed();
        // Ответ потерян или команда упала — нажатие могло быть.
        seen.pressed = true;
        const receipt = await waitForAnswer(request[0], await sources.submit(...request), sources);
        seen.pressed = !receipt || !isUnpressed(receipt);
        return receipt;
      },
    },
  };
}

const manualResult = ({ reason, consent }: AtsManual): AutoApplyResult =>
  notSent(consent ? 'consent_required' : (MANUAL_CODES[reason] ?? 'form_unknown'));

/** `null` — шаги прервались: что случилось до этого, видно по `seen`. */
function resultOf(result: AtsRunResult | null, seen: Seen): AutoApplyResult {
  // Та же форма вернулась с ошибкой в заполненных полях: сайт отклик не принял.
  if (result?.kind === 'refused') return notSent('form_rejected');
  if (seen.pressed) return result?.kind === 'sent' ? { outcome: 'sent' } : UNKNOWN;
  if (seen.refused) return notSent('not_started');
  if (result?.kind === 'ask') return notSent('questionnaire_required');
  return result?.kind === 'manual' ? manualResult(result) : notSent('form_not_filled');
}

/** Сами подставляются только контакты; на остальное отвечает кандидат. */
const CONTACTS: ReadonlySet<ReturnType<typeof identityFact>> = new Set([
  'fullName',
  'firstName',
  'lastName',
  'email',
  'phone',
  'city',
]);

function contactDraft({ form, facts }: Extract<Opened, { kind: 'form' }>): AnswerDraft {
  const fields = allFields(form);
  return Object.fromEntries(
    fields.flatMap((field) => {
      const value = CONTACTS.has(identityFact(field, fields))
        ? identityOf(field, fields, facts)
        : undefined;
      return value ? [[questionIdOf(field), value]] : [];
    }),
  );
}

async function fillAndSend(
  task: SiteAutoApplyTask,
  opened: Extract<Opened, { kind: 'form' }>,
  maySend: () => Promise<boolean>,
  sources: SiteTaskSources,
): Promise<AutoApplyResult> {
  const { vacancyId, applicationId, company, letter, resume, url } = task;
  const seen: Seen = { pressed: false, refused: false };
  try {
    // Вопросы формы кандидат увидит в «Анкете», если отклик останется ему.
    await sources.saveForm(vacancyId, atsFormInput(url, allFields(opened.form), opened.facts));
    const input = {
      vacancyId,
      employer: company,
      approved: { applicationId, resume },
      letterText: letter,
      draft: contactDraft(opened),
      automatic: true as const,
    };
    const result = await sources.send(opened, input, guarded(seen, sources, maySend));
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
    const opened = await sources.open(task.vacancyId, address, task.company);
    return opened.kind === 'manual'
      ? manualResult(opened)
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
