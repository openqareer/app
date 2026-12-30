import { apiFetch, readData } from './apiClient';
import type { CandidateDecisionProfile, WorkRight } from '../../../shared/workPreferences';

/** Профиль ограничений на сервере (B384): жёсткие фильтры подборки считает сервер. */
export async function getDecisionProfile(
  signal?: AbortSignal,
): Promise<CandidateDecisionProfile | null> {
  const response = await apiFetch('/api/v1/candidate/decision-profile', signal ? { signal } : {});
  return readData<CandidateDecisionProfile | null>(response);
}

export async function putDecisionProfile(
  profile: CandidateDecisionProfile,
  /** Право на работу пишется, только когда его правил сам кандидат: чужая копия не должна вернуть стёртый факт (B788). */
  editedWorkRights?: readonly WorkRight[],
  signal?: AbortSignal,
): Promise<void> {
  const { updatedAt: _updatedAt, workRights: _workRights, ...body } = profile;
  const response = await apiFetch('/api/v1/candidate/decision-profile', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(editedWorkRights ? { ...body, workRights: editedWorkRights } : body),
    ...(signal ? { signal } : {}),
  });
  if (!response.ok) throw new Error('decision profile was not saved');
}
