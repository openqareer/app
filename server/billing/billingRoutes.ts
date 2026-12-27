import { t } from '../../shared/i18n/t';
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { z } from 'zod';
import { BILLING_PLANS } from './billingPlans';
import type { ApplyPaymentResult, BillingInvoice, BillingSubscription } from './sqliteBillingRepository';
import type { AuthPrincipal } from '../auth/authTypes';
import type { RouteDeps } from '../routes/deps';
import {
  authenticateSession,
  csrfError,
  hasSafeMutationOrigin,
  sendError,
  withDeps,
} from '../routes/helpers';
import { requestLanguage } from '../i18n/languageContext';
import { accountInterfaceLanguage } from '../i18n/interfaceLanguageAccess';
import type { PaymentRejection } from './paymentEventStore';
import { receiptPeriods } from './receiptPeriods';
import { renewalPriceMinor } from './renewalPrice';
import { notifyPurchase } from './purchaseNotice';
import type { PaidPlanId } from './robokassaGateway';
import type { BillingStore, CheckoutReservation } from './billingStore';
import type { PriceQuote } from './regionalPricing';
import { TARIFF_PRICES, type PriceCurrency } from '../../shared/tariffPrices';

const checkoutSchema = z
  .object({
    planId: z.enum(['basic', 'pro', 'max']),
    autoRenew: z.boolean(),
    /** Валюта, которую человек видел: сумму не задаёт, только не даёт выставить другую. */
    shownCurrency: z.enum(['RUB', 'USD']).optional(),
  })
  .strict();
const cursorSchema = z
  .object({
    cursor: z.coerce.number().int().positive().optional(),
    limit: z.coerce.number().int().min(1).max(50).default(20),
  })
  .strict();
const invoiceParamsSchema = z.object({ invoiceId: z.coerce.number().int().positive() }).strict();

/** Валюта по сохранённому языку кабинета; кому выбор языка не открыт, тот видит русский. */
async function accountCurrency(
  deps: RouteDeps,
  principal: AuthPrincipal,
  now: string,
): Promise<PriceCurrency> {
  const language = accountInterfaceLanguage(deps.config, principal) ?? 'ru';
  const paidTerm = (await deps.billingStore?.paidTermCurrency(principal.userId, now)) ?? null;
  return deps.regionalPricing?.currencyFor(paidTerm, language) ?? 'RUB';
}

/**
 * Сумма счёта; `null` — долларовую цену сейчас не перевести в рубли. Без курса повтор по
 * уже выставленному счёту берёт его сумму.
 */
async function checkoutQuote(
  deps: RouteDeps,
  request: FastifyRequest,
  principal: AuthPrincipal,
  planId: PaidPlanId,
  idempotencyKey: string,
): Promise<PriceQuote | null> {
  const now = new Date().toISOString();
  const currency = await accountCurrency(deps, principal, now);
  if (deps.regionalPricing) {
    return (
      deps.regionalPricing.quote(planId, currency, now) ??
      await deps.billingStore?.checkoutPriceByKey(principal.userId, idempotencyKey) ??
      null
    );
  }
  const priceMinor = TARIFF_PRICES[planId].RUB;
  return { currency: 'RUB', priceMinor, amountKopecks: priceMinor, fxRate: null, fxRateDate: null };
}

function rateUnavailable(request: FastifyRequest, reply: FastifyReply) {
  request.log.error('billing_fx_rate_unavailable');
  return sendError(
    reply,
    request,
    503,
    'billing_checkout_failed',
    t('Не удалось создать ссылку на оплату.'),
    true,
  );
}

async function billingPrincipal(deps: RouteDeps, request: FastifyRequest, reply: FastifyReply) {
  const principal = await authenticateSession(request, deps.authService, deps.config);
  if (!principal || principal.role !== 'candidate' || !principal.candidate) {
    sendError(reply, request, 401, 'unauthorized', t('Нужна действующая сессия кандидата.'), false);
    return null;
  }
  if (deps.config.emailVerificationRequired === true && principal.emailVerified === false) {
    sendError(reply, request, 403, 'email_unverified', t('Подтвердите email перед оплатой.'), false);
    return null;
  }
  return principal;
}

