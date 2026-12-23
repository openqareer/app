import { dayMonth, isRussianInterface } from '../../../../../shared/i18n/dates';
import { interfaceLocale, t } from '../../../../../shared/i18n/t';
import type { B640OfferView } from '../../../../../shared/b640Offers';
import {
  convertAmount,
  sameCurrency,
  type CurrencyRates,
} from '../../../../../shared/currencyRates';
import type {
  ApplicationOfferTerms,
  StoredApplicationOffer,
} from '../../../../../server/data/sqliteApplicationOfferRepository';
import type { ApplicationView } from '../../../applications/applicationsApi';
import { fallbackCurrency } from '../../account/fallbackCurrency';

/** Оффер на экране «Офферы»: отклик, условия и выбор кандидата (B680). */
export interface OfferCard {
  readonly applicationId: string;
  readonly company: string;
  readonly title: string;
  readonly terms: ApplicationOfferTerms;
  readonly respondBy: string | null;
  readonly view: B640OfferView;
}

/** Валюта сравнения: рубли, доллары, евро или как в вакансии. */
export type CurrencyChoice = 'RUB' | 'USD' | 'EUR' | 'ORIG';

export interface SalaryFloor {
  readonly amount: number;
  readonly currency: string;
}

export interface PayText {
  readonly text: string;
  /** Сумма до налога: в ячейке нужна ссылка «Указать налог». */
  readonly needsTax: boolean;
}

export interface ConditionRow {
  readonly label: string;
  readonly cells: readonly string[];
}

const NO_COMPANY = t('Компания не указана');
const NOT_SET = t('не указан');
const SIGNS: Readonly<Record<string, string>> = {
  RUB: '₽',
  RUR: '₽',
  '₽': '₽',
  USD: '$',
  EUR: '€',
  GBP: '£',
};
const FORMATS: Readonly<Record<string, string>> = {
  remote: t('Удалённо'),
  hybrid: t('Гибрид'),
  office: t('Офис'),
};

/** Слова, которыми формат вписывают руками или берут из письма, → значение списка «Формат работы». */
const FORMAT_WORDS: Readonly<Record<string, string>> = {
  remote: 'remote',
  удалённо: 'remote',
  удаленно: 'remote',
  удалёнка: 'remote',
  удаленка: 'remote',
  hybrid: 'hybrid',
  гибрид: 'hybrid',
  office: 'office',
  офис: 'office',
  'в офисе': 'office',
};

/** «гибрид» → `hybrid`; текст с подробностями («Гибрид, 2 дня в офисе») остаётся как есть. */
export function formatOption(value: string): string {
  const trimmed = value.trim();
  return FORMAT_WORDS[trimmed.toLowerCase()] ?? trimmed;
}

function formatLabel(value: string | undefined): string {
  const option = formatOption(value ?? '');
  if (!option) return NOT_SET;
  return FORMATS[option] ?? option.charAt(0).toUpperCase() + option.slice(1);
}

function sign(currency: string): string {
  return SIGNS[currency.trim().toUpperCase()] ?? currency.trim().toUpperCase();
}

function number(value: number, digits: number): string {
  return new Intl.NumberFormat(interfaceLocale(), { maximumFractionDigits: digits }).format(value);
}

/** «4 500 €» по-русски, «€4,500» по-английски; код без знака валюты пишется через пробел. */
function fullMoney(value: string, unit: string): string {
  return /^[A-Z]+$/u.test(unit)
    ? t('{value} {code}', { value, code: unit })
    : t('{value} {unit}', { value, unit });
}

/** «520 тыс. ₽», «6,5 тыс. $», «1,25 млн €» — как в макете o06. */
export function formatMoney(amount: number, currency: string): string {
  const unit = sign(currency);
  // B845: вне русского знак стоит перед числом, а буквенный код нужно отделить пробелом.
  const short = /^[A-Z]+$/u.test(unit) && !isRussianInterface() ? `${unit} ` : unit;
  if (amount >= 1_000_000) return t('{value} млн {unit}', { value: number(amount / 1_000_000, 2), unit: short }).trim();
  if (amount >= 1_000) {
    const thousands = amount / 1_000;
    return t('{value} тыс. {unit}', { value: number(thousands, thousands >= 100 ? 0 : 1), unit: short }).trim();
  }
  return fullMoney(number(amount, 0), unit);
}

