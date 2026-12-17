import { t } from '../../../../shared/i18n/t';

const NO_TITLE = t('Должность не указана').toLocaleLowerCase('ru');

/** B811: выбирать есть из чего, когда в местах работы две разные должности. */
export function hasRoleFork(rows: readonly { readonly title: string }[]): boolean {
  const titles = rows
    .map((row) => row.title.trim().toLocaleLowerCase('ru'))
    .filter((title) => title && title !== NO_TITLE);
  return new Set(titles).size > 1;
}

/** Компании свёрнутых мест: несколько должностей в одной называют её один раз. */
export function restCompanies(rows: readonly { readonly employer: string }[]): string {
  return [...new Set(rows.map((row) => row.employer).filter(Boolean))].join(', ');
}