function checkoutView(invoice: BillingInvoice) {
  return {
    invoiceId: invoice.invoiceId,
    planId: invoice.planId,
    amountKopecks: invoice.amountKopecks,
    currency: 'RUB' as const,
    priceCurrency: invoice.priceCurrency,
    priceMinor: invoice.priceMinor,
    status: invoice.status,
    autoRenew: invoice.autoRenewOptIn,
    paymentUrl: invoice.paymentUrl,
    createdAt: invoice.createdAt,
  };
}

function checkoutResourceUrl(invoiceId: number): string {
  return `/api/v1/candidate/billing/checkouts/${invoiceId}`;
}

/** Уже существующий счёт: тот же ответ, что и при повторе ключа. */
function sendCheckout(request: FastifyRequest, reply: FastifyReply, invoice: BillingInvoice) {
  return reply
    .code(200)
    .header('Location', checkoutResourceUrl(invoice.invoiceId))
    .send({ data: checkoutView(invoice), meta: { requestId: request.id } });
}

/** Без автоплатежей тот же тариф продлевают сами: за 7 дней до конца срока. */
const EARLY_RENEWAL_MS = 7 * 24 * 60 * 60_000;

interface CheckoutRefusal {
  readonly code: string;
  readonly message: string;
  readonly retryable: boolean;
  readonly details?: Record<string, unknown>;
}

const notUpgradeRefusal = (): CheckoutRefusal => ({
  code: 'billing_plan_not_upgrade',
  message: t('Вы уже используете этот тариф или выше.'),
  retryable: false,
});

function isNotUpgrade(subscription: BillingSubscription | null, planId: PaidPlanId, now: Date): boolean {
  if (!subscription) return false;
  if (subscription.planId === planId) {
    if (subscription.status === 'past_due') return false;
    const left = Date.parse(subscription.currentPeriodEndsAt) - now.getTime();
    if (!subscription.autoRenew && left <= EARLY_RENEWAL_MS) return false;
  }
  return BILLING_PLANS[planId].amountKopecks <= BILLING_PLANS[subscription.planId].amountKopecks;
}

const priceChangedRefusal = (): CheckoutRefusal => ({
  code: 'billing_price_changed',
  message: t('Цена изменилась. Проверьте новую и нажмите ещё раз.'),
  retryable: true,
});

const processingRefusal = (): CheckoutRefusal => ({
  code: 'billing_payment_processing',
  message: t('Дождитесь подтверждения текущего платежа.'),
  retryable: true,
});

async function unresolvedRefusal(
  repository: BillingStore,
  userId: string,
  now: Date,
): Promise<CheckoutRefusal | null> {
  const open = await repository.openPayment(userId, now.toISOString());
  if (!open) return null;
  return {
    ...processingRefusal(),
    ...(open.paymentUrl ? { details: { paymentUrl: open.paymentUrl } } : {}),
  };
}

async function createReservedCheckout(
  deps: RouteDeps,
  request: FastifyRequest,
  reply: FastifyReply,
  principal: AuthPrincipal,
  plan: (typeof BILLING_PLANS)[keyof typeof BILLING_PLANS],
  invoice: BillingInvoice,
) {
  const repository = deps.billingStore;
  if (!repository || !deps.robokassaGateway) {
    return sendError(
      reply,
      request,
      503,
      'billing_unavailable',
      t('Оплата временно недоступна.'),
      true,
    );
  }
  try {
    const saved = await saveProviderCheckout(deps, repository, principal, plan, invoice);
    deps.paymentJournal?.record({ kind: 'created', invoiceId: saved.invoiceId });
    return reply
      .code(201)
      .header('Location', checkoutResourceUrl(saved.invoiceId))
      .send({ data: checkoutView(saved), meta: { requestId: request.id } });
  } catch {
    await repository.markCheckoutFailed(invoice.invoiceId, new Date().toISOString());
    deps.paymentJournal?.record({ kind: 'gateway_failed', invoiceId: invoice.invoiceId });
    request.log.error({ invoiceId: invoice.invoiceId }, 'billing_checkout_failed');
    return sendError(
      reply,
      request,
      503,
      'billing_checkout_failed',
      t('Не удалось создать ссылку на оплату.'),
      true,
    );
  }
}

