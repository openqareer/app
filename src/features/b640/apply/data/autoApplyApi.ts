import type { AutoApplyClaim, AutoApplyResult } from '../../../../../shared/autoApply';
import { apiFetch, readDataObject } from '../../../coach/apiClient';

const BASE = '/api/v1/candidate/b640/auto-apply';

/** B922: следующий автоотклик, который пора отправить; `task: null` — пока отправлять нечего. */
export async function claimAutoApply(): Promise<AutoApplyClaim> {
  return readDataObject<AutoApplyClaim>(await apiFetch(`${BASE}/claim`, { method: 'POST' }));
}

export async function sendAutoApplyResult(taskId: string, result: AutoApplyResult): Promise<void> {
  const response = await apiFetch(`${BASE}/${encodeURIComponent(taskId)}/result`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(result),
  });
  await readDataObject<{ recorded: boolean }>(response);
}