/** B845: по-русски оклад читают как месячный, в остальных языках сумму без периода — как годовую. */
function perMonth(amount: string): string {
  return isRussianInterface() ? amount : t('{amount} в месяц', { amount });
}

/** Число без сокращений: «6 700 000 ₽» в расчёте дохода. */
export function formatFullMoney(amount: number, currency: string): string {
  return fullMoney(number(Math.round(amount), 0), sign(currency));
}

function dayInWords(date: Date): string {
  return dayMonth(date, 'long', 'UTC');
}

/** Вписанная руками «01.02.2027» → «1 февраля 2027»; год — только если он не нынешний. */
function typedDay(text: string, now: Date): string | null {
  const match = /^(\d{1,2})\.(\d{1,2})\.(\d{4})$/.exec(text);
  if (!match) return null;
  const [day, month, year] = [Number(match[1]), Number(match[2]), Number(match[3])];
  const date = new Date(Date.UTC(year, month - 1, day));
  if (date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return null;
  return year === now.getUTCFullYear() ? dayInWords(date) : t('{day} {year}', { day: dayInWords(date), year: String(year) });
}

/** «14 ноября» из даты `YYYY-MM-DD` (или начала ISO-строки) и из «дд.мм.гггг»; чужой текст — как есть. */
export function formatDay(value: string | null | undefined, now = new Date()): string | null {
  const text = value?.trim();
  if (!text) return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(text);
  if (!match) return typedDay(text, now) ?? text;
  return dayInWords(new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]))));
}

function byDeadline(a: OfferCard, b: OfferCard): number {
  if (a.respondBy && b.respondBy && a.respondBy !== b.respondBy)
    return a.respondBy < b.respondBy ? -1 : 1;
  if (a.respondBy && !b.respondBy) return -1;
  if (!a.respondBy && b.respondBy) return 1;
  return a.company.localeCompare(b.company, interfaceLocale());
}

/** Оффер B680 + отклик (компания, должность) + условия; первым — оффер с ближайшим сроком ответа. */
export function buildOfferCards(
  applications: readonly ApplicationView[],
  stored: readonly StoredApplicationOffer[],
  views: readonly B640OfferView[],
): OfferCard[] {
  return views
    .map((view) => {
      const application = applications.find((item) => item.id === view.applicationId);
      const offer = stored.find((item) => item.applicationId === view.applicationId);
      return {
        applicationId: view.applicationId,
        company: application?.vacancy?.company?.trim() || NO_COMPANY,
        title: application?.vacancy?.title?.trim() ?? '',
        terms: offer?.terms ?? {},
        respondBy: view.respondBy ?? offer?.respondBy ?? null,
        view,
      };
    })
    .sort(byDeadline);
}

interface MonthlyPay {
  readonly amount: number;
  readonly currency: string;
  readonly net: boolean;
}

function monthlyPay(card: OfferCard): MonthlyPay | null {
  const { gross, net } = card.view;
  const amount = net ?? gross.amount;
  if (amount === null) return null;
  return {
    amount: gross.period === 'year' ? amount / 12 : amount,
    currency: gross.currency ?? fallbackCurrency(),
    net: net !== null,
  };
}

function converted(
  pay: MonthlyPay,
  choice: CurrencyChoice,
  rates: CurrencyRates | null,
): number | undefined {
  if (choice === 'ORIG' || sameCurrency(pay.currency, choice)) return undefined;
  return convertAmount(pay.amount, pay.currency, choice, rates ?? undefined);
}

/** Ячейка «Оклад на руки»: сумма, пересчёт «≈» по курсу ЦБ и «до налога», пока налога нет. */
export function payText(
  card: OfferCard,
  choice: CurrencyChoice,
  rates: CurrencyRates | null,
): PayText {
  const pay = monthlyPay(card);
  if (!pay) return { text: NOT_SET, needsTax: false };
  // Макет g25: сумма в валюте вакансии — как в письме («4 500 €»), рубли и пересчёт — «443 тыс. ₽».
  const own =
    pay.currency === 'RUB'
      ? formatMoney(pay.amount, pay.currency)
      : formatFullMoney(pay.amount, pay.currency);
  const other = converted(pay, choice, rates);
  const amount = perMonth(other === undefined ? own : `${own} ≈ ${formatMoney(other, choice)}`);
  return { text: pay.net ? amount : t('{amount} до налога', { amount }), needsTax: !pay.net };
}