async function saveProviderCheckout(
  deps: RouteDeps,
  repository: BillingStore,
  principal: AuthPrincipal,
  plan: (typeof BILLING_PLANS)[keyof typeof BILLING_PLANS],
  invoice: BillingInvoice,
): Promise<BillingInvoice> {
  const gateway = deps.robokassaGateway;
  if (!gateway) throw new Error('robokassa_not_configured');
  const created = await gateway.createCheckout({
    invoiceId: invoice.invoiceId,
    userId: principal.userId,
    userEmail:
      principal.emailVerified === true
        ? ((await deps.authService.getUser?.(principal.userId))?.email ?? null)
        : null,
    planId: plan.id,
    amountKopecks: invoice.amountKopecks,
    autoRenew: invoice.autoRenewOptIn,
    language: requestLanguage(),
  });
  if (created.invoiceId !== invoice.invoiceId || !isRobokassaPaymentUrl(created.paymentUrl)) {
    throw new Error('robokassa_checkout_response_invalid');
  }
  await repository.setCheckoutUrl(created.invoiceId, created.paymentUrl, new Date().toISOString());
  const saved = await repository.getInvoice(created.invoiceId);
  if (!saved) throw new Error('billing_invoice_missing_after_checkout');
  return saved;
}

/** Точка раньше любого срока: подписка читается без отбора по дате. */
const BEFORE_ANY_PERIOD = new Date(0).toISOString();

/** Месяц кончился, а списание ещё впереди: подписку показываем, иначе её негде отключить. */
async function shownSubscription(store: BillingStore, userId: string, now: string) {
  const current = await store.getSubscription(userId, now);
  if (current) return current;
  const lapsed = await store.getSubscription(userId, BEFORE_ANY_PERIOD);
  return lapsed?.autoRenew && lapsed.status === 'active' ? lapsed : null;
}

async function handleGetBillingSummary(
  deps: RouteDeps,
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const principal = await billingPrincipal(deps, request, reply);
  if (!principal) return;
  if (!deps.billingStore) {
    return sendError(
      reply,
      request,
      503,
      'billing_unavailable',
      t('Управление тарифом временно недоступно.'),
      true,
    );
  }
  const subscription = await shownSubscription(deps.billingStore, principal.userId, new Date().toISOString());
  const agreed = subscription?.autoRenew ? await deps.billingStore.getInvoice(subscription.parentInvoiceId) : null;
  const currentPlan = await deps.billingStore.getEffectivePlan(principal.userId, new Date().toISOString());
  const priceCurrency = await accountCurrency(deps, principal, new Date().toISOString());
  return reply.send({
    data: {
      currentPlan,
      // Кабинет обещает автопродление только по этому признаку.
      recurringApproved: deps.robokassaGateway?.recurringApproved === true,
      subscription: subscription
        ? {
            status: subscription.status,
            currentPeriodEndsAt: subscription.currentPeriodEndsAt,
            nextChargeAt: subscription.nextChargeAt,
            autoRenew: subscription.autoRenew,
            planId: subscription.planId,
            // Сколько спишется: цена из согласия, а не из витрины.
            renewalPrice: agreed
              ? {
                  priceCurrency: agreed.priceCurrency,
                  priceMinor: renewalPriceMinor(subscription.planId, agreed.priceCurrency, agreed.priceMinor),
                }
              : null,
          }
        : null,
      // Цена для показа — в валюте аккаунта; `amountKopecks` остаётся рублёвой ценой тарифа.
      priceCurrency,
      plans: Object.values(BILLING_PLANS).map((plan) => ({
        ...plan,
        priceCurrency,
        priceMinor: TARIFF_PRICES[plan.id][priceCurrency],
      })),
    },
    meta: { requestId: request.id },
  });
}

async function handleGetCheckout(deps: RouteDeps, request: FastifyRequest, reply: FastifyReply) {
  const principal = await billingPrincipal(deps, request, reply);
  if (!principal) return;
  if (!deps.billingStore) {
    return sendError(
      reply,
      request,
      503,
      'billing_unavailable',
      t('Состояние оплаты временно недоступно.'),
      true,
    );
  }
  const parsed = invoiceParamsSchema.safeParse(request.params);
  if (!parsed.success)
    return sendError(
      reply,
      request,
      400,
      'billing_invoice_id_invalid',
      t('Проверьте номер заказа.'),
      false,
    );
  const invoice = await deps.billingStore.getInvoiceForUser(principal.userId, parsed.data.invoiceId);
  if (!invoice)
    return sendError(reply, request, 404, 'billing_checkout_not_found', t('Заказ не найден.'), false);
  return reply.send({ data: checkoutView(invoice), meta: { requestId: request.id } });
}

