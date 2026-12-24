/**
 * B881: цена в валюте региона. Счёт всегда в рублях: долларовая цена умножается на курс ЦБ
 * на момент создания счёта. Здесь же — какой валюта у аккаунта и когда курсу нельзя верить.
 */
import { DatabaseSync } from 'node:sqlite';
import { TARIFF_PRICES, type PriceCurrency } from '../../shared/tariffPrices';
import { scoreUserRegion } from '../../shared/userRegionScale';
import { signalsFromRequest } from '../auth/userRegion/userRegionSignals';
import { applySqliteBusyTimeout } from '../data/sqliteBusyTimeout';
import type { PaidPlanId } from './robokassaGateway';

/** Показ и счёт в валюте региона включаются вместе с ценами на экранах. */
export const REGION_PRICING_ENABLED = true;

export interface InvoicePrice {
  readonly currency: PriceCurrency;
  readonly priceMinor: number;
  readonly fxRate: number | null;
  readonly fxRateDate: string | null;
}

export interface PriceQuote extends InvoicePrice {
  readonly amountKopecks: number;
}

export interface PricedAccount {
  readonly userId: string;
  readonly candidateId: string | null;
  /** Админ под чужим входом: показываем валюту, но за человека её не закрепляем. */
  readonly readOnly?: boolean;
}

export interface PricingAlert {
  readonly text: string;
  /** Отмечает, что владелец это получил; до того сообщение остаётся в очереди. */
  readonly sent: () => void;
}

const DAY_MS = 86_400_000;
/** Курс забирают раз в сутки; в праздники ЦБ дата курса не меняется до двух недель. */
const MAX_FETCH_AGE_MS = 3 * DAY_MS;
const MAX_RATE_DATE_AGE_MS = 16 * DAY_MS;
/** Ошибка источника не должна выставить $19 за 10 рублей. */
const MAX_DAILY_MOVE = 0.2;
const MAX_MOVE_DAYS = 5;
/** Рублей за доллар вне этих границ — ошибка источника, в том числе в самом первом курсе. */
const MIN_PLAUSIBLE_RATE = 40;
const MAX_PLAUSIBLE_RATE = 250;

const RU_EVIDENCE = new Set([
  'language:ru',
  'locale:ru',
  'ip:ru',
  'email:ru-domain',
  'profile:ru',
  'currency:ru',
]);

/**
 * Регион (B861) при сомнении — Россия, потому что решает, где хранить данные. Цене такая
 * осторожность не нужна: язык не русский и о России не говорит ничего — это покупатель из-за рубежа.
 */
function looksForeign(fired: readonly string[]): boolean {
  return fired.includes('language:non-ru') && !fired.some((key) => RU_EVIDENCE.has(key));
}

interface RateRow {
  rate: number;
  date: string;
  fetchedAt: string;
}

interface GuardRow {
  rate: number;
  acceptedAt: string;
  jumpRate: number | null;
  jumpAlerted: number;
  lowAlerted: number;
  staleAlerted: number;
}

export interface RegionalPricingOptions {
  readonly databasePath: string;
  readonly enabled?: boolean;
  readonly ipCountryOf?: (ip: string) => string | null;
}

export class RegionalPricing {
  private readonly database: DatabaseSync;
  readonly enabled: boolean;
  private readonly ipCountryOf: (ip: string) => string | null;

  constructor(options: RegionalPricingOptions) {
    this.database = new DatabaseSync(options.databasePath, {
      timeout: 5_000,
      enableForeignKeyConstraints: true,
      defensive: true,
    });
    applySqliteBusyTimeout(this.database);
    this.enabled = options.enabled ?? REGION_PRICING_ENABLED;
    this.ipCountryOf = options.ipCountryOf ?? (() => null);
  }

  close(): void {
    this.database.close();
  }

  /** `null` — долларовую цену сейчас не выставить: курса нет, он старый или скакнул. */
  quote(
    planId: PaidPlanId,
    currency: PriceCurrency,
    now: string,
    priceMinor: number = TARIFF_PRICES[planId][currency],
  ): PriceQuote | null {
    if (currency === 'RUB') {
      return { currency, priceMinor, amountKopecks: priceMinor, fxRate: null, fxRateDate: null };
    }
    const rate = this.trustedRate(now);
    if (!rate) return null;
    // Центы × рублей за доллар = копейки.
    const amountKopecks = Math.round(priceMinor * rate.rate);
    return { currency, priceMinor, amountKopecks, fxRate: rate.rate, fxRateDate: rate.date };
  }

