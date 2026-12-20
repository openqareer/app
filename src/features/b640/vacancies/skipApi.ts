import { t } from '../../../../shared/i18n/t';
import type { SkipReasonId } from '../../../../shared/skipReasons';
import { createVacancySkip } from '../../applications/applicationsApi';
import { apiFetch } from '../../coach/apiClient';

/** Причины окна «Не подходит» из макета и их запись на сервере. */
export const HIDE_REASONS: ReadonlyArray<{ readonly id: SkipReasonId; readonly label: string }> = [
  { id: 'role-family', label: t('Не та роль') },
  { id: 'company', label: t('Не та компания или отрасль') },
  { id: 'comp-below', label: t('Зарплата ниже ожиданий') },
  { id: 'geo-format', label: t('Не подходят условия') },
  { id: 'stale', label: t('Неактуально или дубль') },
];

export async function hideVacancy(clusterId: string, reasonId: SkipReasonId): Promise<void> {
  await createVacancySkip({ clusterId, reasonId, origin: 'vacancy_card' });
}

/** Отмена скрытия: вакансия возвращается в подборку. */
export async function unhideVacancy(clusterId: string): Promise<void> {
  const response = await apiFetch(
    `/api/v1/candidate/vacancy-skips/${encodeURIComponent(clusterId)}`,
    { method: 'DELETE' },
  );
  if (!response.ok) throw new Error(t('Не удалось вернуть вакансию'));
}
