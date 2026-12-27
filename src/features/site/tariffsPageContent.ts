/**
 * B569: copy of the public /tariffs page. Names and prices come from the
 * cabinet's tariff table, so the two cannot drift apart. The grid follows
 * docs/product-strategy/2026-12-03-tariff-grid-spec.md.
 */
import { t } from '../../../shared/i18n/t';
import { TARIFF_LEVELS, type TariffTierId } from '../tariffs/tariffsData';
import { isAbroad } from './pageHref';
import { SUPPORT_EMAIL } from './publicSiteContent';

function levelField(id: TariffTierId, field: 'name' | 'price'): string {
  const level = TARIFF_LEVELS.find((candidate) => candidate.id === id);
  if (!level) throw new Error(`tariff ${id} is not defined`);
  return level[field];
}

const name = (id: TariffTierId) => levelField(id, 'name');
const price = (id: TariffTierId) => levelField(id, 'price');

export function tariffsTitle(): string {
  return t('Тарифы OpenQareer: резюме и отклик на вакансию, от {price}', { price: price('go') });
}

export function tariffsDescription(): string {
  return t(
    'Free навсегда, Standard {standard}, Pro {pro}, Max {max} в месяц. Резюме под вакансию, сопроводительное письмо и отклик в одно нажатие. Начните без карты.',
    { standard: price('go'), pro: price('pro'), max: price('max') },
  );
}

export interface PlanCard {
  readonly id: TariffTierId;
  readonly name: string;
  readonly who: string;
  readonly price: string;
  readonly term: string;
  /** First line "Всё из …, плюс:" has no tick. */
  readonly lead?: string;
  readonly points: readonly string[];
  readonly hint?: { readonly text: string; readonly href: string };
  readonly cta: { readonly label: string; readonly href: string };
  readonly recommended?: boolean;
}

function freeCard(): PlanCard {
  return {
    id: 'free',
    name: name('free'),
    who: t('Увидеть свой рынок'),
    price: price('free'),
    term: t('навсегда'),
    points: [
      t('Рекомендации по должностям и зарплатам'),
      t('Оценка соответствия вакансии: по 1 роли'),
      isAbroad()
        ? t('Конструктор резюме, подключение LinkedIn, усиление резюме и проверка на ATS')
        : t('Конструктор резюме, подключение LinkedIn и hh.ru, усиление резюме и проверка на ATS'),
      t('Сопроводительное письмо и резюме под вакансию: 2 в месяц'),
      t('ИИ карьерный консультант: 3 диалога в месяц'),
    ],
    hint: { text: t('Standard — когда на отклики нет ответа'), href: '/faq#why-no-job-offers' },
    cta: { label: t('Начать бесплатно'), href: '/signup?from=tariffs' },
  };
}

function standardCard(): PlanCard {
  return {
    id: 'go',
    name: name('go'),
    who: t('Больше ролей и откликов'),
    price: price('go'),
    term: t('в месяц'),
    lead: t('Всё из Free, плюс:'),
    points: [
      t('Оценка соответствия вакансии: по 3 ролям'),
      t('Сопроводительное письмо и резюме под вакансию: 30 в месяц'),
      t('Тренировки собеседований: 3 в месяц'),
      t('Хочу в компанию и адаптация на новом месте'),
      t('ИИ карьерный консультант: 10 диалогов в месяц'),
    ],
    cta: { label: t('Выбрать Standard'), href: '/signup?plan=basic&from=tariffs' },
  };
}

function proCard(): PlanCard {
  return {
    id: 'pro',
    name: name('pro'),
    who: t('Подготовка к собеседованиям и все роли'),
    price: price('pro'),
    term: t('в месяц'),
    lead: t('Всё из Standard, плюс:'),
    points: [
      t('Оценка соответствия вакансии: по всем ролям'),
      t('Сопроводительное письмо и резюме под вакансию: 150 в месяц'),
      t('Тренировки собеседований: 15 в месяц'),
      t('Вопросы к собеседованиям, проверка навыков'),
      t('ИИ карьерный консультант: 40 диалогов в месяц'),
    ],
    cta: { label: t('Выбрать Pro'), href: '/signup?plan=pro&from=tariffs' },
    recommended: true,
  };
}