  /**
   * Порядок: оплаченный срок, регион аккаунта (B861), запомненная валюта, оценка по запросу.
   * Найденное по IP запоминается, чтобы поездка не меняла цену.
   */
  currencyFor(
    account: PricedAccount,
    ip: string | null,
    now: string,
    remembered: PriceCurrency | null = null,
    acceptLanguage: string | null = null,
  ): PriceCurrency {
    if (!this.enabled) return 'RUB';
    return (
      this.paidTermCurrency(account.userId, now) ??
      this.regionCurrency(account, remembered, now) ??
      this.lockedCurrency(account.userId) ??
      // Увиденное гостем на сайте не меняется от регистрации в другой стране.
      this.lock(account, remembered ?? this.guestCurrency(ip, acceptLanguage), now)
    );
  }

  /** Сообщения владельцу о курсе: по одному на случай, пока курс не вернётся. */
  pendingAlerts(now: string): PricingAlert[] {
    if (!this.enabled) return [];
    const rate = this.trustedRate(now);
    const guard = this.guard();
    if (!guard) return [];
    const alerts: PricingAlert[] = [];
    if (!this.storedRate(now) && !guard.staleAlerted) {
      alerts.push({
        text:
          'Оплата в долларах остановлена: курс доллара не обновляется или выглядит неверным. ' +
          'Проверьте загрузку курса ЦБ.',
        sent: () => this.markAlerted('stale_alerted'),
      });
    }
    if (guard.jumpRate !== null && !guard.jumpAlerted) {
      alerts.push({
        text:
          `Оплата в долларах остановлена: курс доллара ${guard.jumpRate} ₽ вместо ${guard.rate} ₽. ` +
          'Проверьте источник курса.',
        sent: () => this.markAlerted('jump_alerted'),
      });
    }
    if (rate) alerts.push(...this.lowPriceAlert(rate.rate, guard));
    return alerts;
  }

  private lowPriceAlert(rate: number, guard: GuardRow): PricingAlert[] {
    const below = Object.values(TARIFF_PRICES).some(
      (price) => Math.round(price.USD * rate) < price.RUB,
    );
    if (!below) {
      if (guard.lowAlerted) this.markAlerted('low_alerted', false);
      return [];
    }
    if (guard.lowAlerted) return [];
    return [
      {
        text: `Долларовая цена в рублях стала ниже российской: курс ${rate} ₽. Цены не меняются сами.`,
        sent: () => this.markAlerted('low_alerted'),
      },
    ];
  }

  private markAlerted(
    column: 'jump_alerted' | 'low_alerted' | 'stale_alerted',
    value = true,
  ): void {
    this.database
      .prepare(`UPDATE billing_fx_guard SET ${column} = ? WHERE code = 'USD'`)
      .run(value ? 1 : 0);
  }

  private guard(): GuardRow | null {
    const row = this.database
      .prepare(
        `SELECT rate, accepted_at AS acceptedAt, jump_rate AS jumpRate, jump_alerted AS jumpAlerted,
           low_alerted AS lowAlerted, stale_alerted AS staleAlerted FROM billing_fx_guard WHERE code = 'USD'`,
      )
      .get() as GuardRow | undefined;
    return row ?? null;
  }

  private storedRate(now: string): RateRow | null {
    const exists = this.database
      .prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'currency_rates'")
      .get();
    if (!exists) return null;
    const row = this.database
      .prepare(
        `SELECT rub_per_unit AS rate, rate_date AS date, fetched_at AS fetchedAt
         FROM currency_rates WHERE code = 'USD'`,
      )
      .get() as RateRow | undefined;
    if (!row || !(row.rate >= MIN_PLAUSIBLE_RATE && row.rate <= MAX_PLAUSIBLE_RATE)) return null;
    const at = Date.parse(now);
    const fresh =
      at - Date.parse(row.fetchedAt) <= MAX_FETCH_AGE_MS &&
      at - Date.parse(`${row.date}T00:00:00.000Z`) <= MAX_RATE_DATE_AGE_MS;
    return fresh ? row : null;
  }

