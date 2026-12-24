import { dayMonth, isRussianInterface } from '../../../../shared/i18n/dates';
import { interfaceLocale, t } from '../../../../shared/i18n/t';
import { foreignPriceLabel, priceLabel } from '../../i18n/priceLabel';
import type {
  CandidateBillingPlanId,
  CandidateBillingReceipt,
  CandidateBillingSummary,
  CandidateCurrentPlanId,
} from '../../shell/candidateBillingApi';
import { buildNodePath } from '../routes';

/** Тариф в сетке макета T1. Квоты — месячные, утверждены 28.10 (B437, B579). */
export interface TariffTier {
  readonly id: CandidateCurrentPlanId;
  readonly name: string;
  /** Одна строка под названием. */
  readonly line: string;
  readonly applications: string;
  readonly coachDialogs: string;
  /** `null` — в тариф не входит. */
  readonly interviews: string | null;
  readonly posts: string | null;
}

export const TARIFF_TIERS: readonly TariffTier[] = [
  { id: 'free', name: 'Free', line: t('Начало поиска без оплаты'), applications: '2', coachDialogs: '3', interviews: null, posts: null },
  { id: 'basic', name: 'Standard', line: t('Больше писем под вакансии и пробные интервью'), applications: '30', coachDialogs: '10', interviews: '3', posts: null },
  { id: 'pro', name: 'Pro', line: t('Работает по всем ролям, больше откликов и тренировок'), applications: '150', coachDialogs: '40', interviews: '15', posts: null },
  { id: 'max', name: 'Max', line: t('Для активного поиска сразу в нескольких ролях'), applications: t('без лимита'), coachDialogs: t('без лимита'), interviews: t('без лимита'), posts: '210' },
];

/** Что входит в каждый тариф, начиная с Free (в макете — галочки). */
export const TARIFF_INCLUDED: readonly string[] = [
  t('Вакансии'),
  t('Процент совпадения'),
  t('Резюме под вакансию'),
  t('Вопросы к интервью'),
  t('Подготовка ответов'),
];

const MONTHLY_APPLICATIONS: Readonly<Record<CandidateCurrentPlanId, number | null>> = {
  free: 2,
  basic: 30,
  pro: 150,
  max: null,
};

export function tierOf(id: CandidateCurrentPlanId): TariffTier {
  return TARIFF_TIERS.find((tier) => tier.id === id) ?? TARIFF_TIERS[0];
}

export function isPaidPlan(value: string | null): value is CandidateBillingPlanId {
  return value === 'basic' || value === 'pro' || value === 'max';
}

export function rubles(kopecks: number): string {
  const whole = Math.round(kopecks / 100);
  if (!isRussianInterface()) return priceLabel(whole * 100, 'RUB');
  return `${new Intl.NumberFormat('ru-RU').format(whole)} ₽`;
}

function day(iso: string | null): string | null {
  if (!iso) return null;
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? null : dayMonth(date);
}

/** Цена тарифа из ответа сервера; `null` — сервер её не отдал. */
export function planPrice(summary: CandidateBillingSummary, id: CandidateCurrentPlanId): string | null {
  if (id === 'free') return summary.priceCurrency === 'USD' ? '$0' : rubles(0);
  const plan = summary.plans.find((item) => item.id === id);
  return plan ? (foreignPriceLabel(plan) ?? rubles(plan.amountKopecks)) : null;
}

function applicationsLine(id: CandidateCurrentPlanId): string {
  const limit = MONTHLY_APPLICATIONS[id];
  return limit === null ? t('Отклики без лимита') : t('{limit, plural, one {# отклик} few {# отклика} many {# откликов} other {# отклика}} в месяц', { limit });
}

/** Подпись под названием тарифа в «Подписке». */
export function subscriptionLine(summary: CandidateBillingSummary): string {
  const { currentPlan, subscription } = summary;
  const price = planPrice(summary, currentPlan);
  if (currentPlan === 'free') return applicationsLine(currentPlan);
  // Платный тариф без подписки подключён вручную: строка говорит, откуда он.
  if (!subscription) return t('{applicationsLine} · подключён без оплаты', { applicationsLine: applicationsLine(currentPlan) });
  if (!price) return applicationsLine(currentPlan);
  const until = day(subscription.currentPeriodEndsAt);
  return until ? t('{price} в месяц · до {until}', { price, until }) : t('{price} в месяц', { price });
}

