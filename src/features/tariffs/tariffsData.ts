import { t } from '../../../shared/i18n/t';
import { formatTariffPrice, TARIFF_PRICES, type PaidTariffId } from '../../../shared/tariffPrices';
import { getDisplayCurrency } from './priceCurrency';

/** Читается при показе: валюта кабинета становится известна позже загрузки модуля. */
function shownPrice(id: PaidTariffId | null): string {
  const currency = getDisplayCurrency();
  return formatTariffPrice(id ? TARIFF_PRICES[id][currency] : 0, currency);
}

export type TariffTierId = 'free' | 'go' | 'pro' | 'max';

export interface TariffLevel {
  readonly id: TariffTierId;
  readonly name: string;
  readonly sub: string;
  readonly price: string;
  readonly term: string;
  readonly promise: string;
  readonly vol: readonly string[];
  readonly auto: readonly string[];
  readonly now?: boolean;
  readonly next?: boolean;
}

export const TARIFF_NAMES: Record<TariffTierId, string> = {
  free: 'Free',
  go: 'Standard',
  pro: 'Pro',
  max: 'Max',
};

export const TARIFF_LEVELS: readonly TariffLevel[] = [
  {
    id: 'free',
    name: 'Free',
    sub: 'Профиль, роли, вакансии',
    get price() {
      return shownPrice(null);
    },
    get term() {
      return t('без срока');
    },
    now: true,
    promise: 'Увидеть, где вы стоите: профиль с источниками, роли и подборка вакансий.',
    vol: [
      'Профиль из LinkedIn и hh.ru, источник у каждого факта',
      'Оценка резюме',
      'Гипотезы ролей и подборка вакансий с источниками',
      'Воронка откликов вручную',
      'Консультант: 3 диалога в месяц',
    ],
    auto: [
      'Считает процент совпадения для первых 300 вакансий подборки',
      'Готовит 2 письма к вакансиям в месяц',
    ],
  },
  {
    id: 'go',
    name: 'Standard',
    sub: 'Материалы и подготовка',
    get price() {
      return shownPrice('basic');
    },
    get term() {
      return t('в месяц');
    },
    promise: 'Материалы под вакансию, путь к людям в компании и тренировки к интервью уже готовы.',
    vol: [
      'Резюме и письма под вакансии: 30 в месяц',
      'Консультант: 10 диалогов в месяц',
      '«Хочу в компанию»',
      'Путь к компании по трём кругам',
      'Мок-интервью с ИИ и STAR: 3 тренировки в месяц',
      'Проверка навыков',
      'План первых 100 дней после найма',
    ],
    auto: [
      'Собирает подборку каждый день',
      'Готовит письма и резюме под вакансии, отправляете вы сами',
    ],
  },
  {
    id: 'pro',
    name: 'Pro',
    sub: 'Все роли и собеседования',
    get price() {
      return shownPrice('pro');
    },
    get term() {
      return t('в месяц');
    },
    next: true,
    promise: 'Подбор по всем ролям, больше откликов и тренировок.',
    vol: [
      'Всё из Standard в большем объёме: консультант — 40 диалогов в месяц, 15 тренировок интервью',
      'Резюме и письма под вакансии: 150 в месяц',
      'Цифровой след и Country Fit',
      'Подготовка к торгу по офферу',
      '100 дней с недельным разбором',
    ],
    auto: ['Подбор вакансий по всем ролям', 'Каждый отклик вы проверяете и отправляете сами'],
  },
  {
    id: 'max',
    name: 'Max',
    sub: 'Без лимитов',
    get price() {
      return shownPrice('max');
    },
    get term() {
      return t('в месяц');
    },
    promise: 'Всё из Pro без лимитов на отклики, тренировки и консультанта.',
    vol: [
      'Всё из Pro',
      'Диалоги с консультантом без лимита',
      'Отклики с резюме и письмом без лимита',
      'Тренировки интервью без лимита',
      'Ведение аккаунта и оптимизация профиля LinkedIn',
      'Автоотклики (скоро)',
      'Анонимный режим',
      'Приоритет в очередях',
    ],
    auto: [
      'Готовит справку о компании к каждым воротам',
      'Напоминает о триггерах: назначено интервью, пришёл оффер',
    ],
  },
] as const;

export interface ComparisonStep {
  readonly title: string;
  readonly tierIndex: number;
  readonly note?: string;
  readonly isHere?: boolean;
}

export const COMPARISON_STEPS: readonly ComparisonStep[] = [
  { title: 'Профиль с источниками', tierIndex: 0 },
  { title: 'Гипотезы ролей и подборка вакансий', tierIndex: 0 },
  { title: 'Консультант с памятью', tierIndex: 1, note: 'на Free 3 диалога в месяц' },
  { title: 'Карьерный дневник и план адаптации', tierIndex: 0 },
  { title: 'Резюме и письма под вакансию', tierIndex: 1 },
  { title: '«Хочу в компанию» и путь к компании', tierIndex: 1 },
  { title: 'Мок-интервью ИИ, STAR, навыки', tierIndex: 1 },
  {
    title: 'Отклики: резюме и письма под вакансию',
    tierIndex: 1,
    note: 'на Free 2 в месяц',
    isHere: true,
  },
  { title: 'Цифровой след и Country Fit', tierIndex: 2 },
  { title: 'Подготовка к торгу по офферу', tierIndex: 2 },
  { title: 'Без лимитов на отклики и тренировки', tierIndex: 3 },
  { title: 'Ведение аккаунта и оптимизация профиля LinkedIn', tierIndex: 3 },
  { title: 'Автоотклики (скоро)', tierIndex: 3 },
  { title: 'Анонимный режим', tierIndex: 3 },
] as const;

export interface TariffSubscriptionInfo {
  readonly activeUntil: string;
  readonly autoRenew: boolean;
  readonly amount: string;
  readonly nextChargeDate: string;
  readonly paymentMethod: string;
  readonly todayUsage: {
    readonly used: number;
    readonly total: number;
  };
}
