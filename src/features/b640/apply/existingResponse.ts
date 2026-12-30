import { useEffect } from 'react';
import { t } from '../../../../shared/i18n/t';
import { ALREADY_APPLIED_EVENT } from '../../coach/apiClient';
import type { ApplicationView } from '../../applications/applicationsApi';
import { buildNodePath } from '../routes';
import { appliedOn } from '../vacancies/vacancyLinks';
import { forgetApply } from './applyIntent';
import { parseStep } from './model/applyModel';

/**
 * Отклик по этой вакансии уже отправлен: экран письма не открывается, чей бы адрес ни пришёл —
 * вакансии, черновика-дубля или самого отправленного отклика.
 */
export function existingResponseId(
  responseId: string,
  applications: readonly ApplicationView[],
  search = '',
): string | null {
  const own = applications.find((application) => application.id === responseId);
  // Отказ и «Поправить резюме»: шаг «Резюме» открывается, отправить с него нельзя (`sentNote`).
  if (own?.stage === 'rejected' && parseStep(search) === 'resume') return null;
  if (own && appliedOn(own)) return own.id;
  const vacancyId = own ? own.clusterId : responseId;
  if (!vacancyId) return null;
  const sent = applications.find(
    (application) => application.clusterId === vacancyId && appliedOn(application),
  );
  return sent?.id ?? null;
}

/** Почему с открытого экрана отправленного отклика нельзя отправить ещё раз. */
export function sentNote(application: ApplicationView | null): string | undefined {
  return application && appliedOn(application) ? t('Отклик уже отправлен.') : undefined;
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
  const existing = existingResponseId(responseId, applications, window.location.search);
  if (!existing || signal.aborted) return applications;
  openSent(responseId, existing);
  return new Promise(() => undefined);
}
