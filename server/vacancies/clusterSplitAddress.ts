import type { CatalogEntryOptions } from './vacancyCatalogPage';

/**
 * B752 держит смысл при B897: разбиение даёт куску страницу только по слагу роли. Вакансия без
 * английской роли теряет опубликованный адрес (снят, не переехал на запасной `vacancy-…`), как и до
 * B897. Запасной адрес такой вакансии появится позже, при обычной записи пула или проходе
 * `catalog-address-fill`, уже под её собственным ключом.
 */
export const SPLIT_ADDRESS: CatalogEntryOptions = { roleAddressOnly: true };
