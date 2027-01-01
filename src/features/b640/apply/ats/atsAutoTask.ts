import { knownAtsAddress } from '../../../../../shared/atsForm';
import {
  FORM_ANSWERS_NEEDED,
  SITE_NOT_OPENED,
  type AutoApplyResult,
  type SiteAutoApplyTask,
} from '../../../../../shared/autoApply';
import type { ManualApplyReason } from '../../../../../shared/manualApply';
import { saveAtsForm } from '../data/questionnaireApi';
import * as desktop from './atsDesktop';
import type { AtsReceipt } from './atsFormTypes';
import { contactDraft } from './atsContactDraft';
import { atsFormInput } from './atsQuestions';
import {
  allFields,
  isSiteUnopened,
  type AtsForm,
  type AtsManual,
  type AtsRunDeps,
  type AtsRunResult,
} from './atsRun';
import {
  ATS_DEPS,
  inWindow,
  isAnswersUnread,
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
  readonly next: typeof desktop.nextAtsStep;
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
  next: desktop.nextAtsStep,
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
  /** Первая страница уже ушла на сайт: ту же форму приложение само второй раз не начинает. */
  turned: boolean;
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
 * Каждая страница, её «Далее» и отправка спрашивают разрешение сервера. Обязательную галочку об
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
      nextAtsStep: async (...request) => {
        await allowed();
        seen.turned = true;
        return sources.next(...request);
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

function manualResult({ reason, consent, closed }: AtsManual): AutoApplyResult {
  if (closed) return notSent('vacancy_closed');
  return notSent(consent ? 'consent_required' : (MANUAL_CODES[reason] ?? 'form_unknown'));
}

/** `null` — шаги прервались: что случилось до этого, видно по `seen`. */
function resultOf(result: AtsRunResult | null, seen: Seen): AutoApplyResult {
  // Та же форма вернулась с ошибкой в заполненных полях: сайт отклик не принял.
  if (result?.kind === 'refused') return notSent('form_rejected');
  if (seen.pressed) return result?.kind === 'sent' ? { outcome: 'sent' } : UNKNOWN;
  if (seen.refused) return notSent(seen.turned ? 'form_not_filled' : 'not_started');
  // Начатую форму приложение второй раз не заполняет: её вопросы остаются кандидату.
  if (result?.kind === 'ask')
    return notSent(
      result.waitsForAnswers && !seen.turned ? FORM_ANSWERS_NEEDED : 'questionnaire_required',
    );
  return result?.kind === 'manual' ? manualResult(result) : notSent('form_not_filled');
}

const hasGrown = (opened: AtsForm, asked: AtsForm): boolean => {
  const known = new Set(allFields(opened).map(({ key }) => key));
  return allFields(asked).some(({ key }) => !known.has(key));
};

async function fillAndSend(
  task: SiteAutoApplyTask,
  opened: Extract<Opened, { kind: 'form' }>,
  maySend: () => Promise<boolean>,
  sources: SiteTaskSources,
): Promise<AutoApplyResult> {
  const { vacancyId, applicationId, company, letter, resume, url } = task;
  const seen: Seen = { pressed: false, refused: false, turned: false };
  try {
    // Вопросы формы кандидат увидит в «Анкете», если отклик останется ему.
    const save = (form: AtsForm) =>
      sources.saveForm(vacancyId, atsFormInput(url, allFields(form), opened.facts));
    await save(opened.form);
    const input = {
      vacancyId,
      employer: company,
      approved: { applicationId, resume },
      letterText: letter,
      draft: contactDraft(allFields(opened.form), opened.facts),
      automatic: true as const,
      ...(task.isLetterFactual ? { isLetterFactual: true as const } : {}),
    };
    const result = await sources.send(opened, input, guarded(seen, sources, maySend));
    // Спросила следующая страница или эта после заполнения: вопросы встают в «Анкету» к прежним.
    if (result.kind === 'ask' && (seen.turned || hasGrown(opened.form, result.form)))
      await save(result.form).catch(() => undefined);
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
    const opened = await sources.open(task.vacancyId, address, task.company, true);
    return opened.kind === 'manual'
      ? manualResult(opened)
      : await fillAndSend(task, opened, maySend, sources);
  } catch (reason) {
    if (isAnswersUnread(reason)) return notSent('not_started');
    if (!isSiteUnopened(reason)) return notSent('form_not_opened');
    // Нет сети у самого компьютера: сайт ни при чём, этот отклик уйдёт позже.
    return notSent(navigator.onLine === false ? 'not_started' : SITE_NOT_OPENED);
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
