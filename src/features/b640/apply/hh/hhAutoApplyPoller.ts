import { finishBeforeRestart, isRestartPlanned } from '../../../../services/desktop/restartGuard';
import type {
  AutoApplyCheckResult,
  AutoApplyCheckTask,
  AutoApplyPlatform,
  AutoApplyReport,
  AutoApplyResult,
  AutoApplyTask,
  HhAutoApplyTask,
  LinkedinAutoApplyTask,
  SiteAutoApplyTask,
} from '../../../../../shared/autoApply';
import { HH_APPLY_OUTCOMES, type HhResumeSummary } from '../../../../../shared/hhCandidateSession';
import { invokeDesktopCommand, isTauriEnvironment } from '../../../../services/desktop/desktopBridge';
import { CoachApiError } from '../../../coach/apiClient';
import { logConnectorDiagnostic } from '../../../connections/connectorSession';
import {
  claimAutoApply,
  claimAutoCheck,
  mayAutoApply,
  sendAutoApplyResult,
  sendAutoCheck,
} from '../data/autoApplyApi';
import type { HhAutoReport } from './hhAutoApplyTask';
import { withHhWindow } from './hhWindowTurn';

/** B922: шаг после отклика или занятого окна. Паузу между откликами держит сервер. */
export const AUTO_APPLY_STEP_MS = 60_000;
export const AUTO_APPLY_IDLE_MS = 10 * 60_000;
/** Сеть или сервер не ответили. */
export const AUTO_APPLY_ERROR_MS = 2 * 60_000;
/** Разрешение сервера живёт столько: Mac мог уснуть, пока ответ шёл. */
export const AUTO_APPLY_PERMIT_MS = 60_000;
/** Кандидату автоотклики не включены. */
export const AUTO_APPLY_OFF_MS = 60 * 60_000;

const RESULT_KEY = 'openqareer.auto-apply.result';
const FAILURE_CODE = /^[a-z][a-z0-9_]{0,63}$/u;
/** Исхода не видно — отклик мог уйти: сервер не повторит его и покажет кандидату. */
const UNKNOWN: AutoApplyResult = { outcome: 'failed', failureCode: 'no_confirmation' };

/** Площадки, на которые эта версия приложения отправляет сама. */
const PLATFORMS: readonly AutoApplyPlatform[] = ['hh', 'linkedin', 'site'];

/** Что приложение делает в окнах площадок; подменяется в тестах. */
export interface HhAutoApplyDriver {
  /** Свободно ли окно hh.ru: идущий отклик и входящего человека не перебивать. */
  free(): Promise<boolean>;
  /** `maySend` спрашивает сервер ещё раз, когда форма уже заполнена. */
  send(task: HhAutoApplyTask, maySend: () => Promise<boolean>): Promise<HhAutoReport>;
  sendLinkedin(task: LinkedinAutoApplyTask, maySend: () => Promise<boolean>): Promise<AutoApplyResult>;
  sendSite(task: SiteAutoApplyTask, maySend: () => Promise<boolean>): Promise<AutoApplyResult>;
  /** B982: перечитать резюме hh.ru перед откликом; `false` — не прочиталось, отклик ждёт. */
  reread(resume: HhResumeSummary): Promise<boolean>;
  /** Есть ли отклик на площадке: только чтение. */
  check(task: AutoApplyCheckTask): Promise<AutoApplyCheckResult>;
}