function maxCard(): PlanCard {
  return {
    id: 'max',
    name: name('max'),
    who: t('Резюме, письма и тренировки без лимита'),
    price: price('max'),
    term: t('в месяц'),
    lead: t('Всё из Pro, плюс:'),
    points: [
      t('Резюме и письма для откликов в одно нажатие: без лимита'),
      t('Тренировки собеседований: без лимита'),
      t('Разбор прохождения интервью'),
      t('Помощь в торге по офферу'),
      t('Ведение аккаунта и оптимизация профиля LinkedIn'),
      t('ИИ карьерный консультант: без ограничений'),
    ],
    cta: { label: t('Выбрать Max'), href: '/signup?plan=max&from=tariffs' },
  };
}

export function planCards(): readonly PlanCard[] {
  return [freeCard(), standardCard(), proCard(), maxCard()];
}

export interface ReplyMode {
  readonly badge: string;
  readonly title: string;
  readonly text: string;
  readonly accent?: boolean;
}

/** How a response is made on every tariff: the platform prepares, the person sends. */
export function replyModes(): readonly ReplyMode[] {
  return [
    {
      badge: t('Шаг {step}', { step: 1 }),
      title: t('Вакансия из подборки'),
      text: t('Вы выбираете вакансию с процентом совпадения и видите, чего не хватает.'),
    },
    {
      badge: t('Шаг {step}', { step: 2 }),
      title: t('Резюме, письмо и анкета'),
      text: t(
        'ИИ готовит резюме под вакансию, письмо и ответы на вопросы работодателя из ваших фактов.',
      ),
    },
    {
      badge: t('Шаг {step}', { step: 3 }),
      title: t('Одно нажатие'),
      text: t(
        'Вы видите резюме и письмо, правите, если нужно, и нажимаете. Приложение для Mac или Windows отправляет отклик.',
      ),
      accent: true,
    },
  ];
}

/** A cell is «y» (included), «n» (not included) or its own short text, e.g. «3 в месяц». */
export type CompareRow =
  | { readonly group: string }
  | { readonly label: string; readonly cells: readonly string[]; readonly href?: string };

function roleRows(): readonly CompareRow[] {
  return [
    { group: t('Роли и вакансии') },
    { label: t('Рекомендации по должностям'), cells: ['y', 'y', 'y', 'y'] },
    {
      label: t('Оценка соответствия вакансии'),
      cells: [t('1 роль'), t('3 роли'), t('все роли'), t('все роли')],
    },
    {
      label: t('Оценка переезда'),
      cells: ['y', 'y', 'y', 'y'],
    },
  ];
}

function resumeRows(): readonly CompareRow[] {
  return [
    { group: t('Резюме') },
    { label: t('Конструктор резюме'), cells: ['y', 'y', 'y', 'y'] },
    {
      label: isAbroad() ? t('Подключение к LinkedIn') : t('Подключение к LinkedIn и hh.ru'),
      cells: ['y', 'y', 'y', 'y'],
    },
    { label: t('Усиление резюме и проверка на ATS'), cells: ['y', 'y', 'y', 'y'] },
  ];
}

function applicationRows(): readonly CompareRow[] {
  return [
    { group: t('Отклики') },
    {
      label: t('Сопроводительное письмо и резюме под вакансию'),
      cells: [t('2 в месяц'), t('30 в месяц'), t('150 в месяц'), t('без лимита')],
    },
    { label: t('Подготовка отклика на сайтах работодателей и ATS'), cells: ['y', 'y', 'y', 'y'] },
    { label: t('Хочу в компанию: поиск связей для рекомендаций'), cells: ['n', 'y', 'y', 'y'] },
    {
      label: t('Отклик в одно нажатие в приложении для Mac и Windows'),
      cells: ['y', 'y', 'y', 'y'],
    },
  ];
}

