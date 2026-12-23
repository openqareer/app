/** The public page's title, identical in the served HTML and after hydration. */
import { t } from '../../../shared/i18n/t';

export const LANDING_TITLE = 'Какую работу выбрать и кем работать по резюме · OpenQareer';

/** B874: заголовок и описание главной на языке страницы. */
export function landingTitle(): string {
  return `${t('Какую работу выбрать и кем работать по резюме')} · OpenQareer`;
}

export function landingDescription(): string {
  return t(
    'ИИ найдёт вакансии под ваш опыт, сделает резюме под вакансию и сопроводительное письмо. Отклик на вакансию уходит в одно нажатие. Начните бесплатно.',
  );
}
