import { isRussianInterface } from '../../../shared/i18n/dates';

/** Откуда взять опыт: без русского языка LinkedIn нужнее hh.ru и стоит первым. */
export function importOrder<T>(hh: T, linkedin: T): readonly [T, T] {
  return isRussianInterface() ? [hh, linkedin] : [linkedin, hh];
}
