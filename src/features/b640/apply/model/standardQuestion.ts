import { t } from '../../../../../shared/i18n/t';
import type { QuestionnaireQuestion } from '../../../../../shared/applicationQuestionnaire';
import { placeLabel } from '../../../i18n/placeLabel';

const YEARS = /^Сколько лет опыта: (.+)\?$/u;
const RIGHT = /^Есть право на работу: (.+)\?$/u;
const VISA = /^Нужна рабочая виза: (.+)\?$/u;

/**
 * Типовые вопросы openqareer (`std-*`) сервер хранит по-русски: по ним ищут ответы и отсеивают
 * должности. Кандидат читает их на своём языке; вопросы работодателя остаются как написаны.
 */
export function shownQuestionText(question: Pick<QuestionnaireQuestion, 'id' | 'text'>): string {
  if (!question.id.startsWith('std-')) return question.text;
  const years = YEARS.exec(question.text)?.[1];
  if (years) return t('Сколько лет опыта: {skill}?', { skill: years });
  const right = RIGHT.exec(question.text)?.[1];
  if (right) return t('Есть право на работу: {country}?', { country: placeLabel(right) });
  const visa = VISA.exec(question.text)?.[1];
  if (visa) return t('Нужна рабочая виза: {country}?', { country: placeLabel(visa) });
  switch (question.text) {
    case 'Полное имя':
      return t('Полное имя');
    case 'Электронная почта':
      return t('Электронная почта');
    case 'Телефон':
      return t('Телефон');
    case 'Город':
      return t('Город');
    case 'Есть право на работу в стране вакансии?':
      return t('Есть право на работу в стране вакансии?');
    case 'Нужна рабочая виза в стране вакансии?':
      return t('Нужна рабочая виза в стране вакансии?');
    case 'Ожидаемая зарплата':
      return t('Ожидаемая зарплата');
    case 'Когда можете выйти на работу?':
      return t('Когда можете выйти на работу?');
    default:
      return question.text;
  }
}
