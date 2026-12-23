import { calcCountries, calcCountry } from '../../../shared/salaryCalculator';
import { interfaceLocale, t } from '../../../shared/i18n/t';
import { calcHome, calcHomeFaq } from './salaryCalculatorHome';
import { pageSiteCode } from '../../../shared/publicSiteChrome';
import { hasTranslation, siteHref } from './siteHref';

/** The number of countries comes from the calculator data, never typed by hand. */
export const calcCountryCount = (): number => calcCountries(calcHome()).length;
export const calcH1 = (): string => t('Калькулятор зарплаты на руки после вычета налогов');
export const calcTitle = (): string => t('Калькулятор зарплаты на руки и НДФЛ 2026 | OpenQareer');
export const calcDescription = (): string =>
  pageSiteCode() === 'ru'
    ? t(
        'Расчёт зарплаты на руки после вычета налогов. НДФЛ 2026 по месяцам и ещё {count, plural, one {# страна} few {# страны} many {# стран} other {# страны}}. Личный бюджет расходов и сравнение двух стран.',
        { count: calcCountryCount() - 1 },
      )
    : t(
        'Расчёт зарплаты на руки после вычета налогов в {count, plural, one {# стране} other {# странах}} по ставкам 2026 года. Личный бюджет расходов и сравнение двух стран.',
        { count: calcCountryCount() },
      );

export const CALC_SCALE: readonly { readonly rate: string; readonly range: string }[] = [
  { rate: '13 %', range: 'до 2,4 млн ₽' },
  { rate: '15 %', range: '2,4–5 млн ₽' },
  { rate: '18 %', range: '5–20 млн ₽' },
  { rate: '20 %', range: '20–50 млн ₽' },
  { rate: '22 %', range: 'свыше 50 млн ₽' },
];

interface NextCard {
  readonly path: string;
  readonly title: string;
  readonly text: string;
}

/** Пустого ряда не оставляем: на языковой странице переведённых карточек меньше, чем по-русски. */
const MIN_NEXT_CARDS = 2;

const tariffsCard = (): NextCard => ({
  path: '/tariffs',
  title: t('Тарифы'),
  text: t('Что входит бесплатно и что добавляют платные тарифы.'),
});

export function calcNext(): readonly (NextCard & { readonly href: string })[] {
  const translated = calcNextAll().filter((item) => hasTranslation(item.path));
  const cards =
    translated.length < MIN_NEXT_CARDS ? [...translated, tariffsCard()] : [...translated];
  return cards.map((item) => ({ ...item, href: siteHref(item.path) }));
}

const calcNextAll = (): readonly NextCard[] => [
  {
    path: '/salaries/accountant',
    title: t('Зарплаты по профессиям'),
    text: t('Вилки из вакансий по городам, с выборкой и датой.'),
  },
  {
    path: '/salaries/germany',
    title: t('Германия: сколько остаётся на руки'),
    text: t('Таблица от 2 000 до 10 000 € в месяц и порог Blue Card.'),
  },
  {
    path: '/tools/relocation',
    title: t('Куда переехать работать'),
    text: t('Пути переезда, которые открыты вам, с требованиями и зарплатой после налогов.'),
  },
  {
    path: '/signup?from=calc',
    title: t('Вакансии от нужной суммы'),
    text: t('Задайте зарплату на руки, и OpenQareer покажет вакансии, где столько платят.'),
  },
];

export const CALC_FAQ: readonly { readonly q: string; readonly a: string }[] = [
  {
    q: 'Как рассчитать зарплату на руки после вычета налогов?',
    a: 'Выберите страну, укажите сумму до налогов или нужную на руки. Калькулятор покажет налоги и взносы по ставкам 2026 года и зарплату на руки в месяц. Для России расчёт идёт по месяцам, с учётом прогрессивной ставки НДФЛ.',
  },
  {
    q: 'Сколько будет на руки со 150 000 ₽?',
    a: '130 500 ₽ в месяц, НДФЛ 13 % составляет 19 500 ₽. За год выходит 1,8 млн ₽, это меньше 2,4 млн ₽, поэтому ставка не повышается.',
  },
  {
    q: 'Когда НДФЛ становится 15 %?',
    a: 'С той части дохода за год, которая превышает 2,4 млн ₽, и только начиная с месяца, когда сумма с начала года перешла порог. При 300 000 ₽ в месяц это сентябрь: за 8 месяцев набирается ровно 2,4 млн ₽.',
  },
  {
    q: 'Учитываются ли вычеты?',
    a: 'Нет: калькулятор считает без стандартных и имущественных вычетов. С вычетами на руки будет больше.',
  },
  {
    q: 'Почему в Германии на руки меньше, чем «минус налог»?',
    a: 'Из зарплаты удерживаются ещё пенсионный взнос, медстраховка, страхование по безработице и уходу. Калькулятор считает их по ставкам 2026 года для I налогового класса.',
  },
  {
    q: 'Откуда берутся расходы на жильё и жизнь?',
    a: 'Суммы аренды, страховки и прочих расходов вы задаёте сами. Рыночные индексы Numbeo не подключены; расчёт подходит только для наёмной зарплаты, не для ИП и digital nomad.',
  },
];

const SITE = 'https://openqareer.com';

/** Разметка для поиска на языке страницы. */
export function calcStructuredData() {
  const home = `${SITE}${siteHref('/')}`;
  const page = `${SITE}${siteHref('/tools/salary-calculator')}`;
  const start = calcHome();
  const faq = start === 'RU' ? CALC_FAQ : calcHomeFaq(start);
  const salaries =
    start === 'RU'
      ? [{ '@type': 'ListItem', position: 2, name: t('Зарплаты'), item: `${SITE}/salaries` }]
      : [];
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: t('Главная'), item: home },
          ...salaries,
          {
            '@type': 'ListItem',
            position: salaries.length + 2,
            name: t('Калькулятор зарплаты на руки'),
            item: page,
          },
        ],
      },
      {
        '@type': 'WebApplication',
        name: calcH1(),
        url: page,
        description: calcDescription(),
        applicationCategory: 'FinanceApplication',
        operatingSystem: 'Web',
        inLanguage: interfaceLocale(),
        offers: {
          '@type': 'Offer',
          price: '0',
          priceCurrency: calcCountry(start)!.currency,
        },
      },
      {
        '@type': 'FAQPage',
        mainEntity: faq.map((item) => ({
          '@type': 'Question',
          name: item.q,
          acceptedAnswer: { '@type': 'Answer', text: item.a },
        })),
      },
    ],
  };
}
