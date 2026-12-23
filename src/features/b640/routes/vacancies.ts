import { t } from '../../../../shared/i18n/t';
import type { B640TabSet, NodeRow } from './types';

/** Узлы раздела «vacancies»: правит только карточка этого раздела. */
export const VACANCIES_ROWS: readonly NodeRow[] = [
  [
    's07',
    's07-vakansii-ishchu',
    'vacancies',
    'vacancies',
    '/app/vacancies',
    t('Вакансии'),
    'list',
    { tabs: 'vacancies' },
  ],
  [
    'v06s',
    'v06s-sohranennye',
    'vacancies',
    'vacancies',
    '/app/vacancies/saved',
    t('Вакансии'),
    'list',
    { tabs: 'vacancies', crumb: t('Сохранённые') },
  ],
  [
    'v04',
    'v04-kartochka-vakansii',
    'vacancies',
    'vacancies',
    '/app/vacancies/:vacancyId',
    t('Вакансия'),
    'object',
    { parent: 's07' },
  ],
  [
    'v10',
    'v10-kompanii-i-lyudi',
    'companies',
    'vacancies',
    '/app/vacancies/companies',
    t('Вакансии'),
    'list',
    { tabs: 'vacancies', parent: 's07', crumb: t('Компании и люди') },
  ],
  [
    'o08',
    'o08-hochu-v-kompaniyu',
    'companies',
    'vacancies',
    '/app/vacancies/companies/wanted',
    t('Вакансии'),
    'list',
    { tabs: 'vacancies', parent: 'v10', crumb: t('Хочу в компанию'), tabOf: 'v10' },
  ],
  [
    'v10b',
    'v10b-kompaniya-ladoga',
    'companies',
    'vacancies',
    '/app/vacancies/companies/:companyId',
    t('Компания'),
    'object',
    { parent: 'v10' },
  ],
];

/** Вкладки раздела над страницей. */
export const VACANCIES_TABS: B640TabSet = {
  label: t('Разделы вакансий'),
  tabs: [
    { label: t('Подборка'), code: 's07' },
    { label: t('Сохранённые'), code: 'v06s' },
    { label: t('Компании'), code: 'v10' },
  ],
};