  private trustedRate(now: string): RateRow | null {
    const next = this.storedRate(now);
    if (!next) return null;
    const previous = this.guard();
    if (previous) {
      const days = Math.ceil((Date.parse(now) - Date.parse(previous.acceptedAt)) / DAY_MS);
      // После замеченного скачка допуск не растёт: иначе ошибочный курс прошёл бы через пару дней.
      const allowed =
        previous.jumpRate === null
          ? MAX_DAILY_MOVE * Math.min(Math.max(days, 1), MAX_MOVE_DAYS)
          : MAX_DAILY_MOVE;
      const move = Math.max(next.rate / previous.rate, previous.rate / next.rate) - 1;
      if (move > allowed) {
        this.database
          .prepare("UPDATE billing_fx_guard SET jump_rate = ? WHERE code = 'USD'")
          .run(next.rate);
        return null;
      }
    }
    this.database
      .prepare(
        `INSERT INTO billing_fx_guard (code, rate, accepted_at) VALUES ('USD', ?, ?)
         ON CONFLICT (code) DO UPDATE SET
           rate = excluded.rate, accepted_at = excluded.accepted_at, jump_rate = NULL,
           jump_alerted = 0, stale_alerted = 0`,
      )
      .run(next.rate, now);
    return next;
  }

  private paidTermCurrency(userId: string, now: string): PriceCurrency | null {
    const row = this.database
      .prepare(
        `SELECT i.price_currency AS currency FROM billing_subscriptions AS s
         JOIN billing_invoices AS i ON i.invoice_id = s.last_invoice_id
         WHERE s.user_id = ? AND s.status != 'expired' AND s.current_period_ends_at > ?`,
      )
      .get(userId, now) as { currency: PriceCurrency } | undefined;
    return row?.currency ?? null;
  }

  private regionCurrency(
    account: PricedAccount,
    remembered: PriceCurrency | null,
    now: string,
  ): PriceCurrency | null {
    const assessed = this.assessedRegion(account.candidateId);
    if (!assessed) return null;
    if (assessed.region === 'eu') return 'USD';
    const locked = this.lockedCurrency(account.userId);
    // Признак России закрепляет рубли: следующая оценка может его уже не увидеть. Адрес не в счёт,
    // поездка цену не меняет.
    const russian = !looksForeign(assessed.fired.filter((key) => key !== 'ip:ru'));
    if (locked && !(russian && locked === 'USD')) return locked;
    // Доллары, увиденные гостем, остаются и в кабинете. Под чужим входом cookie не этого человека.
    const sawDollars = remembered === 'USD' && !account.readOnly;
    const foreign = sawDollars && looksForeign(assessed.fired);
    return this.lock(account, foreign ? 'USD' : 'RUB', now);
  }

  private assessedRegion(
    candidateId: string | null,
  ): { readonly region: 'ru' | 'eu'; readonly fired: readonly string[] } | null {
    if (!candidateId) return null;
    const exists = this.database
      .prepare(
        "SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'user_region_assessments'",
      )
      .get();
    if (!exists) return null;
    const row = this.database
      .prepare('SELECT region, fired FROM user_region_assessments WHERE candidate_id = ?')
      .get(candidateId) as { region: 'ru' | 'eu'; fired: string } | undefined;
    return row ? { region: row.region, fired: JSON.parse(row.fired) as string[] } : null;
  }

  private lockedCurrency(userId: string): PriceCurrency | null {
    const row = this.database
      .prepare('SELECT currency FROM billing_price_currency WHERE user_id = ?')
      .get(userId) as { currency: PriceCurrency } | undefined;
    return row?.currency ?? null;
  }

  /**
   * Язык браузера и страна по адресу. Нет языка — только страна.
   * `null` — страну определить нечем: показываем рубли и ничего не запоминаем.
   */
  guestCurrency(ip: string | null, acceptLanguage: string | null): PriceCurrency | null {
    const signals = signalsFromRequest({ ip, acceptLanguage, ipCountryOf: this.ipCountryOf });
    if (!signals.ipCountry) return null;
    if (!signals.language) return signals.ipCountry === 'RU' ? 'RUB' : 'USD';
    return looksForeign(scoreUserRegion(signals).fired) ? 'USD' : 'RUB';
  }

  private lock(account: PricedAccount, currency: PriceCurrency | null, now: string): PriceCurrency {
    if (!currency) return 'RUB';
    if (account.readOnly) return currency;
    this.database
      .prepare(
        `INSERT INTO billing_price_currency (user_id, currency, locked_at) VALUES (?, ?, ?)
         ON CONFLICT (user_id) DO UPDATE SET currency = excluded.currency, locked_at = excluded.locked_at`,
      )
      .run(account.userId, currency, now);
    return currency;
  }
}
