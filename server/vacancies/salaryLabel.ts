import type { VacancySalary } from '../domain/unifiedVacancy';
import { shownSalaryPeriod } from '../../shared/monthlyRubSalary';

/**
 * Публичная подпись зарплаты каталога, ленты лендинга и описаний страниц (B866).
 * Период стоит у суммы всегда, когда он известен: «15 $ в час», «157 500 — 283 500 $ в год»,
 * «120 000 ₽ в месяц». Неизвестный период не подписывается.
 */
export const SALARY_PERIOD_TAIL = {
  hour: 'в час',
  month: 'в месяц',
  year: 'в год',
} as const;

export type LabelPeriod = keyof typeof SALARY_PERIOD_TAIL;

const CURRENCY_LABEL: Readonly<Record<string, string>> = {
  RUR: '₽',
  RUB: '₽',
  USD: '$',
  EUR: '€',
  GBP: '£',
  KZT: '₸',
  BYN: 'Br',
  UAH: '₴',
};

const MIN_MONTHLY_RUB = 15_000;
type SourceKind = string;
/** Источники, чью сумму читает разбор свободного текста. */
export const TEXT_SOURCES: ReadonlySet<string> = new Set(['rss', 'telegram', 'browser_session']);

const RUBLES: ReadonlySet<string> = new Set(['', 'RUR', 'RUB', '₽']);
const STRONG: ReadonlySet<string> = new Set(['USD', 'EUR', 'GBP', '$', '€', '£']);

/**
 * A source that writes `0` for an unknown bound («0 $» on Kodland, Yuno,
 * Huzzle, Apryse cards, 03.11) did not name a salary. Zero bounds are dropped;
 * no positive bound left means no salary.
 */
export function positiveSalary(salary: VacancySalary | undefined): VacancySalary | undefined {
  if (!salary) return undefined;
  const from = salary.from !== undefined && salary.from > 0 ? salary.from : undefined;
  const to = salary.to !== undefined && salary.to > 0 ? salary.to : undefined;
  if (from === undefined && to === undefined) return undefined;
  const { from: _from, to: _to, ...rest } = salary;
  return {
    ...rest,
    ...(from !== undefined ? { from } : {}),
    ...(to !== undefined ? { to } : {}),
  };
}

/**
 * Период для подписи: названный источником или текстом; без него — правило `shownSalaryPeriod`
 * для рублей и сильных валют. Крупная сумма в слабой валюте без периода (1 500 000 INR) не
 * подписывается: месяц это или год, неизвестно.
 */
export function labelPeriodOf(
  salary: VacancySalary,
  sources: readonly SourceKind[] = [],
): LabelPeriod | undefined {
  if (salary.period === 'unknown') return undefined;
  if (salary.period) return salary.period;
  const code = (salary.currency ?? '').trim().toUpperCase();
  if (!RUBLES.has(code) && !STRONG.has(code)) return undefined;
  // Рубли меньше 15 000 без названного периода: месяц это, час или тысячи — источник не сказал.
  if (RUBLES.has(code) && Math.max(salary.from ?? 0, salary.to ?? 0) < MIN_MONTHLY_RUB)
    return undefined;
  const period = shownSalaryPeriod(salary, undefined);
  if (period === 'unknown') return undefined;
  // Разбор текста (RSS, Telegram, LinkedIn) раньше терял «k»: «$80k» был «80 $», а не ставка в час.
  if (period === 'hour' && sources.some((kind) => TEXT_SOURCES.has(kind))) return undefined;
  return period;
}

export function salaryLabelOf(
  raw: VacancySalary | undefined,
  sources: readonly SourceKind[] = [],
): string | undefined {
  const salary = positiveSalary(raw);
  if (!salary) return undefined;
  const code = salary.currency?.toUpperCase() ?? '';
  const currency = code ? ` ${CURRENCY_LABEL[code] ?? code}` : '';
  const period = labelPeriodOf(salary, sources);
  const tail = period ? ` ${SALARY_PERIOD_TAIL[period]}` : '';
  const money = (value: number) => value.toLocaleString('ru-RU');
  if (salary.from !== undefined && salary.to !== undefined) {
    // «125 000 — 125 000» is one number.
    if (salary.from === salary.to) return `${money(salary.from)}${currency}${tail}`;
    return `${money(salary.from)} — ${money(salary.to)}${currency}${tail}`;
  }
  const single = salary.from ?? salary.to;
  const prefix = salary.from !== undefined ? 'от' : 'до';
  return `${prefix} ${money(single!)}${currency}${tail}`;
}

/** Хвост периода в подписи: тело подписи и период отдельно. */
export function splitSalaryLabel(label: string): { body: string; period?: LabelPeriod } {
  const found = /^(.*?)\s+в\s+(час|месяц|год)$/u.exec(label.trim());
  if (!found) return { body: label };
  const period = { час: 'hour', месяц: 'month', год: 'year' }[found[2]!] as LabelPeriod;
  return { body: found[1]!, period };
}
