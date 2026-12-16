import { t } from '../../../../shared/i18n/t';
import type { B640TabSet, NodeRow } from './types';

/** Узлы раздела «account»: правит только карточка этого раздела. */
export const ACCOUNT_ROWS: readonly NodeRow[] = [
  [
    'n00',
    'n00-akkaunt-razdely',
    'account',
    'settings',
    '/app/account',
    t('Аккаунт'),
    'list',
    { parent: 's03' },
  ],
  [
    'n03',
    'n03-akkaunt',
    'account',
    'settings',
    '/app/account/connections',
    t('Подключения'),
    'settings',
    { parent: 'n00', tabs: 'account' },
  ],
  [
    'n02',
    'n02-nastrojki-uvedomlenij',
    'account',
    'settings',
    '/app/account/notifications',
    t('Уведомления'),
    'settings',
    { parent: 'n00', tabs: 'account' },
  ],
  [
    'n04',
    'n04-vhod-i-bezopasnost',
    'account',
    'settings',
    '/app/account/security',
    t('Вход и безопасность'),
    'settings',
    { parent: 'n00', tabs: 'account' },
  ],
  [
    'n05',
    'n05-soglasiya-i-dannye',
    'account',
    'settings',
    '/app/account/data',
    t('Согласия и данные'),
    'settings',
    { parent: 'n00', tabs: 'account', crumb: t('Согласия и данные') },
  ],
  [
    't03',
    't03-podpiska-i-oplata',
    'account',
    'tariffs',
    '/app/account/billing',
    t('Подписка'),
    'settings',
    { parent: 'n00', tabs: 'account', crumb: t('Подписка и оплата') },
  ],
  [
    'n06',
    'n06-prilozhenie',
    'account',
    'settings',
    '/app/account/app',
    t('Приложение'),
    'settings',
    { parent: 'n00', tabs: 'account' },
  ],
  ['t01', 't01-tarify', 'account', 'tariffs', '/app/tariffs', t('Тарифы'), 'focus'],
];

/** Вкладки раздела над страницей. */
export const ACCOUNT_TABS: B640TabSet = {
  label: t('Разделы аккаунта'),
  className: 'tabs acct-tabs',
  mobileHub: 'n00',
  tabs: [
    { label: t('Подключения'), code: 'n03' },
    { label: t('Уведомления'), code: 'n02' },
    { label: t('Вход и безопасность'), code: 'n04' },
    { label: t('Согласия и данные'), code: 'n05' },
    { label: t('Подписка'), code: 't03' },
    { label: t('Приложение'), code: 'n06' },
  ],
};
