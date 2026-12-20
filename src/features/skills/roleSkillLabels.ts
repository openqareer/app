import { t } from '../../../shared/i18n/t';

/**
 * Названия служебных кодов проверки навыков (B565): коды не показываются кандидату.
 * Функции, а не строки: модуль может загрузиться раньше словаря.
 */
const SUGGESTION_DOMAIN_LABELS: Readonly<Record<string, () => string>> = {
  responsibility: () => t('Ответственность'),
  outcome: () => t('Результат'),
  skill: () => t('Навык'),
  preference: () => t('Предпочтение'),
  constraint: () => t('Ограничение'),
  gap: () => t('Пробел'),
  'role-evidence': () => t('Опыт в роли'),
  other: () => t('Другое'),
};

/** Критерии оценки кейса — `CASE_CRITERIA` на сервере. */
const CRITERION_LABELS: Readonly<Record<string, () => string>> = {
  context: () => t('Исходные данные и риск'),
  actions: () => t('Порядок действий'),
  verification: () => t('Проверка результата'),
};

export function suggestionDomainLabel(domain: string): string {
  return SUGGESTION_DOMAIN_LABELS[domain]?.() ?? t('Другое');
}

export function criterionLabel(criterionId: string): string {
  return CRITERION_LABELS[criterionId]?.() ?? t('Критерий');
}
