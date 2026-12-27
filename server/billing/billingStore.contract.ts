/* eslint-disable max-lines-per-function -- контрактный набор: один describe со списком случаев */
import { describe, expect, it } from 'vitest';
import type { BillingStore, CheckoutInput } from './billingStore';

export interface BillingHarness {
  readonly store: BillingStore;
  readonly addUser: (id: string, email?: string) => Promise<void>;
  /** Кандидат, с которым связан пользователь: по нему считаются квоты. */
  readonly candidateOf: (userId: string) => Promise<string>;
  /** События отказа от автопродления: кто отказался и почему. */
  readonly cancellationsOf: (userId: string) => Promise<ReadonlyArray<{ actorUserId: string | null; detailCode: string | null }>>;
}

const NOW = '2026-11-10T10:00:00.000Z';
const MONTH_LATER = '2026-12-10T10:00:00.000Z';
const TWO_MONTHS_LATER = '2027-01-10T10:00:00.000Z';

const checkout = (over: Partial<CheckoutInput> = {}): CheckoutInput => ({
  userId: 'u1',
  planId: 'pro',
  amountKopecks: 199_000,
  idempotencyKey: 'key-1',
  autoRenewOptIn: true,
  testMode: true,
  now: NOW,
  ...over,
});

const rubles = (priceMinor: number) =>
  ({ currency: 'RUB', priceMinor, fxRate: null, fxRateDate: null }) as const;

async function paid(store: BillingStore, over: Partial<CheckoutInput> = {}) {
  const reserved = await store.reserveCheckout(checkout(over));
  if (reserved.kind !== 'created') throw new Error(reserved.kind);
  const { invoiceId } = reserved.invoice;
  await store.applySuccessfulInvoice({ invoiceId, paymentMethod: 'card', paidAt: NOW });
  return invoiceId;
}

