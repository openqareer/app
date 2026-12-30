import { HH_RAISE_CLOCK, type HhRaiseOutcome } from '../../../../../shared/b640HhRaise';
import { isHhVpnCheck } from '../../../../../shared/hhVpnCheck';
import { noteHhFailure, noteHhRead } from '../../../connections/hhVpn';
import { invokeDesktopCommand, isTauriEnvironment } from '../../../../services/desktop/desktopBridge';
import { finishBeforeRestart, isRestartPlanned } from '../../../../services/desktop/restartGuard';
import { claimHhRaise, sendHhRaiseResult } from '../../platforms/hh/hhRaiseApi';

/** B699: как часто настольное приложение спрашивает сервер, не пора ли поднять резюме. */
export const HH_RAISE_POLL_MS = 5 * 60 * 1000;

const OUTCOMES: readonly HhRaiseOutcome[] = ['ok', 'captcha', 'logged_out', 'foreign_page', 'too_early', 'vpn_check', 'no_resume', 'no_button', 'error'];

/** Шаги до страницы hh.ru команда приложения не видит: их причину пишем в тот же журнал отсюда. */
async function logRaise(event: 'skipped' | 'failed', reason: unknown): Promise<void> {
  try {
    const { logConnectorDiagnostic } = await import('../../../connections/connectorSession');
    const { desktopFailureCode } = await import('./hhSendModel');
    logConnectorDiagnostic('hh-raise', event, desktopFailureCode(reason));
  } catch {
    // Без записи в журнал исход всё равно уходит на сервер.
  }
}

interface HhRaiseReport {
  readonly outcome: string;
  readonly availableAt?: string;
}

/**
 * Один шаг: взять задание, поднять резюме в окне hh.ru кандидата, отправить исход.
 * `busy` (окно занято откликом) исход не отправляет: задание вернётся по сроку на сервере.
 */
export async function runHhRaiseOnce(): Promise<void> {
  // Начатое поднятие перезапуск ждёт, а новое до него не берём (B987).
  if (!isRestartPlanned()) await finishBeforeRestart(raiseNext());
}

async function raiseNext(): Promise<void> {
  const { task } = await claimHhRaise();
  if (!task) return;
  let outcome: HhRaiseOutcome = 'error';
  let availableAt: string | undefined;
  try {
    // Код окна грузится только под задание, чтобы не утяжелять кабинет.
    const { ensureHhWindow } = await import('./hhWindow');
    const signedOut = (await ensureHhWindow()) === 'signed_out';
    const report = signedOut
      ? ({ outcome: 'logged_out' } as HhRaiseReport)
      : await invokeDesktopCommand<HhRaiseReport>('run_hh_raise', { request: { resumeId: task.resumeId } });
    if (signedOut) await logRaise('failed', 'logged_out');
    if (report?.outcome === 'busy') return await logRaise('skipped', 'busy');
    const reported = report?.outcome as HhRaiseOutcome | undefined;
    if (reported && OUTCOMES.includes(reported)) outcome = reported;
    if (outcome === 'ok') noteHhRead();
    if (outcome === 'too_early' && HH_RAISE_CLOCK.test(report?.availableAt ?? '')) availableAt = report?.availableAt;
  } catch (reason: unknown) {
    // Окно не открылось или сбой команды: исход «error», кандидат увидит «Повторить».
    // Проверка VPN — свой исход (B868).
    if (isHhVpnCheck(reason)) {
      outcome = 'vpn_check';
      noteHhFailure(reason);
    }
    await logRaise('failed', reason);
  }
  await sendHhRaiseResult(task.taskId, outcome, availableAt);
}

let running = false;
let requested = false;

/** Шаг опроса без наложения на идущий; просьба во время шага исполняется сразу после него. */
function step(): void {
  if (running) return;
  running = true;
  requested = false;
  runHhRaiseOnce()
    .catch(() => undefined)
    .finally(() => {
      running = false;
      if (requested) step();
    });
}

/** Кандидат нажал «Повторить» или включил автоподнятие: не ждать очередного опроса. */
export function requestHhRaiseStep(): void {
  if (!isTauriEnvironment()) return;
  requested = true;
  step();
}

/**
 * Опрос раз в 5 минут, только в настольном приложении; в браузере не запускается.
 * Возвращает остановку. Шаги не накладываются друг на друга.
 */
export function startHhRaisePoller(intervalMs: number = HH_RAISE_POLL_MS): () => void {
  if (!isTauriEnvironment()) return () => undefined;
  step();
  const timer = setInterval(step, intervalMs);
  return () => clearInterval(timer);
}
