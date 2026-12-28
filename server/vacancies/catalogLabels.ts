/**
 * B918: значения из данных, у которых есть своя подпись на языке запроса: работодатель без
 * названия, место и формат работы. Названия компаний и города из вакансии не переводятся.
 */
import { EMPLOYER_NOT_NAMED, employerLabel } from '../../shared/employerLabel';
import { PRIVATE_EMPLOYER, publicEmployerName } from '../../shared/privateEmployer';
import { t } from '../../shared/i18n/t';
import type { StoredWorkFormat } from '../../shared/workFormat';

export function shownEmployer(company: string): string {
  const name = employerLabel(publicEmployerName(company));
  if (name === EMPLOYER_NOT_NAMED) return t('Работодатель не указан');
  return name === PRIVATE_EMPLOYER ? t('Частный работодатель') : name;
}

export function shownPlace(entry: {
  readonly isRemote: boolean;
  readonly location?: string;
}): string {
  if (entry.isRemote && !entry.location) return t('Удалённо');
  if (entry.isRemote && entry.location) return t('Удалённо · {place}', { place: entry.location });
  return entry.location ?? t('Место не указано');
}

export function shownWorkFormat(format: StoredWorkFormat): string {
  switch (format) {
    case 'remote':
      return t('Удалённо');
    case 'hybrid':
      return t('Гибрид');
    case 'office':
      return t('На месте');
    default:
      return t('Не указан');
  }
}
