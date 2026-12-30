import { apiFetch, throwApiError } from '../../coach/apiClient';

/** Переводы фактов профиля на язык письма; переводится только то, что написано на другом. */
export async function readFactTranslations(
  ids: readonly string[],
  language: 'ru' | 'en',
  signal?: AbortSignal,
): Promise<Readonly<Record<string, string>>> {
  const response = await apiFetch('/api/v1/candidate/memory/translations', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ids, language }),
    signal,
  });
  if (!response.ok) await throwApiError(response);
  const envelope = (await response.json()) as { data?: { translations?: Record<string, string> } };
  return envelope.data?.translations ?? {};
}