export function describeBillingStoreContract(name: string, setup: () => Promise<BillingHarness>): void {
  describe(`B859: деньги (${name})`, () => {
    async function ready() {
      const harness = await setup();
      await harness.addUser('u1', 'u1@example.com');
      return harness;
    }

    it('повторное уведомление об оплате не продлевает дважды, в том числе одновременное', async () => {
      const { store } = await ready();
      const reserved = await store.reserveCheckout(checkout());
      if (reserved.kind !== 'created') throw new Error(reserved.kind);
      const payment = { invoiceId: reserved.invoice.invoiceId, paymentMethod: null, paidAt: NOW };
      const results = await Promise.all([store.applySuccessfulInvoice(payment), store.applySuccessfulInvoice(payment)]);
      expect(results.sort()).toEqual(['applied', 'duplicate']);
      expect(await store.applySuccessfulInvoice(payment)).toBe('duplicate');
      expect((await store.getSubscription('u1', NOW))?.currentPeriodEndsAt).toBe(MONTH_LATER);
      expect(await store.listPaidInvoices('u1')).toHaveLength(1);
    });

    it('два одновременных платежа не создают двух счетов', async () => {
      const { store } = await ready();
      const same = await Promise.all([store.reserveCheckout(checkout()), store.reserveCheckout(checkout())]);
      expect(same.map((r) => r.kind).sort()).toEqual(['created', 'in_progress']);
      const harness = await ready();
      const different = await Promise.all([
        harness.store.reserveCheckout(checkout()),
        harness.store.reserveCheckout(checkout({ idempotencyKey: 'key-2' })),
      ]);
      expect(different.map((r) => r.kind).sort()).toEqual(['created', 'unresolved']);
    });

    it('правило по подписке проверяется при создании счёта; повтор своего ключа его не проходит заново', async () => {
      const { store } = await ready();
      await paid(store);
      const seen: Array<string | undefined> = [];
      const refuses = (subscription: { planId: string } | null) => {
        seen.push(subscription?.planId);
        return true;
      };
      expect((await store.reserveCheckout(checkout({ idempotencyKey: 'key-2', refuses }))).kind).toBe('refused');
      expect(await store.hasCheckoutForIdempotencyKey('u1', 'key-2')).toBe(false);
      expect((await store.reserveCheckout(checkout({ refuses }))).kind).not.toBe('refused');
      expect(seen).toEqual(['pro']);
    });

    it('тот же ключ с другим тарифом — конфликт; ссылка переводит повтор в existing', async () => {
      const { store } = await ready();
      const first = await store.reserveCheckout(checkout());
      if (first.kind !== 'created') throw new Error(first.kind);
      expect((await store.reserveCheckout(checkout({ planId: 'max', amountKopecks: 1 }))).kind).toBe('conflict');
      await store.setCheckoutUrl(first.invoice.invoiceId, 'https://auth.robokassa.ru/x', NOW);
      expect((await store.reserveCheckout(checkout())).kind).toBe('existing');
      expect((await store.getInvoiceForUser('u1', first.invoice.invoiceId))?.paymentUrl).toBe('https://auth.robokassa.ru/x');
      expect(await store.getInvoiceForUser('nobody', first.invoice.invoiceId)).toBeNull();
    });

    it('два продления одного периода не создают двух списаний; успешное продлевает на месяц от конца', async () => {
      const { store } = await ready();
      const parent = await paid(store);
      expect(await store.listDueSubscriptions(MONTH_LATER, 10)).toHaveLength(1);
      const renewal = {
        userId: 'u1', planId: 'pro' as const, amountKopecks: 199_000, parentInvoiceId: parent,
        periodEnd: MONTH_LATER, testMode: true, now: MONTH_LATER,
      };
      const reserved = await Promise.all([store.reserveRenewal(renewal), store.reserveRenewal(renewal)]);
      expect(reserved.map((r) => r.kind).sort()).toEqual(['already_reserved', 'created']);
      const created = reserved.find((r) => r.kind === 'created');
      if (created?.kind !== 'created') throw new Error('no invoice');
      await store.markRenewalProcessing(created.invoice.invoiceId, 'provider_operation_created', MONTH_LATER);
      expect(await store.listProcessingRenewals('2027-01-01T00:00:00.000Z', 10)).toHaveLength(1);
      expect(await store.applySuccessfulInvoice({ invoiceId: created.invoice.invoiceId, paymentMethod: null, paidAt: MONTH_LATER })).toBe('applied');
      const subscription = await store.getSubscription('u1', MONTH_LATER);
      expect(subscription).toMatchObject({ currentPeriodEndsAt: TWO_MONTHS_LATER, parentInvoiceId: parent, autoRenew: true });
      expect((await store.listReceipts('u1', { limit: 10 })).map((i) => i.invoiceId)).toEqual([created.invoice.invoiceId, parent]);
    });

    it('неудачное продление переводит подписку в past_due, отмена выключает автопродление', async () => {
      const { store } = await ready();
      const parent = await paid(store);
      const reserved = await store.reserveRenewal({
        userId: 'u1', planId: 'pro', amountKopecks: 199_000, parentInvoiceId: parent,
        periodEnd: MONTH_LATER, testMode: true, now: MONTH_LATER,
      });
      if (reserved.kind !== 'created') throw new Error(reserved.kind);
      await store.markRenewalFailed(reserved.invoice.invoiceId, 'provider_rejected', MONTH_LATER);
      expect((await store.getInvoice(reserved.invoice.invoiceId))?.status).toBe('failed');
      expect((await store.getSubscription('u1', NOW))?.status).toBe('past_due');
      const cancelled = await store.cancelRenewal('u1', NOW);
      expect(cancelled).toMatchObject({ autoRenew: false, nextChargeAt: null });
      expect(cancelled?.cancellationEventId).toBeTruthy();
      expect(await store.cancelRenewal('nobody', NOW)).toBeNull();
    });

    it('B883: отказ принимается и после конца месяца, пока списание не ушло', async () => {
      const { store } = await ready();
      const parent = await paid(store);
      const later = '2026-12-12T10:00:00.000Z';
      expect(await store.cancelRenewal('u1', later)).toMatchObject({ autoRenew: false, nextChargeAt: null });
      expect(await store.listDueSubscriptions(later, 10)).toEqual([]);
      expect(
        await store.reserveRenewal({
          userId: 'u1', planId: 'pro', amountKopecks: 199_000, parentInvoiceId: parent,
          periodEnd: MONTH_LATER, testMode: true, now: later,
        }),
      ).toEqual({ kind: 'not_due' });
    });

    it('B883: отказ по обращению в поддержку пишет исполнителем администратора; повтор ничего не меняет', async () => {
      const harness = await ready();
      await harness.addUser('operator');
      await paid(harness.store);
      expect(await harness.store.cancelRenewal('u1', NOW, 'operator')).toMatchObject({ autoRenew: false, nextChargeAt: null });
      expect(await harness.store.cancelRenewal('u1', NOW, 'operator')).toMatchObject({ autoRenew: false });
      expect(await harness.cancellationsOf('u1')).toEqual([{ actorUserId: 'operator', detailCode: 'operator_request' }]);
    });

    it('B883: отказ самого кандидата записан как его просьба', async () => {
      const harness = await ready();
      await paid(harness.store);
      await harness.store.cancelRenewal('u1', NOW);
      expect(await harness.cancellationsOf('u1')).toEqual([{ actorUserId: 'u1', detailCode: 'candidate_request' }]);
    });

    it('B883: напоминание называет цену из согласия, а не подорожавшую', async () => {
      const { store } = await ready();
      await paid(store, { amountKopecks: 171_000, price: { currency: 'USD', priceMinor: 1_900, fxRate: 90, fxRateDate: '2026-11-10' } });
      const [reminder] = await store.claimDueRenewalReminders({
        now: '2026-12-09T10:00:00.000Z', dueBefore: MONTH_LATER, limit: 10, emailVerificationRequired: false,
      });
      expect(reminder).toMatchObject({ planId: 'pro', currency: 'USD', priceMinor: 1_900 });
    });

    it('отмена автопродления одновременно с отказом списания и оплатой не взаимоблокируются', async () => {
      const harness = await setup();
      for (let round = 0; round < 8; round += 1) {
        const userId = `race-${round}`;
        await harness.addUser(userId);
        const parent = await paid(harness.store, { userId });
        const reserved = await harness.store.reserveRenewal({
          userId, planId: 'pro', amountKopecks: 199_000, parentInvoiceId: parent,
          periodEnd: MONTH_LATER, testMode: true, now: MONTH_LATER,
        });
        if (reserved.kind !== 'created') throw new Error(reserved.kind);
        const { invoiceId } = reserved.invoice;
        await Promise.all([
          harness.store.cancelRenewal(userId, NOW),
          round % 2
            ? harness.store.markRenewalFailed(invoiceId, 'provider_rejected', MONTH_LATER)
            : harness.store.applySuccessfulInvoice({ invoiceId, paymentMethod: null, paidAt: MONTH_LATER }),
        ]);
      }
    });

    it('напоминание о продлении захватывается одним проходом и после отправки не повторяется', async () => {
      const { store } = await ready();
      await paid(store);
      const claim = { now: '2026-12-09T10:00:00.000Z', dueBefore: MONTH_LATER, limit: 10, emailVerificationRequired: false };
      const claimed = await Promise.all([store.claimDueRenewalReminders(claim), store.claimDueRenewalReminders(claim)]);
      expect(claimed.flat()).toHaveLength(1);
      expect(claimed.flat()[0]).toMatchObject({ email: 'u1@example.com', planId: 'pro', periodEnd: MONTH_LATER });
      await store.finishRenewalReminder({ userId: 'u1', periodEnd: MONTH_LATER, success: true, now: claim.now });
      expect(await store.claimDueRenewalReminders({ ...claim, now: '2026-12-09T12:00:00.000Z' })).toEqual([]);
    });

    it('брошенный разовый счёт запирает другой тариф 30 минут; открытая ссылка предлагается снова', async () => {
      const { store } = await ready();
      const first = await store.reserveCheckout(checkout({ autoRenewOptIn: false }));
      if (first.kind !== 'created') throw new Error(first.kind);
      await store.setCheckoutUrl(first.invoice.invoiceId, 'https://auth.robokassa.ru/x', NOW);
      const soon = '2026-11-10T10:20:00.000Z';
      const later = '2026-11-10T10:31:00.000Z';
      expect((await store.openPayment('u1', soon))?.invoiceId).toBe(first.invoice.invoiceId);
      expect(await store.openPayment('u1', later)).toBeNull();
      expect((await store.findOpenCheckout('u1', 'pro', rubles(199_000), true))?.invoiceId).toBe(first.invoice.invoiceId);
      expect(await store.findOpenCheckout('u1', 'max', rubles(199_000), true)).toBeNull();
      const other = checkout({ planId: 'max', amountKopecks: 590_000, idempotencyKey: 'key-2', now: later });
      expect((await store.reserveCheckout(other)).kind).toBe('created');
    });

    it.each([
      ['сначала дорогой', ['max', 'pro']],
      ['сначала дешёвый', ['pro', 'max']],
    ] as const)('оплачены два счёта, %s: остаётся старший тариф, вторая помечена', async (_name, order) => {
      const { store } = await ready();
      const price = { basic: 99_000, pro: 199_000, max: 590_000 };
      const invoices: Record<string, number> = {};
      for (const [index, planId] of (['pro', 'max'] as const).entries()) {
        const at = `2026-11-10T1${index}:00:00.000Z`;
        const reserved = await store.reserveCheckout(
          checkout({ planId, amountKopecks: price[planId], idempotencyKey: planId, autoRenewOptIn: false, now: at }),
        );
        if (reserved.kind !== 'created') throw new Error(reserved.kind);
        invoices[planId] = reserved.invoice.invoiceId;
      }
      const results: string[] = [];
      for (const [index, planId] of order.entries()) {
        const paidAt = `2026-11-10T1${index + 2}:00:00.000Z`;
        results.push(await store.applySuccessfulInvoice({ invoiceId: invoices[planId]!, paymentMethod: null, paidAt }));
      }
      expect(results).toEqual(['applied', 'applied_overlap']);
      expect((await store.getSubscription('u1', NOW))?.planId).toBe('max');
      // Открытая ссылка, выставленная до последней оплаты, больше не предлагается.
      expect(await store.findOpenCheckout('u1', 'pro', rubles(price.pro), true)).toBeNull();
    });

    it('повышение пересчитывает остаток старого тарифа по цене', async () => {
      const { store } = await ready();
      await paid(store, { planId: 'basic', amountKopecks: 99_000 });
      await paid(store, { planId: 'pro', amountKopecks: 240_000, idempotencyKey: 'key-up' });
      // 30 дней Standard по 990 ₽ — это 13 суток Pro по 2 400 ₽.
      expect((await store.getSubscription('u1', NOW))?.currentPeriodEndsAt).toBe('2026-12-23T10:00:00.000Z');
    });

    const dollars = (priceMinor: number) =>
      ({ currency: 'USD', priceMinor, fxRate: 90, fxRateDate: '2026-11-10' }) as const;

    it('B971: оплаченный срок называет валюту своего счёта', async () => {
      const { store } = await ready();
      expect(await store.paidTermCurrency('u1', NOW)).toBeNull();
      await paid(store, { planId: 'basic', amountKopecks: 171_000, price: dollars(1_900) });
      expect(await store.paidTermCurrency('u1', NOW)).toBe('USD');
      expect(await store.paidTermCurrency('u1', '2027-06-01T00:00:00.000Z')).toBeNull();
    });

    it('долларовый срок при повышении пересчитывается по долларовым ценам', async () => {
      const { store } = await ready();
      await paid(store, { planId: 'basic', amountKopecks: 171_000, price: dollars(1_900) });
      await paid(store, { planId: 'pro', amountKopecks: 351_000, price: dollars(3_900), idempotencyKey: 'key-up' });
      // 30 дней Standard по $19 — это 15 суток Pro по $39.
      expect((await store.getSubscription('u1', NOW))?.currentPeriodEndsAt).toBe('2026-12-25T10:00:00.000Z');
    });

    it('счёт помнит цену и курс; повтор по ключу сверяется с ценой, а не с рублями', async () => {
      const { store } = await ready();
      const usd = checkout({ amountKopecks: 351_000, price: dollars(3_900) });
      const first = await store.reserveCheckout(usd);
      if (first.kind !== 'created') throw new Error(first.kind);
      expect(first.invoice).toMatchObject({ priceCurrency: 'USD', priceMinor: 3_900, fxRate: 90 });
      expect(first.invoice.legalVersion).toBeTruthy();
      await store.setCheckoutUrl(first.invoice.invoiceId, 'https://auth.robokassa.ru/x', NOW);
      // Курс за это время изменился — сумма счёта остаётся прежней.
      expect((await store.reserveCheckout({ ...usd, amountKopecks: 360_000 })).kind).toBe('existing');
      expect((await store.reserveCheckout(checkout())).kind).toBe('conflict');
      expect(await store.checkoutPriceByKey('u1', 'key-1')).toMatchObject({ currency: 'USD', amountKopecks: 351_000 });
      expect(await store.checkoutPriceByKey('u1', 'none')).toBeNull();
    });

    it('без курса долларовая подписка не занимает очередь списаний; напоминание называет доллары', async () => {
      const { store } = await ready();
      await paid(store, { amountKopecks: 351_000, price: dollars(3_900) });
      expect(await store.listDueSubscriptions(MONTH_LATER, 10, { dollarsFrom: null })).toEqual([]);
      expect(await store.listDueSubscriptions(MONTH_LATER, 10, { dollarsFrom: NOW })).toHaveLength(1);
      const [reminder] = await store.claimDueRenewalReminders({
        now: '2026-12-09T10:00:00.000Z', dueBefore: MONTH_LATER, limit: 10, emailVerificationRequired: false,
      });
      expect(reminder).toMatchObject({ currency: 'USD', priceMinor: 3_900, interfaceLanguage: null });
      expect(reminder?.username).toBeTruthy();
    });

    /** Standard с автопродлением, списание за декабрь уже отправлено, а человек доплачивает на странице банка. */
    async function renewalBesideUpgrade(store: BillingStore, upgradePlan: 'max' | 'basic', optIn = false) {
      const price = { basic: 99_000, max: 590_000 };
      const parent = await paid(store, { planId: 'basic', amountKopecks: price.basic });
      const upgrade = await store.reserveCheckout(
        checkout({ planId: upgradePlan, amountKopecks: price[upgradePlan], idempotencyKey: 'up',
          autoRenewOptIn: optIn, now: '2026-12-10T09:20:00.000Z' }),
      );
      const renewal = await store.reserveRenewal({
        userId: 'u1', planId: 'basic', amountKopecks: price.basic, parentInvoiceId: parent,
        periodEnd: MONTH_LATER, testMode: true, now: MONTH_LATER,
      });
      if (upgrade.kind !== 'created' || renewal.kind !== 'created') throw new Error('setup');
      await store.markRenewalProcessing(renewal.invoice.invoiceId, 'provider_operation_created', MONTH_LATER);
      const pay = (invoiceId: number, paidAt: string) =>
        store.applySuccessfulInvoice({ invoiceId, paymentMethod: null, paidAt });
      return { upgrade: upgrade.invoice.invoiceId, renewal: renewal.invoice.invoiceId, pay };
    }
    const AFTER = '2026-12-10T10:01:00.000Z';
    const LATER = '2026-12-10T10:02:00.000Z';

    it('позднее списание за старый тариф после повышения его не возвращает', async () => {
      const { store } = await ready();
      const { upgrade, renewal, pay } = await renewalBesideUpgrade(store, 'max');
      await pay(upgrade, AFTER);
      const bought = await store.getSubscription('u1', AFTER);
      expect(await pay(renewal, LATER)).toBe('applied_overlap');
      expect(await store.getSubscription('u1', AFTER)).toEqual(bought);
    });

    it('тот же тариф, оплаченный вручную, старым списанием не укорачивается', async () => {
      const { store } = await ready();
      const { upgrade, renewal, pay } = await renewalBesideUpgrade(store, 'basic');
      await pay(upgrade, '2026-12-10T09:30:00.000Z');
      expect(await pay(renewal, AFTER)).toBe('applied_overlap');
      expect(await store.getSubscription('u1', NOW)).toMatchObject({
        currentPeriodEndsAt: '2027-02-10T10:00:00.000Z', parentInvoiceId: upgrade,
      });
    });

    it('лишний месяц не стирает отметку об отмене автопродления', async () => {
      const { store } = await ready();
      const { upgrade, renewal, pay } = await renewalBesideUpgrade(store, 'basic', true);
      await pay(upgrade, '2026-12-10T09:30:00.000Z');
      const cancelled = await store.cancelRenewal('u1', AFTER);
      expect(cancelled?.cancellationEventId).toBeTruthy();
      await pay(renewal, LATER);
      expect((await store.getSubscription('u1', NOW))?.cancellationEventId).toBe(cancelled?.cancellationEventId);
    });

    it('отказ старого списания не переводит новый тариф в просроченный', async () => {
      const { store } = await ready();
      const { upgrade, renewal, pay } = await renewalBesideUpgrade(store, 'max');
      await pay(upgrade, AFTER);
      await store.markRenewalFailed(renewal, 'provider_rejected', LATER);
      expect(await store.getSubscription('u1', AFTER)).toMatchObject({
        planId: 'max', status: 'active', lastFailureCode: null,
      });
    });

    it('старое списание после конца нового срока не переносит на него согласие на автосписание', async () => {
      const { store } = await ready();
      const { upgrade, renewal, pay } = await renewalBesideUpgrade(store, 'max');
      await pay(upgrade, AFTER);
      await pay(renewal, '2027-03-01T00:00:00.000Z');
      expect(await store.getSubscription('u1', '2027-03-02T00:00:00.000Z')).toMatchObject({
        planId: 'basic', autoRenew: false, nextChargeAt: null,
      });
    });

    it('пока открыта страница разовой оплаты, списание откладывается', async () => {
      const { store } = await ready();
      const parent = await paid(store, { planId: 'basic', amountKopecks: 99_000 });
      await store.reserveCheckout(
        checkout({ planId: 'max', amountKopecks: 590_000, idempotencyKey: 'up', autoRenewOptIn: false,
          now: '2026-12-10T09:50:00.000Z' }),
      );
      const renew = (now: string) =>
        store.reserveRenewal({
          userId: 'u1', planId: 'basic', amountKopecks: 99_000, parentInvoiceId: parent,
          periodEnd: MONTH_LATER, testMode: true, now,
        });
      expect((await renew(MONTH_LATER)).kind).toBe('not_due');
      expect((await renew('2026-12-10T10:21:00.000Z')).kind).toBe('created');
    });

    it('без оплаты тариф free, пробный Pro доступен для показа', async () => {
      const { store } = await ready();
      expect(await store.getEffectivePlan('u1', NOW)).toBe('free');
      expect(await store.getProTrial('u1', NOW)).toMatchObject({ status: 'eligible', startedAt: null });
      await paid(store);
      expect(await store.getEffectivePlan('u1', NOW)).toBe('pro');
      expect((await store.getProTrial('u1', NOW)).status).toBe('unavailable');
    });

    it('аккаунт кандидата: без оплаты Free на календарный месяц, с оплатой — по периоду подписки', async () => {
      const { store, candidateOf } = await ready();
      const candidateId = await candidateOf('u1');
      expect(await store.accountOfCandidate('нет-такого', NOW)).toBeNull();
      expect(await store.accountOfCandidate(candidateId, NOW)).toEqual({
        userId: 'u1', username: 'u1', plan: 'free', unlimited: false, exempt: false, llmAccess: false,
        calendarMonth: true, period: { startedAt: '2026-11-01T00:00:00.000Z', endsAt: '2026-12-01T00:00:00.000Z' },
      });
      await paid(store);
      expect(await store.accountOfCandidate(candidateId, NOW)).toEqual({
        userId: 'u1', username: 'u1', plan: 'pro', unlimited: false, exempt: false, llmAccess: true,
        calendarMonth: false, period: { startedAt: NOW, endsAt: MONTH_LATER },
      });
      const after = await store.accountOfCandidate(candidateId, TWO_MONTHS_LATER);
      expect(after).toMatchObject({ plan: 'free', llmAccess: false, calendarMonth: true });
    });
  });
}
