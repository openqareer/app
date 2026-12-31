import { t } from '../../../../shared/i18n/t';
import { companyLookupKey } from '../../vacancies/vacancyScreenCollections';
import { buildNodePath } from '../routes';

/** Подпись строки, у вакансии которой источник не назвал компанию. */
export const NO_COMPANY = t('Компания не указана');

/**
 * Путь карточки компании v10b; `null` — компании нет (пустое имя или одни знаки):
 * ссылку не строим, `buildNodePath` без `companyId` бросает и роняет весь раздел.
 * `vacancyId` — вакансия, с которой переходят: страница компании покажет её, даже если
 * подборка её не взяла (прод 31.12, Endava).
 */
export function companyNodePath(
  name: string | null | undefined,
  vacancyId?: string,
): string | null {
  const key = companyLookupKey(name ?? '');
  if (!key) return null;
  const path = buildNodePath('v10b', { companyId: key });
  return vacancyId ? `${path}?${new URLSearchParams({ vacancy: vacancyId }).toString()}` : path;
}