function parseCheckoutIdempotencyKey(request: FastifyRequest, reply: FastifyReply): string | null {
  const value = request.headers['idempotency-key'];
  if (
    typeof value === 'string' &&
    value.length >= 8 &&
    value.length <= 128 &&
    /^[\w:.-]+$/u.test(value)
  ) {
    return value;
  }
  sendError(
    reply,
    request,
    400,
    'idempotency_key_required',
    t('Передайте корректный Idempotency-Key.'),
    false,
  );
  return null;
}

function parseCheckoutBody(request: FastifyRequest, reply: FastifyReply) {
  const parsed = checkoutSchema.safeParse(request.body);
  if (parsed.success) return parsed.data;
  sendError(
    reply,
    request,
    400,
    'billing_checkout_invalid',
    t('Выберите доступный платный тариф.'),
    false,
  );
  return null;
}

/** Отказ или уже открытая ссылка вместо нового счёта; повтор своего ключа идёт дальше. */
async function answerBeforeReserve(
  request: FastifyRequest,
  reply: FastifyReply,
  repository: BillingStore,
  input: {
    readonly userId: string;
    readonly plan: (typeof BILLING_PLANS)[keyof typeof BILLING_PLANS];
    readonly idempotencyKey: string;
    readonly autoRenew: boolean;
    readonly testMode: boolean;
    readonly price: PriceQuote;
    readonly shownCurrency: PriceCurrency | undefined;
  },
  // Именно boolean: `reply` — thenable, `await` на нём дал бы undefined и счёт создавался бы дальше.
): Promise<boolean> {
  const { userId, plan } = input;
  if (input.shownCurrency && input.shownCurrency !== input.price.currency) {
    sendRefusal(request, reply, priceChangedRefusal());
    return true;
  }
  if (await repository.hasCheckoutForIdempotencyKey(userId, input.idempotencyKey)) return false;
  const now = new Date();
  const subscription = await repository.getSubscription(userId, now.toISOString());
  let refusal = isNotUpgrade(subscription, plan.id, now) ? notUpgradeRefusal() : null;
  if (!refusal && !input.autoRenew) {
    const open = await repository.findOpenCheckout(userId, plan.id, input.price, input.testMode);
    if (open) {
      sendCheckout(request, reply, open);
      return true;
    }
  }
  refusal ??= await unresolvedRefusal(repository, userId, now);
  if (refusal) sendRefusal(request, reply, refusal);
  return Boolean(refusal);
}

function sendRefusal(request: FastifyRequest, reply: FastifyReply, refusal: CheckoutRefusal) {
  const { code, message, retryable, details } = refusal;
  return sendError(reply, request, 409, code, message, retryable, undefined, details);
}

async function handleCreateCheckout(deps: RouteDeps, request: FastifyRequest, reply: FastifyReply) {
  if (!hasSafeMutationOrigin(request, deps.config)) return csrfError(request, reply);
  const principal = await billingPrincipal(deps, request, reply);
  if (!principal) return;
  const idempotencyKey = parseCheckoutIdempotencyKey(request, reply);
  if (!idempotencyKey) return;
  const checkout = parseCheckoutBody(request, reply);
  if (!checkout) return;
  const repository = deps.billingStore;
  const gateway = deps.robokassaGateway;
  if (!repository || !gateway) {
    return sendError(
      reply,
      request,
      503,
      'billing_unavailable',
      t('Оплата временно недоступна.'),
      true,
    );
  }
  if (checkout.autoRenew && !gateway.recurringApproved) {
    return sendError(
      reply,
      request,
      409,
      'billing_auto_renew_unavailable',
      t('Автопродление пока недоступно. Оплатите тариф на месяц.'),
      false,
    );
  }
  const plan = BILLING_PLANS[checkout.planId];
  const price = await checkoutQuote(deps, request, principal, plan.id, idempotencyKey);
  if (!price) return rateUnavailable(request, reply);
  const answered = await answerBeforeReserve(request, reply, repository, {
    userId: principal.userId, plan, idempotencyKey, autoRenew: checkout.autoRenew, testMode: gateway.testMode, price, shownCurrency: checkout.shownCurrency,
  });
  if (answered) return reply;
  const reservation = await repository.reserveCheckout({
    userId: principal.userId,
    planId: plan.id,
    amountKopecks: price.amountKopecks,
    price,
    autoRenewOptIn: checkout.autoRenew,
    idempotencyKey,
    testMode: gateway.testMode,
    now: new Date().toISOString(),
    refuses: (current) => isNotUpgrade(current, plan.id, new Date()),
  });
  return respondToCheckoutReservation(deps, request, reply, principal, plan, reservation);
}