const windowDriver: HhAutoApplyDriver = {
  async free() {
    return (await invokeDesktopCommand<boolean>('hh_chat_window_free', {})) === true;
  },
  async send(task, maySend) {
    // Код окна грузится только под задание. Отклик уходит той же командой, что и по нажатию.
    const { sendHhTask } = await import('./hhAutoApplyTask');
    return sendHhTask(task, maySend);
  },
  async sendLinkedin(task, maySend) {
    const { sendLinkedinTask } = await import('../linkedin/easyApplyAutoTask');
    return sendLinkedinTask(task, maySend);
  },
  async sendSite(task, maySend) {
    const { sendSiteTask } = await import('../ats/atsAutoTask');
    return sendSiteTask(task, maySend);
  },
  async reread(resume) {
    const { rereadForAutoApply } = await import('./hhCheckedRead');
    return rereadForAutoApply(resume);
  },
  async check(task) {
    const { checkAutoApply } = await import('../autoApplyCheck');
    return checkAutoApply(task);
  },
};

interface StoredResult {
  readonly taskId: string;
  readonly result: AutoApplyReport;
}

/** Исход лежит на диске, пока сервер его не принял: перезапуск приложения его не теряет. */
function readStored(): StoredResult | null {
  try {
    const stored = JSON.parse(localStorage.getItem(RESULT_KEY) ?? 'null') as StoredResult | null;
    return stored && typeof stored.taskId === 'string' && stored.result ? stored : null;
  } catch {
    return null;
  }
}

function writeStored(stored: StoredResult | null): void {
  try {
    if (stored) localStorage.setItem(RESULT_KEY, JSON.stringify(stored));
    else localStorage.removeItem(RESULT_KEY);
  } catch {
    // Диск недоступен: сервер сам закроет задание как неподтверждённое и не повторит его.
  }
}

/** Досылать нечего: задание закрыто, чужое, не включено или исход сервер не примет никогда. */
const FINAL_REFUSALS: ReadonlySet<string> = new Set([
  'auto_apply_task_closed',
  'invalid_auto_apply_result',
  'route_not_found',
]);

const codeOf = (error: unknown): string | null => (error instanceof CoachApiError ? error.code : null);

async function deliver(stored: StoredResult): Promise<void> {
  try {
    await sendAutoApplyResult(stored.taskId, stored.result);
  } catch (error: unknown) {
    if (!FINAL_REFUSALS.has(codeOf(error) ?? '')) throw error;
  }
  writeStored(null);
}

function resultOf(report: HhAutoReport | null): AutoApplyResult {
  if (!report || !HH_APPLY_OUTCOMES.includes(report.outcome)) return UNKNOWN;
  const code = report.failureCode ?? '';
  const isKnown = FAILURE_CODE.test(code);
  if (report.outcome !== 'failed') return { outcome: report.outcome, ...(isKnown ? { failureCode: code } : {}) };
  if (!isKnown) return UNKNOWN;
  return { outcome: 'failed', failureCode: code, ...(report.submitted === false ? { submitted: false } : {}) };
}

/** Сбой команды: «hh_window_not_loaded: …» → код; остальное кандидату и серверу не нужно. */
function thrownResult(error: unknown): AutoApplyResult {
  const raw = error instanceof Error ? error.message : String(error ?? '');
  const code = raw.split(':')[0]!.trim();
  return { outcome: 'failed', failureCode: FAILURE_CODE.test(code) ? code : 'desktop_failed' };
}

function sendTask(driver: HhAutoApplyDriver, task: AutoApplyTask, claimId: string | undefined): Promise<AutoApplyResult> {
  const maySend = async () => {
    if (claimId === undefined) return false;
    const askedAt = Date.now();
    return (await mayAutoApply(task.taskId, claimId)) && Date.now() - askedAt < AUTO_APPLY_PERMIT_MS;
  };
  if (task.platform === 'hh') return driver.send(task, maySend).then(resultOf, thrownResult);
  // Отправка в LinkedIn и в форму сама различает «не дошло» и «неизвестно»; её сбой — неизвестность.
  const sent = task.platform === 'site' ? driver.sendSite(task, maySend) : driver.sendLinkedin(task, maySend);
  return sent.catch(() => UNKNOWN);
}

