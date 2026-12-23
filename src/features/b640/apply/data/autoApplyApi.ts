import {
  AUTO_APPLY_PROTOCOL,
  type AutoApplyClaim,
  type AutoApplyPlatform,
  type AutoApplyReport,
} from '../../../../../shared/autoApply';
import { apiFetch, readDataObject } from '../../../coach/apiClient';

const BASE = '/api/v1/candidate/b640/auto-apply';

/**
 * B922: следующий автоотклик, который пора отправить; `task: null` — пока отправлять нечего.
 * `platforms` — что умеет эта версия приложения: другого сервер ей не даёт.
 */
export async function claimAutoApply(platforms: readonly AutoApplyPlatform[]): Promise<AutoApplyClaim> {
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