async function respondToCheckoutReservation(
  deps: RouteDeps,
  request: FastifyRequest,
  reply: FastifyReply,
  principal: AuthPrincipal,
  plan: (typeof BILLING_PLANS)[keyof typeof BILLING_PLANS],
  reservation: CheckoutReservation,
) {
  if (reservation.kind === 'refused') return sendRefusal(request, reply, notUpgradeRefusal());
  if (reservation.kind === 'unresolved') {
    // Счёт успели создать между проверкой и записью.
    const refusal = deps.billingStore && (await unresolvedRefusal(deps.billingStore, principal.userId, new Date()));
    return sendRefusal(request, reply, refusal || processingRefusal());
  }
  if (reservation.kind === 'conflict') {
    return sendError(
      reply,
      request,
      409,
      'idempotency_key_reused',
      t('Этот ключ уже использован для другого тарифа.'),
      false,
    );
  }
  if (reservation.kind === 'in_progress') {
    return sendError(
      reply,
      request,
      409,
      'checkout_in_progress',
      t('Создание ссылки на оплату ещё выполняется.'),
      true,
    );
  }
  if (reservation.kind === 'existing') {
    if (reservation.invoice.status === 'failed') {
      return sendError(
        reply,
        request,
        409,
        'checkout_failed_retry_new_key',
        t('Оплата не началась. Создайте новый заказ.'),
        false,
      );
    }
    return sendCheckout(request, reply, reservation.invoice);
  }

  return createReservedCheckout(deps, request, reply, principal, plan, reservation.invoice);
}

async function handleListReceipts(deps: RouteDeps, request: FastifyRequest, reply: FastifyReply) {
  const principal = await billingPrincipal(deps, request, reply);
  if (!principal) return;
  if (!deps.billingStore) {
    return sendError(
      reply,
      request,
      503,
      'billing_unavailable',
      t('История платежей временно недоступна.'),
      true,
    );
  }
  const parsed = cursorSchema.safeParse(request.query);
  if (!parsed.success)
    return sendError(
      reply,
      request,
      400,
      'billing_receipts_query_invalid',
      t('Проверьте параметры списка чеков.'),
      false,
    );
  const rows = await deps.billingStore.listReceipts(principal.userId, parsed.data);
  const last = rows.at(-1);
  const periods = receiptPeriods(await deps.billingStore.listPaidInvoices(principal.userId));
  return reply.send({
    data: rows.map((invoice) => ({
      periodStart: periods.get(invoice.invoiceId)?.start ?? null,
      periodEnd: periods.get(invoice.invoiceId)?.end ?? null,
      invoiceId: invoice.invoiceId,
      planId: invoice.planId,
      amountKopecks: invoice.amountKopecks,
      currency: 'RUB' as const,
      priceCurrency: invoice.priceCurrency,
      priceMinor: invoice.priceMinor,
      paidAt: invoice.paidAt,
      paymentMethod: invoice.paymentMethod,
      receiptUrl: invoice.receiptUrl,
      receiptStatus: invoice.receiptStatus,
      fiscalDocumentNumber: invoice.fiscalDocumentNumber,
      fiscalDate: invoice.fiscalDate,
    })),
    meta: {
      requestId: request.id,
      nextCursor: rows.length === parsed.data.limit && last ? String(last.invoiceId) : null,
    },
  });
}