/** Строка сравнения на телефоне: «Вектор Банк 520 тыс. ₽ · Гринкод ≈ 590 тыс. ₽». */
export function compareLine(
  cards: readonly OfferCard[],
  choice: CurrencyChoice,
  rates: CurrencyRates | null,
): string {
  // Один оффер: компания уже в заголовке и в «Решении», в строке остаётся только сумма.
  const named = cards.length > 1;
  return cards
    .map((card) => {
      const pay = monthlyPay(card);
      const other = pay ? converted(pay, choice, rates) : undefined;
      const money = !pay
        ? NOT_SET
        : perMonth(
            other === undefined
              ? formatMoney(pay.amount, pay.currency)
              : `≈ ${formatMoney(other, choice)}`,
          );
      return named ? `${card.company} ${money}` : money;
    })
    .join(' · ');
}

function bonusText(terms: ApplicationOfferTerms): string {
  if (terms.bonus === undefined) return NOT_SET;
  if (terms.bonus === 0) return t('нет');
  const base = terms.salaryPeriod === 'year' ? undefined : terms.baseSalary;
  if (base && terms.bonus % base === 0) {
    const count = terms.bonus / base;
    return t('{count, plural, one {# оклад} few {# оклада} many {# окладов} other {# оклада}} в год', { count });
  }
  return t('{amount} в год', { amount: formatMoney(terms.bonus, terms.currency ?? fallbackCurrency()) });
}

function riskText(terms: ApplicationOfferTerms): string {
  const months = terms.probationPeriodMonths ?? 0;
  const probation =
    months > 0
      ? [t('Испытательный срок {months, plural, one {# месяц} few {# месяца} many {# месяцев} other {# месяца}}', { months })]
      : [];
  const parts = [...probation, ...(terms.risks ?? []).map((risk) => risk.trim()).filter(Boolean)];
  return parts.length > 0 ? parts.join('; ') : t('нет');
}

/** Пять условий после оклада, по одной ячейке на оффер. */
export function conditionRows(cards: readonly OfferCard[]): ConditionRow[] {
  return [
    { label: t('Бонус'), cells: cards.map((card) => bonusText(card.terms)) },
    {
      label: t('Формат'),
      cells: cards.map((card) => formatLabel(card.terms.format)),
    },
    { label: t('Выход'), cells: cards.map((card) => formatDay(card.terms.startDate) ?? NOT_SET) },
    { label: t('Риски'), cells: cards.map((card) => riskText(card.terms)) },
    { label: t('Ответить до'), cells: cards.map((card) => formatDay(card.respondBy) ?? NOT_SET) },
  ];
}

function payIn(card: OfferCard, currency: string, rates: CurrencyRates | null): number | undefined {
  const pay = monthlyPay(card);
  if (!pay) return undefined;
  return convertAmount(pay.amount, pay.currency, currency, rates ?? undefined);
}

function floorTitle(
  cards: readonly OfferCard[],
  floor: SalaryFloor,
  rates: CurrencyRates | null,
): string | null {
  const amounts = cards.map((card) => payIn(card, floor.currency, rates));
  if (amounts.some((amount) => amount === undefined)) return null;
  const below = cards.find((_, index) => (amounts[index] as number) < floor.amount);
  if (below) return t('{company} ниже вашей планки', { company: below.company });
  if (cards.length === 1) return t('Выше вашей планки');
  return cards.length === 2 ? t('Оба выше вашей планки') : t('Все {count} выше вашей планки', { count: cards.length });
}

/** Заголовок o06: сравнение с планкой кандидата, без неё — кто платит больше. */
export function leadTitle(
  cards: readonly OfferCard[],
  floor: SalaryFloor | null,
  rates: CurrencyRates | null,
): string {
  if (cards.length === 0) return t('Офферов пока нет');
  const byFloor = floor ? floorTitle(cards, floor, rates) : null;
  if (byFloor) return byFloor;
  if (cards.length === 1) return t('Оффер: {company}', { company: cards[0].company });
  const amounts = cards.map((card) => payIn(card, 'RUB', rates));
  if (amounts.some((amount) => amount === undefined)) return t('Сравните офферы');
  const top = amounts.indexOf(Math.max(...(amounts as number[])));
  return t('{company} платит больше', { company: cards[top].company });
}
