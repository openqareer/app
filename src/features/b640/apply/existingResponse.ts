import { useEffect } from 'react';
import { ALREADY_APPLIED_EVENT } from '../../coach/apiClient';
import type { ApplicationView } from '../../applications/applicationsApi';
import { buildNodePath } from '../routes';
import { appliedOn } from '../vacancies/vacancyLinks';
import { forgetApply } from './applyIntent';

/**
 * Отклик по этой вакансии уже отправлен: экран письма не открывается, чей бы адрес ни пришёл —
 * вакансии, черновика-дубля или самого отправленного отклика.
 */
export function existingResponseId(
  responseId: string,
  applications: readonly ApplicationView[],
): string | null {
  const own = applications.find((application) => application.id === responseId);
  if (own && appliedOn(own)) return own.id;
  const vacancyId = own ? own.clusterId : responseId;
  if (!vacancyId) return null;
  const sent = applications.find(
    (application) => application.clusterId === vacancyId && appliedOn(application),
  );
  return sent?.id ?? null;
}

function openSent(responseId: string, existing: string): void {
  forgetApply(responseId);
  window.history.replaceState(
    window.history.state,
    '',
    buildNodePath('o01c', { responseId: existing }),
  );
  window.dispatchEvent(new PopStateEvent('popstate'));
}

/** Дубль узнал сервер (другой id, то же объявление): открывается отправленный отклик. */
export function useSentElsewhere(responseId: string): void {
  useEffect(() => {
    const open = (event: Event): void => {
      const sentId = (event as CustomEvent<string>).detail;
      if (sentId !== responseId) openSent(responseId, sentId);
    };
    window.addEventListener(ALREADY_APPLIED_EVENT, open);
    return () => window.removeEventListener(ALREADY_APPLIED_EVENT, open);
  }, [responseId]);
}

/**
 * B801: «Откликнуться» у вакансии с отправленным откликом открывает этот отклик. Запись истории
 * заменяется: «Назад» сюда не возвращает. Экран письма до ухода остаётся в ожидании.
 */
export async function openExistingFirst(
  responseId: string,
  applications: readonly ApplicationView[],
  signal: AbortSignal,
): Promise<readonly ApplicationView[]> {
  const existing = existingResponseId(responseId, applications);
  if (!existing || signal.aborted) return applications;
  openSent(responseId, existing);
  return new Promise(() => undefined);
}
