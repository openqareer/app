import { interfaceLanguage } from '../../../../../shared/i18n/t';
import { SOURCE_LANGUAGE } from '../../../../../shared/i18n/language';
import type { VacancyFitView } from '../../../../../shared/vacancyFit';

type Requirement = Pick<VacancyFitView['requirements'][number], 'label' | 'text'>;

const CYRILLIC = /\p{Script=Cyrillic}/u;

/**
 * Имя требования в строке карточки. Короткие названия разбор хранит по-русски; в кабинете на другом
 * языке (B845) требование нерусской вакансии показано её же словами, а не русским пересказом.
 */
export function requirementName({ label, text }: Requirement): string {
  const name = label?.trim();
  if (!name) return text;
  const retold = CYRILLIC.test(name) && !CYRILLIC.test(text) && text.trim() !== '';
  if (interfaceLanguage() === SOURCE_LANGUAGE || !retold) return name;
  return text.trim().replace(/[.;,]+$/u, '');
}
