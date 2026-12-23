import { t } from '../../../../shared/i18n/t';
import type { IconName } from '../kit/Icon';
import { buildNodePath, type B640Nav } from '../routes';

export interface NavItem {
  readonly id: B640Nav;
  readonly label: string;
  readonly icon: IconName;
  readonly path: string;
  /** Полное имя для чтения с экрана, если подпись короче. */
  readonly ariaLabel?: string;
}

const item = (
  id: B640Nav,
  label: string,
  icon: IconName,
  code: string,
  ariaLabel?: string,
): NavItem => ({ id, label, icon, path: buildNodePath(code), ...(ariaLabel ? { ariaLabel } : {}) });

/** Рейл 1440 и 1176: шесть разделов по ходу работы. */
export const RAIL_ITEMS: readonly NavItem[] = [
  item('today', t({ id: 'nav.today', message: 'Сегодня' }), 'today', 's03'),
  item('profile', t('Профиль'), 'profile', 's01'),
  item('career', t('Карьера'), 'career', 's09'),
  item('vacancies', t('Вакансии'), 'vacancies', 's07'),
  item('responses', t({ id: 'nav.responses', message: 'Отклики' }), 'responses', 'o01'),
  item('diary', t('Дневник'), 'diary', 'd00', t('Карьерный дневник')),
];

export const RAIL_ACCOUNT: NavItem = item('settings', t('Аккаунт'), 'settings', 'n03');

/** Нижняя навигация 390: четыре раздела и «Ещё». */
export const BOTTOM_ITEMS: readonly NavItem[] = RAIL_ITEMS.filter((entry) =>
  ['today', 'profile', 'vacancies', 'responses'].includes(entry.id),
);

/** Корни вкладок нижнего меню 390: у них нет «Назад»; остальные экраны — переходы. */
export const TAB_ROOT_CODES: ReadonlySet<string> = new Set(['s03', 's01', 's07', 'o01']);

/** 390 (B844, макеты B821): экраны под вкладками «Интервью» и «Офферы» — без «Назад», как корень. */
export const DEAL_CODES: ReadonlySet<string> = new Set([
  'i01',
  'i02',
  'i03',
  'i04',
  'i04b',
  'i04c',
  'o06',
  'o06a',
]);

/** Меню «Ещё» на 390. */
export const MORE_ITEMS: readonly NavItem[] = [
  item('career', t('Карьера'), 'career', 's09'),
  item('diary', t('Карьерный дневник'), 'diary', 'd00'),
  item('bell', t('Уведомления'), 'bell', 'n01b'),
  item('tariffs', t('Тарифы'), 'wallet', 't01'),
  item('settings', t('Аккаунт'), 'user', 'n00'),
];

export const NOTIFICATIONS_PATH = buildNodePath('n01b');
export const TARIFFS_PATH = buildNodePath('t01');
export const CONSULTANT_PATH = buildNodePath('k01');

/** «Назад к …»: раздел в дательном падеже; для прочих звеньев — «Назад: подпись». */
const BACK_TO: ReadonlyMap<string, string> = new Map([
  [t('Отклики'), t('Назад к откликам')],
  [t('Профиль'), t('Назад к профилю')],
  [t('Вакансии'), t('Назад к вакансиям')],
  [t('Карьера'), t('Назад к карьере')],
  [t('Аккаунт'), t('Назад к аккаунту')],
  [t('ИИ-консультант'), t('Назад к ИИ-консультанту')],
  [t('Дневник'), t('Назад к дневнику')],
  [t('Цифровой след'), t('Назад к цифровому следу')],
]);

export function backLabel(label: string): string {
  return BACK_TO.get(label) ?? t('Назад: {label}', { label });
}
