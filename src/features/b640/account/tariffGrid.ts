import { createTranslator, t, withTranslator } from '../../../../shared/i18n/t';
import { dayMonth, isRussianInterface } from '../../../../shared/i18n/dates';
import { priceLabel } from '../../i18n/priceLabel';
import {
  TARIFF_PRICES,
  type PriceCurrency,
} from '../../../../shared/tariffPrices';
import type {
  CandidateBillingSummary,
  CandidateCurrentPlanId,
} from '../../shell/candidateBillingApi';
import { compareRows } from '../../site/tariffsPageContent';

/** Строка состава тарифа (макет B832 T1/T2). `none` — механика в тариф не входит. */
export interface TariffRow {
  readonly label: string;
  readonly value: string;
  readonly none?: boolean;
}

export interface TariffGridTier {
  readonly id: CandidateCurrentPlanId;
  readonly name: string;
  readonly lead: string;
  /** Цена в месяц, ₽. Утверждена владельцем 03.12.2026; сервер пока отдаёт старые (см. PR). */
  readonly priceRub: number;
  readonly rows: readonly TariffRow[];
}

const TIER_ORDER = ['free', 'basic', 'pro', 'max'] as const;

type CompareCells = readonly string[];

/**
 * Сетка лендинга хранит русский текст: публичная страница словарь не загружает.
 * Кабинет называет те же строки на своём языке; полноту держит `tariffGrid.test.ts`.
 */
export const GRID_TEXT: Readonly<Record<string, string>> = {
  'Рекомендации по должностям': t('Рекомендации по должностям'),
  'Оценка переезда': t('Оценка переезда'),
  'Конструктор резюме': t('Конструктор резюме'),
  'Подключение к LinkedIn и hh.ru': t('Подключение к LinkedIn и hh.ru'),
  'Усиление резюме и проверка на ATS': t('Усиление резюме и проверка на ATS'),
  'Подготовка отклика на сайтах работодателей и ATS': t('Подготовка отклика на сайтах работодателей и ATS'),
  '2 в месяц': t('2 в месяц'),
  '3 в месяц': t('3 в месяц'),
  '15 в месяц': t('15 в месяц'),
  '30 в месяц': t('30 в месяц'),
  '150 в месяц': t('150 в месяц'),
  'без лимита': t('без лимита'),
  'без ограничений': t('без ограничений'),
  'Отклик в одно нажатие в приложении для Mac и Windows': t('Отклик в одно нажатие в приложении для Mac и Windows'),
  '3 диалога в месяц': t('3 диалога в месяц'),
  '10 диалогов': t('10 диалогов'),
  '40 диалогов': t('40 диалогов'),
};

export function gridText(text: string): string {
  return GRID_TEXT[text] ?? text;
}

/** Главные лимитные строки карточки: подпись в кабинете → строка сетки лендинга. */
const LIMIT_ROWS: readonly (readonly [string, string])[] = [
  [t('Отклики'), 'Сопроводительное письмо и резюме под вакансию'],
  [t('Консультант'), 'ИИ карьерный консультант'],
  [t('Тренировки'), 'Тренировки собеседований'],
  ['LinkedIn', 'Ведение аккаунта LinkedIn'],
];

export const SOURCE_ROWS: readonly string[] = LIMIT_ROWS.map(([, source]) => source);

/** Строки сетки ищутся по русскому названию: берутся на языке источника. */
const SOURCE = createTranslator('ru');

function compareCells(label: string): CompareCells {
  for (const item of withTranslator(SOURCE, compareRows)) {
    if ('cells' in item && item.label === label) return item.cells;
  }
  throw new Error(`compareRows: ${label}`);
}

function cellRow(label: string, cell: string): TariffRow {
  if (cell === 'y') return { label, value: t({ id: 'plan.included', message: 'есть' }) };
  if (cell === 'n') return { label, value: t({ id: 'plan.notIncluded', message: 'нет' }), none: true };
  return { label, value: gridText(cell) };
}

function rowsFor(index: number): readonly TariffRow[] {
  return LIMIT_ROWS.map(([label, source]) => cellRow(label, compareCells(source)[index] ?? 'n'));
}

/** Строки сетки лендинга, включённые во все четыре тарифа: «Входит в любой тариф». */
export const COMMON_FEATURES: readonly string[] = withTranslator(SOURCE, compareRows).flatMap(
  (item) =>
    'cells' in item &&
    item.cells.length === TIER_ORDER.length &&
    item.cells.every((cell) => cell === 'y')
      ? [gridText(item.label)]
      : [],
);

export function tierPrice(
  tier: Pick<TariffGridTier, 'id' | 'priceRub'>,
  currency: PriceCurrency = 'RUB',
): string {
  if (currency === 'USD') {
    return priceLabel(tier.id === 'free' ? 0 : TARIFF_PRICES[tier.id].USD, currency);
  }
  if (!isRussianInterface()) return priceLabel(tier.priceRub * 100, currency);
  return `${new Intl.NumberFormat('ru-RU').format(tier.priceRub)} ₽`;
}

/**
 * Состав тарифов по спецификации сетки от 03.12.2026. Числа — стартовые гипотезы владельца;
 * цены тоже здесь, в одном месте.
 */
export const TARIFF_GRID: readonly TariffGridTier[] = [
  {
    id: 'free',
    priceRub: 0,
    name: 'Free',
    lead: t('Находит вакансии по одной роли'),
    rows: rowsFor(0),
  },
  {
    id: 'basic',
    priceRub: TARIFF_PRICES.basic.RUB / 100,
    name: 'Standard',
    lead: t('Подбирает по трём ролям, готовит отклики, тренирует интервью'),
    rows: rowsFor(1),
  },
  {
    id: 'pro',
    priceRub: TARIFF_PRICES.pro.RUB / 100,
    name: 'Pro',
    lead: t('Работает по всем ролям, больше откликов и тренировок'),
    rows: rowsFor(2),
  },
  {
    id: 'max',
    priceRub: TARIFF_PRICES.max.RUB / 100,
    name: 'Max',
    lead: t('Без лимитов на отклики и тренировки'),
    rows: rowsFor(3),
  },
];

export const TARIFF_TITLE = t('Сколько откликов на подходящие роли OpenQareer берёт на себя');

export const TARIFF_NOTE =
  t('Диалогом считается один разговор с консультантом. Он идёт, пока вы не начнёте новый, не смените раздел или не замолчите на полчаса.');

function day(iso: string | null): string | null {
  if (!iso) return null;
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? null : dayMonth(date);
}

/**
 * Строка под текущим платным тарифом. Free и чужие тарифы её не получают;
 * без автопродления продление не обещаем.
 */
export function renewNote(summary: CandidateBillingSummary): string | null {
  const { subscription, currentPlan } = summary;
  if (currentPlan === 'free' || !subscription) return null;
  if (subscription.status !== 'active') return null;
  const tier = TARIFF_GRID.find((item) => item.id === currentPlan);
  const price = tier ? tierPrice(tier, summary.priceCurrency) : null;
  const next = subscription.autoRenew ? day(subscription.nextChargeAt) : null;
  if (next && price) return t('Продлится {next}, {price}.', { next, price });
  const until = day(subscription.currentPeriodEndsAt);
  return until ? t('Действует до {until}.', { until }) : null;
}
