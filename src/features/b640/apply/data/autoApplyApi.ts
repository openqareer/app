import {
  AUTO_APPLY_PROTOCOL,
  type AutoApplyCheckReport,
  type AutoApplyCheckTask,
  type AutoApplyClaim,
  type AutoApplyPlatform,
  type AutoApplyReport,
} from '../../../../../shared/autoApply';
import { apiFetch, CoachApiError, readDataObject } from '../../../coach/apiClient';

const BASE = '/api/v1/candidate/b640/auto-apply';

/**
 * B922: следующий автоотклик, который пора отправить; `task: null` — пока отправлять нечего.
 * `platforms` — что умеет эта версия приложения: другого сервер ей не даёт.
 */
export async function claimAutoApply(platforms: readonly AutoApplyPlatform[]): Promise<AutoApplyClaim> {
  try {
    return await postClaim(platforms);
  } catch (error: unknown) {
    // Сервер откатили на версию без форм работодателей: остальные отклики из-за этого не встают.
    const isOldServer = error instanceof CoachApiError && error.code === 'invalid_auto_apply_claim';
    if (!isOldServer || !platforms.includes('site')) throw error;
    return postClaim(platforms.filter((platform) => platform !== 'site'));
  }
}

async function postClaim(platforms: readonly AutoApplyPlatform[]): Promise<AutoApplyClaim> {
  const response = await apiFetch(`${BASE}/claim`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ platforms, protocol: AUTO_APPLY_PROTOCOL }),
  });
  return readDataObject<AutoApplyClaim>(response);
}

const postTask = (taskId: string, action: 'check' | 'result', body: unknown): Promise<Response> =>
  apiFetch(`${BASE}/${encodeURIComponent(taskId)}/${action}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

/** Последний вопрос перед отправкой: кандидат мог остановить автоотклики, пока форма заполнялась. */
export async function mayAutoApply(taskId: string, claimId: string): Promise<boolean> {
  const { send } = await readDataObject<{ send: boolean }>(await postTask(taskId, 'check', { claimId }));
  return send === true;
}

export async function sendAutoApplyResult(taskId: string, report: AutoApplyReport): Promise<void> {
  await readDataObject<{ recorded: boolean }>(await postTask(taskId, 'result', report));
}

const postCheck = (path: string, body: unknown): Promise<Response> =>
  apiFetch(`${BASE}/checks/${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

/** Неясный отклик, который пора проверить чтением; сервер без проверок отвечает `null`. */
export async function claimAutoCheck(): Promise<AutoApplyCheckTask | null> {
  try {
    return (await readDataObject<{ check: AutoApplyCheckTask | null }>(await postCheck('claim', {}))).check;
  } catch (error: unknown) {
    if (isCode(error, 'route_not_found')) return null;
    throw error;
  }
}

export async function sendAutoCheck(taskId: string, report: AutoApplyCheckReport): Promise<void> {
  await readDataObject<{ recorded: boolean }>(await postCheck(`${encodeURIComponent(taskId)}/result`, report));
}

/** Кандидат прочитал, что отклик не подтвердился. */
export async function markAutoCheckSeen(taskId: string): Promise<void> {
  await readDataObject<{ recorded: boolean }>(await postCheck(`${encodeURIComponent(taskId)}/seen`, {}));
}

const isCode = (error: unknown, code: string): boolean => error instanceof CoachApiError && error.code === code;

const postTaken = (path: string, body: unknown): Promise<Response> =>
  apiFetch(`${BASE}/${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

/**
 * Кандидат отправляет форму сам: автоотклик на эту вакансию снимается до нажатия. `sent` — он
 * уже ушёл, `unknown` — мог уйти, в том числе с другого компьютера: повтор — только с `isRepeat`, по слову кандидата.
 * Ошибка — нажимать нельзя. Без автооткликов снимать нечего.
 */
export async function takeFromAutoApply(
  vacancyId: string,
  isRepeat = false,
  platform?: 'linkedin',
): Promise<'taken' | 'sent' | 'unknown'> {
  try {
    const body = { vacancyId, ...(isRepeat ? { repeat: true } : {}), ...(platform ? { platform } : {}) };
    await readDataObject<{ taken: boolean }>(await postTaken('taken', body));
  } catch (error: unknown) {
    if (isCode(error, 'auto_apply_sent')) return 'sent';
    if (isCode(error, 'auto_apply_unconfirmed')) return 'unknown';
    if (!isCode(error, 'route_not_found')) throw error;
  }
  return 'taken';
}

/**
 * `running` — приложение само отправляет эту вакансию прямо сейчас, `unknown` — автоотклик мог уйти:
 * повтор — только с `isRepeat`, по слову кандидата.
 */
export async function takeLinkedinByHand(
  vacancyId: string,
  isRepeat: boolean,
): Promise<'taken' | 'running' | 'unknown'> {
  try {
    const taken = await takeFromAutoApply(vacancyId, isRepeat, 'linkedin');
    // Прежний отклик LinkedIn покажет сам и второй не примет.
    return taken === 'unknown' ? 'unknown' : 'taken';
  } catch (error: unknown) {
    if (isCode(error, 'auto_apply_running')) return 'running';
    throw error;
  }
}

/** Исход своей отправки. Не дошёл до сервера — там остаётся «мог уйти», и повтор спросит кандидата. */
export async function settleByHand(vacancyId: string, isSent: boolean): Promise<void> {
  await postTaken('taken/result', { vacancyId, sent: isSent }).catch(() => undefined);
}