async function handleCancelRenewal(deps: RouteDeps, request: FastifyRequest, reply: FastifyReply) {
  if (!hasSafeMutationOrigin(request, deps.config)) return csrfError(request, reply);
  const principal = await billingPrincipal(deps, request, reply);
  if (!principal) return;
  if (!deps.billingStore) {
    return sendError(
      reply,
      request,
      503,
      'billing_unavailable',
      t('Управление подпиской временно недоступно.'),
      true,
    );
  }
  const subscription = await deps.billingStore.cancelRenewal(
    principal.userId,
    new Date().toISOString(),
  );
  if (!subscription) {
    return sendError(
      reply,
      request,
      404,
      'billing_subscription_not_found',
      t('Активная подписка не найдена.'),
      false,
    );
  }
  return reply.send({
    data: {
      planId: subscription.planId,
      status: subscription.status,
      currentPeriodEndsAt: subscription.currentPeriodEndsAt,
      nextChargeAt: null,
      autoRenew: false,
      cancellationEventId: subscription.cancellationEventId,
    },
    meta: { requestId: request.id },
  });
}

async function handleRobokassaResult(
  deps: RouteDeps,
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const params = callbackParams(request);
  const invoiceId = parsePositiveInvoiceId(params.get('InvId') ?? params.get('InvID'));
  const outSum = params.get('OutSum');
  const signatureValue = params.get('SignatureValue');
  if (invoiceId === null || !outSum || !signatureValue) {
    return callbackText(reply, 400, 'bad request');
  }
  if (!deps.billingStore || !deps.robokassaGateway) {
    return callbackText(reply, 503, 'not configured');
  }
  const invoice = await deps.billingStore.getInvoice(invoiceId);
  const rejected = (reason: PaymentRejection) =>
    deps.paymentJournal?.record({ kind: 'result_rejected', reason, invoiceId });
  if (!invoice) {
    rejected('unknown_invoice');
    return callbackText(reply, 404, 'unknown invoice');
  }
  if (
    !deps.robokassaGateway.verifyResultSignature({
      invoiceId,
      outSum,
      signatureValue,
      testMode: invoice.testMode,
    })
  ) {
    request.log.warn({ invoiceId }, 'billing_result_bad_signature');
    rejected('bad_signature');
    return callbackText(reply, 403, 'bad signature');
  }
  const amountKopecks = parseOutSumToKopecks(outSum);
  if (amountKopecks !== invoice.amountKopecks) {
    request.log.warn({ invoiceId }, 'billing_result_amount_mismatch');
    rejected('amount_mismatch');
    return callbackText(reply, 409, 'amount mismatch');
  }
  const result = await deps.billingStore.applySuccessfulInvoice({
    invoiceId,
    paymentMethod: null,
    paidAt: new Date().toISOString(),
  });
  return answerApplied(deps, request, reply, invoice, result);
}

/** Ответ Робокассе, события владельцу и уведомление клиенту по итогу зачёта оплаты. */
async function answerApplied(
  deps: RouteDeps,
  request: FastifyRequest,
  reply: FastifyReply,
  invoice: BillingInvoice,
  result: ApplyPaymentResult,
) {
  const { invoiceId } = invoice;
  if (result === 'not_found') return callbackText(reply, 404, 'unknown invoice');
  if (result === 'not_pending') {
    // Подпись верна — деньги получены, а тариф не включён: это разбирают руками.
    request.log.error({ invoiceId, status: invoice.status }, 'billing_result_paid_but_not_payable');
    deps.paymentJournal?.record({ kind: 'result_rejected', reason: 'not_payable', invoiceId });
    return callbackText(reply, 409, 'invoice is not payable');
  }
  // Повтор уведомления второго события не создаёт, но досоздаёт потерянное.
  deps.paymentJournal?.record({ kind: 'paid', invoiceId });
  if (result === 'applied_overlap') deps.paymentJournal?.record({ kind: 'second_payment', invoiceId });
  await notifyPurchase(deps, request, invoice);
  request.log.info({ invoiceId, result }, 'billing_result_applied');
  return callbackText(reply, 200, `OK${invoiceId}`);
}

