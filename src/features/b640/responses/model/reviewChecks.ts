import { interfaceLocale, t } from '../../../../../shared/i18n/t';
import type { RejectionReviewChecks } from '../../../../../shared/rejectionReview';
import type { IconName } from '../../kit';
import { conditionsPath } from '../../career/careerPaths';
import { buildNodePath } from '../../routes';
import { longDate } from './responseRow';

/** Проверка экрана «Мало данных» (O7c): что сделать и почему. */
export interface CheckCard {
  readonly key: 'unfinished' | 'salary' | 'late';
  readonly title: string;
  readonly why: string;
  readonly action: string;
  readonly icon: IconName;
  /** Куда ведёт кнопка. */
  readonly to: string;
}

const CURRENCY_SIGNS: Readonly<Record<string, string>> = { RUB: '₽', USD: '$', EUR: '€' };

function money(amount: number, currency: string): string {
  const value = amount.toLocaleString(interfaceLocale()).replace(/\s/gu, ' ');
  const sign = CURRENCY_SIGNS[currency];
  // Знак впереди — английская запись; в остальных языках кабинета он после суммы.
  return sign && interfaceLocale().startsWith('en') ? `${sign}${value}` : `${value} ${sign ?? currency}`;
}

/** Вилки: с «Зарплатой от» — сколько вакансий ниже неё; без неё — просьба указать сумму (c10b). */
function salaryCard(salaryBelow: RejectionReviewChecks['salaryBelow']): CheckCard {
  const base = {
    key: 'salary',
    title: t('Сверить ожидания по деньгам с вилкой'),
    icon: 'wallet',
  } as const;
  if (!salaryBelow) {
    return {
      ...base,
      why: t('Сколько хотите получать? Зарплата от не указана.'),
      action: t('Указать'),
      to: conditionsPath(),
    };
  }
  return {
    ...base,
    why: t(
      'В {count} из {total, plural, one {# вакансии} few {# вакансий} many {# вакансий} other {# вакансии}} верх вилки ниже ваших {floor}.',
      {
        count: salaryBelow.count,
        total: salaryBelow.total,
        floor: money(salaryBelow.floor, salaryBelow.currency),
      },
    ),
    action: t('Открыть вилки'),
    to: buildNodePath('s07'),
  };
}

/** Три проверки, которым порог в 20 откликов не нужен (макет o07c). */
export function checkCards(checks: RejectionReviewChecks): readonly CheckCard[] {
  const { unfinished, salaryBelow, late } = checks;
  return [
    {
      key: 'unfinished',
      title: t('Обновить статусы откликов'),
      why: t('{count} из {total} откликов не завершены.', { count: unfinished.count, total: unfinished.total }),
      action: t('Обновить статусы'),
      icon: 'refresh',
      to: buildNodePath('o01'),
    },
    salaryCard(salaryBelow),
    {
      key: 'late',
      title: t('Откликаться на свежие вакансии'),
      why: t('{count} из {total} откликов ушли позже, чем через 10 дней после публикации.', { count: late.count, total: late.total }),
      action: t('Показать свежие'),
      icon: 'clock',
      to: buildNodePath('s07'),
    },
  ];
}

/** «с 1 декабря», «со 2 октября»: начало счёта откликов; пусто, если даты нет. */
export function sinceLabel(since: string | null): string {
  const date = longDate(since);
  if (!date) return '';
  return date.startsWith('2 ') ? t('со {date}', { date }) : t('с {date}', { date });
}
