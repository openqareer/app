import { isRussianInterface } from '../../../shared/i18n/dates';
import { t } from '../../../shared/i18n/t';
import { placeLabel } from './placeLabel';

const PATH_SEPARATOR = ' › ';

/** Место поиска на языке интерфейса. В профиле оно хранится по-русски: «Удалённо из РФ», «Казань». */
export function searchPlaceLabel(place: string): string {
  if (isRussianInterface()) return place;
  if (/^удал[её]нно из (?:рф|россии)$/iu.test(place)) return t('Удалённо из РФ');
  if (/^удал[её]нно из любой страны$/iu.test(place)) return t('Удалённо из любой страны');
  if (/^удал[её]нно$/iu.test(place)) return t('Удалённо');
  return place.split(PATH_SEPARATOR).map(placeLabel).join(PATH_SEPARATOR);
}