function callbackParams(request: FastifyRequest): URLSearchParams {
  const query = request.query;
  const params = new URLSearchParams();
  if (typeof query === 'object' && query !== null) {
    for (const [key, value] of Object.entries(query)) {
      if (typeof value === 'string' || typeof value === 'number') params.set(key, String(value));
    }
  }
  const body = request.body;
  if (body instanceof URLSearchParams) {
    for (const [key, value] of body.entries()) params.set(key, value);
  } else if (typeof body === 'string') {
    for (const [key, value] of new URLSearchParams(body).entries()) params.set(key, value);
  } else if (typeof body === 'object' && body !== null) {
    for (const [key, value] of Object.entries(body)) {
      if (typeof value === 'string' || typeof value === 'number') params.set(key, String(value));
    }
  }
  return params;
}

function parsePositiveInvoiceId(value: string | null): number | null {
  if (!value || !/^\d{1,12}$/u.test(value)) return null;
  const invoiceId = Number(value);
  return Number.isSafeInteger(invoiceId) && invoiceId > 0 ? invoiceId : null;
}

function parseOutSumToKopecks(value: string): number | null {
  const normalized = value.trim().replace(',', '.');
  if (!/^\d+(?:\.\d{1,6})?$/u.test(normalized)) return null;
  const [whole = '', fraction = ''] = normalized.split('.');
  const micros = fraction.padEnd(6, '0');
  if (micros.slice(2) !== '0000') return null;
  const result = Number(whole) * 100 + Number(micros.slice(0, 2));
  return Number.isSafeInteger(result) ? result : null;
}

function callbackText(reply: FastifyReply, statusCode: number, body: string): FastifyReply {
  return reply.code(statusCode).type('text/plain; charset=utf-8').send(body);
}

function isRobokassaPaymentUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && url.hostname === 'auth.robokassa.ru';
  } catch {
    return false;
  }
}

async function handleGetProTrial(deps: RouteDeps, request: FastifyRequest, reply: FastifyReply) {
  const principal = await billingPrincipal(deps, request, reply);
  if (!principal) return;
  if (!deps.billingStore) return sendError(reply, request, 503, 'billing_unavailable', t('Пробный Pro временно недоступен. Попробуйте позже.'), true);
  reply.header('Cache-Control', 'no-store');
  return reply.send({ data: await deps.billingStore.getProTrial(principal.userId, new Date().toISOString()), meta: { requestId: request.id } });
}

// B571: new trials are discontinued; running trials expire on their own via hasActiveProTrial.
async function handleActivateProTrial(
  deps: RouteDeps,
  request: FastifyRequest,
  reply: FastifyReply,
) {
  if (!hasSafeMutationOrigin(request, deps.config)) return csrfError(request, reply);
  const principal = await billingPrincipal(deps, request, reply);
  if (!principal) return;
  reply.header('Cache-Control', 'no-store');
  return sendError(reply, request, 410, 'pro_trial_discontinued', t('Пробный период больше не предоставляется'), false);
}

export function registerBillingRoutes(app: FastifyInstance, deps: RouteDeps): void {
  app.get('/api/v1/candidate/billing/trial', withDeps(deps, handleGetProTrial));
  app.post('/api/v1/candidate/billing/trial', { config: { rateLimit: { max: 10, timeWindow: '1 hour' } } }, withDeps(deps, handleActivateProTrial));
  app.get('/api/v1/candidate/billing', withDeps(deps, handleGetBillingSummary));
  app.get('/api/v1/candidate/billing/checkouts/:invoiceId', withDeps(deps, handleGetCheckout));
  app.post(
    '/api/v1/candidate/billing/checkouts',
    { config: { rateLimit: { max: 5, timeWindow: '1 hour' } } },
    withDeps(deps, handleCreateCheckout),
  );
  app.get('/api/v1/candidate/billing/receipts', withDeps(deps, handleListReceipts));
  app.post(
    '/api/v1/candidate/billing/subscription/cancel-renewal',
    { config: { rateLimit: { max: 10, timeWindow: '1 hour' } } },
    withDeps(deps, handleCancelRenewal),
  );
  // Адрес открыт всему интернету и на каждый запрос читает и пишет базу.
  const config = { rateLimit: { max: 60, timeWindow: '1 minute' } };
  app.post('/api/v1/billing/robokassa/result', { config }, withDeps(deps, handleRobokassaResult));
  app.get('/api/v1/billing/robokassa/result', { config }, withDeps(deps, handleRobokassaResult));
}
