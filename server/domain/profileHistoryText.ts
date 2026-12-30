import { interfaceLocale, t } from '../../shared/i18n/t';
import {
  CANDIDATE_STATUSES,
  candidateStatusLabel,
  candidateStatusTitle,
} from '../../shared/candidateStatus';
import { withCurrencyUnit } from '../../src/features/i18n/currencyUnit';
import { storedTextReader } from '../i18n/storedText';

/** «300 000» из журнала → запись числа на языке интерфейса. */
const amountText = (amount: string): string => {
  const digits = amount.replace(/\s/gu, '');
  return /^\d+$/u.test(digits)
    ? new Intl.NumberFormat(interfaceLocale()).format(Number(digits))
    : amount;
};

/** «5 000 USD» хранит журнал (код нужен откату), а человек видит «$5 000», как в профиле. */
const FOREIGN_AMOUNT = /^(\d[\d\s]*) (USD|EUR|AED)$/u;

const storedPhrase = storedTextReader([
  { say: () => t('Статус') },
  { say: () => t('Возврат прежнего статуса') },
  ...CANDIDATE_STATUSES.map((status) => ({ say: () => candidateStatusLabel(status) })),
  {
    names: ['profession'],
    say: ({ profession }) => candidateStatusTitle('changing_profession', profession ?? null),
  },
  {
    names: ['amount'],
    say: ({ amount }) => t('{amounts} ₽', { amounts: amountText(amount ?? '') }),
  },
  { say: () => t('Доход сейчас') },
  { say: () => t('Ожидания по доходу') },
  { say: () => t('Фото профиля') },
  { say: () => t('прежнее фото') },
  { say: () => t('новое фото') },
  { say: () => t('фото из LinkedIn') },
  { say: () => t('фото') },
  { say: () => t('без фото') },
  { say: () => t('Не подтверждено вами') },
  { say: () => t('Подтверждено вами') },
  { say: () => t('подтверждён') },
  { say: () => t('Профиль') },
  { say: () => t('Пример из опыта') },
]);

/** Подписи журнала профиля, которые пишет сам сервер; слова человека остаются как были. */
export function profileHistoryText(text: string): string {
  const [, amount, currency] = FOREIGN_AMOUNT.exec(text) ?? [];
  return amount && currency ? withCurrencyUnit(amountText(amount), currency) : storedPhrase(text);
}