/** Подпись под «Автопродлением»: следующее списание или срок действия тарифа. */
export function renewalLine(summary: CandidateBillingSummary): string | null {
  const { subscription, currentPlan } = summary;
  if (!subscription) return null;
  const next = subscription.autoRenew ? day(subscription.nextChargeAt) : null;
  if (next) return t('Следующее списание {next}', { next });
  const until = day(subscription.currentPeriodEndsAt);
  const name = tierOf(subscription.planId ?? currentPlan).name;
  return until ? t('{name} действует до {until}', { name, until }) : null;
}

/** Сумма следующего списания: цена из согласия; старый сервер её не отдаёт — тогда цена тарифа. */
export function renewalPriceLine(summary: CandidateBillingSummary): string | null {
  const { subscription, currentPlan } = summary;
  if (!subscription?.autoRenew || !subscription.nextChargeAt) return null;
  const agreed = subscription.renewalPrice;
  if (!agreed) return planPrice(summary, currentPlan);
  return foreignPriceLabel(agreed) ?? rubles(agreed.priceMinor);
}

const DAY_MS = 86_400_000;

/** «December 1 – 31»: порядок дня и месяца — по языку кабинета. */
function periodRange(start: string | null | undefined, end: string | null | undefined): string | null {
  const from = Date.parse(start ?? '');
  const until = Date.parse(end ?? '') - DAY_MS;
  if (Number.isNaN(from) || Number.isNaN(until)) return null;
  const format = new Intl.DateTimeFormat(interfaceLocale(), { day: 'numeric', month: 'long' });
  return format.formatRange(new Date(from), new Date(until));
}

/** «1–31 декабря» или «15 ноября – 14 декабря»: конец периода показываем включительно. */
function periodLabel(start: string | null | undefined, end: string | null | undefined): string | null {
  if (!isRussianInterface()) return periodRange(start, end);
  const from = day(start ?? null);
  const until = end ? day(new Date(Date.parse(end) - DAY_MS).toISOString()) : null;
  if (!from || !until) return null;
  const [fromDay, fromMonth] = from.split(/\s/u);
  return fromMonth === until.split(/\s/u)[1] ? `${fromDay}–${until}` : `${from} – ${until}`;
}

export function receiptLine(
  receipt: Pick<CandidateBillingReceipt, 'planId' | 'amountKopecks' | 'paidAt' | 'periodStart' | 'periodEnd' | 'priceCurrency' | 'priceMinor'>,
): { title: string; value: string } {
  const paid = day(receipt.paidAt);
  const amount = foreignPriceLabel(receipt) ?? rubles(receipt.amountKopecks);
  const period = periodLabel(receipt.periodStart, receipt.periodEnd);
  const name = tierOf(receipt.planId).name;
  return {
    title: period ? `${name} · ${period}` : name,
    value: paid ? `${paid} · ${amount}` : amount,
  };
}

/** Строки «Перейти к оплате» (макет T3b): тариф, сумма, период. */
export function checkoutLines(
  summary: CandidateBillingSummary,
  planId: CandidateBillingPlanId,
): ReadonlyArray<readonly [string, string]> {
  return [
    [t('Тариф'), `${tierOf(planId).name} · ${applicationsLine(planId)}`],
    [t('Сумма'), planPrice(summary, planId) ?? ''],
    [t('Период'), t('Месяц с даты оплаты')],
  ];
}

export const PAY_PARAM = 'pay';

const EARLY_RENEWAL_MS = 7 * 24 * 60 * 60_000;

/** Без автопродления тот же тариф продлевают сами: кнопка появляется за 7 дней до конца. */
export function renewsByHand(summary: CandidateBillingSummary, now = Date.now()): boolean {
  const { subscription, currentPlan } = summary;
  if (currentPlan === 'free' || !subscription || subscription.autoRenew) return false;
  return Date.parse(subscription.currentPeriodEndsAt) - now <= EARLY_RENEWAL_MS;
}

/** Адрес подтверждения перед оплатой: деньги списываются только после него, на странице банка. */
export function payUrl(planId: CandidateBillingPlanId): string {
  return `${buildNodePath('t03')}?${PAY_PARAM}=${planId}`;
}

const PAYMENT_HOST = 'auth.robokassa.ru';

/** Ссылка на платёжную страницу из ответа сервера: только известный адрес по https. */
export function safePaymentUrl(value: string | null): string | null {
  if (!value) return null;
  try {
    const url = new URL(value);
    const known = url.protocol === 'https:' && url.hostname === PAYMENT_HOST;
    return known && url.port === '' && url.username === '' && url.password === '' ? url.href : null;
  } catch {
    return null;
  }
}