function interviewRows(): readonly CompareRow[] {
  return [
    { group: t('Собеседование') },
    {
      label: t('Тренировки собеседований'),
      cells: ['n', t('3 в месяц'), t('15 в месяц'), t('без лимита')],
    },
    { label: t('Вопросы к собеседованиям'), cells: ['n', 'n', 'y', 'y'] },
    {
      label: t('Разбор прохождения интервью'),
      cells: ['n', 'n', 'n', 'y'],
    },
    { label: t('Помощь в торге по офферу'), cells: ['n', 'n', 'n', 'y'] },
  ];
}

function careerRows(): readonly CompareRow[] {
  return [
    { group: t('Карьерный рост') },
    { label: t('Адаптация на новом месте'), cells: ['n', 'y', 'y', 'y'] },
    {
      label: t('Цели и KPI в карьерном дневнике'),
      cells: ['n', 'y', 'y', 'y'],
    },
    { label: t('Проверка навыков'), cells: ['n', 'n', 'y', 'y'] },
  ];
}

function consultantRows(): readonly CompareRow[] {
  return [
    { group: t('Консультант и LinkedIn') },
    {
      label: t('ИИ карьерный консультант'),
      cells: [t('3 диалога в месяц'), t('10 диалогов'), t('40 диалогов'), t('без ограничений')],
    },
    { label: t('Ведение аккаунта LinkedIn'), cells: ['n', 'n', 'n', 'y'] },
    { label: t('Оптимизация профиля LinkedIn'), cells: ['n', 'n', 'n', 'y'] },
  ];
}

/** `cells`: one value per tariff, in the order Free, Standard, Pro, Max. */
export function compareRows(): readonly CompareRow[] {
  return [
    ...roleRows(),
    ...resumeRows(),
    ...applicationRows(),
    ...interviewRows(),
    ...careerRows(),
    ...consultantRows(),
  ];
}

export interface PaymentQuestion {
  readonly q: string;
  readonly a: string;
  readonly open?: boolean;
  readonly more?: { readonly text: string; readonly href: string };
}

/** Оплата по СБП и Pay-сервисам есть только в России; на других языках речь о валюте цены. */
function howToPay(): PaymentQuestion {
  if (isAbroad()) {
    return {
      q: t('В какой валюте указаны цены?'),
      a: t(
        'Если выбран русский язык, цены показаны в рублях, на других языках — в долларах США. Точную сумму вы видите до оплаты.',
      ),
    };
  }
  return {
    q: t('Как оплатить?'),
    a: t('Картой, через СБП, SberPay или T-Pay. Оплата помесячная, договор не нужен.'),
  };
}

function cancelQuestions(): readonly PaymentQuestion[] {
  return [
    {
      q: t('Как отменить подписку?'),
      a: t(
        'Отключите автопродление в кабинете, в разделе «Подписка и оплата». Тариф работает до конца оплаченного месяца. Без автопродления следующий месяц не спишется.',
      ),
      open: true,
    },
    {
      q: t('Что будет после отмены?'),
      a: t('Профиль, роли и история откликов остаются на Free.'),
    },
    {
      q: t('Можно ли вернуть деньги?'),
      a: t('Да, по письму на {email}.', { email: SUPPORT_EMAIL }),
    },
  ];
}

function payQuestions(): readonly PaymentQuestion[] {
  return [
    {
      q: t('Что можно бесплатно?'),
      a: t(
        'Оценку профиля и ролей, подбор вакансий по одной роли, консультанта и 2 отклика в месяц с резюме и письмом. Free остаётся без срока.',
      ),
      more: { text: t('Подробнее'), href: '/faq#service' },
    },
    howToPay(),
    {
      q: t('Как уходит отклик?'),
      a: t(
        'В одно нажатие. ИИ готовит резюме, письмо и ответы на анкету, вы нажимаете, и приложение для Mac или Windows отправляет отклик. Если площадка попросит войти или пройти проверку, приложение покажет это, а материалы уже готовы.',
      ),
    },
  ];
}

export function paymentFaq(): readonly (readonly PaymentQuestion[])[] {
  return [cancelQuestions(), payQuestions()];
}
