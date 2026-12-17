import { t } from '../../../../shared/i18n/t';
import type { B640TabSet, NodeRow } from './types';

/** Узлы раздела «career»: правит только карточка этого раздела. */
export const CAREER_ROWS: readonly NodeRow[] = [
  ['s09', 's09-karera-ishchu', 'career', 'career', '/app/career', t('Карьера'), 'object'],
  ['s10', 's10-karera-ishchu-kem', 'career', 'career', '/app/career/roles', t('Карьера'), 'focus'],
  ['s11', 's11-karera-menyayu', 'career', 'career', '/app/career/change', t('Карьера'), 'object'],
  ['s12', 's12-karera-rabotayu', 'career', 'career', '/app/career/growth', t('Карьера'), 'object'],
  [
    'c04',
    'c04-proverka-navykov',
    'career',
    'career',
    '/app/career/skills',
    t('Карьера'),
    'focus',
    { parent: 's09', crumb: t('Проверка навыков') },
  ],
  [
    'c06',
    'c06-relokaciya',
    'career',
    'career',
    '/app/career/relocation',
    t('Карьера'),
    'list',
    { parent: 's09', crumb: t('Релокация') },
  ],
];

/**
 * Вкладки раздела: в v2 карьера — одна страница, на узлах `tabs` нет.
 * Набор остаётся для сборщика `routes.ts`.
 */
export const CAREER_TABS: B640TabSet = {
  label: t('Разделы карьеры'),
  tabs: [
    { label: t('Роли'), code: 's09' },
    { label: t('Проверка навыков'), code: 'c04' },
    { label: t('Релокация'), code: 'c06' },
  ],
};