function untilNext(nextCheckAt: string | null): number {
  const wait = nextCheckAt ? Date.parse(nextCheckAt) - Date.now() : AUTO_APPLY_IDLE_MS;
  return Number.isFinite(wait) ? Math.min(Math.max(wait, AUTO_APPLY_STEP_MS), AUTO_APPLY_IDLE_MS) : AUTO_APPLY_IDLE_MS;
}

/** Отправлять сейчас нечего: проверяем неясный отклик, если сервер говорит, что пора. */
async function checkNext(driver: HhAutoApplyDriver): Promise<boolean> {
  const check = await claimAutoCheck();
  if (!check) return false;
  const result = await driver.check(check).catch((): AutoApplyCheckResult => ({ seen: 'unclear', failureCode: 'look_failed' }));
  logConnectorDiagnostic(`${check.platform}-auto-check`, result.seen, result.failureCode ?? 'ok');
  // Ответ не дошёл: сервер эту попытку уже посчитал и спросит снова.
  await sendAutoCheck(check.taskId, { ...result, checkId: check.checkId });
  return true;
}

async function rereadStale(driver: HhAutoApplyDriver, resume: HhResumeSummary): Promise<boolean> {
  const isRead = await driver.reread(resume).catch(() => false);
  logConnectorDiagnostic('hh-auto-reread', isRead ? 'read' : 'failed', 'ok');
  return isRead;
}

async function sendNext(driver: HhAutoApplyDriver): Promise<number> {
  // Задание берётся, только когда окно уже наше: взятое не ждёт в очереди к окну.
  if (!(await driver.free())) return AUTO_APPLY_STEP_MS;
  const { task, claimId, nextCheckAt, staleHhResume } = await claimAutoApply(PLATFORMS);
  if (!task && staleHhResume && (await rereadStale(driver, staleHhResume))) return AUTO_APPLY_STEP_MS;
  if (!task) return (await checkNext(driver)) ? AUTO_APPLY_STEP_MS : untilNext(nextCheckAt);
  const result = await sendTask(driver, task, claimId);
  const stored = { taskId: task.taskId, result: claimId ? { ...result, claimId } : result };
  writeStored(stored);
  logConnectorDiagnostic(`${task.platform}-auto-apply`, result.outcome, result.failureCode ?? 'ok');
  await deliver(stored);
  if (staleHhResume) await rereadStale(driver, staleHhResume);
  return AUTO_APPLY_STEP_MS;
}

/**
 * Один шаг: дослать прежний исход, взять у сервера следующий отклик, отправить его и вернуть исход.
 * Отвечает, через сколько спросить снова. Непринятый исход до нового задания не пропускает.
 */
export async function runHhAutoApplyOnce(driver: HhAutoApplyDriver = windowDriver): Promise<number> {
  const stored = readStored();
  if (stored) await deliver(stored);
  try {
    // Начатый отклик перезапуск ждёт, а новый до него не берём (B987).
    return await withHhWindow(() =>
      isRestartPlanned() ? Promise.resolve(AUTO_APPLY_STEP_MS) : finishBeforeRestart(sendNext(driver)),
    );
  } catch (error: unknown) {
    if (codeOf(error) === 'route_not_found') return AUTO_APPLY_OFF_MS;
    throw error;
  }
}

/** Опрос только в настольном приложении; возвращает остановку. Шаги идут друг за другом. */
export function startHhAutoApplyPoller(driver: HhAutoApplyDriver = windowDriver): () => void {
  if (!isTauriEnvironment()) return () => undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let stopped = false;
  const plan = (delayMs: number) => {
    if (!stopped) timer = setTimeout(step, delayMs);
  };
  const step = () => {
    runHhAutoApplyOnce(driver).then(plan, () => plan(AUTO_APPLY_ERROR_MS));
  };
  // Первый шаг — после входа и открытия кабинета.
  plan(AUTO_APPLY_STEP_MS);
  return () => {
    stopped = true;
    clearTimeout(timer);
  };
}
