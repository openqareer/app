/**
 * B569: copy of the home page, taken from the approved mockup 01-home.html.
 * Tariff names and prices come from tariffsData.ts; only the card texts live
 * here, because the mockup words them for the landing.
 * B874: every text is a `t()` string read at render time, so one page serves all languages.
 */
import { t } from '../../../shared/i18n/t';
import { pageHref } from './pageHref';
import { CALC_COUNTRIES } from '../../../shared/salaryCalculator';
import { TARIFF_LEVELS, TARIFF_NAMES, type TariffTierId } from '../tariffs/tariffsData';

export function howSteps(): readonly (readonly [title: string, text: string])[] {
  return [
    [
      t('Загрузите резюме или расскажите о себе'),
      t('Соберём резюме из вашего опыта и проверим его на ATS.'),
    ],
    [
      t('Узнайте, кем вам работать'),
      t(
        'Покажем должности, на которые вы проходите, даже если не знаете, куда идти, и зарплаты по ним.',
      ),
    ],
    [
      t('Выберите вакансии'),
      t(
        'Вакансии из разных источников в одном списке без дублей, у каждой процент совпадения с вашим опытом.',
      ),
    ],
    [
      t('Откликнитесь в одно нажатие'),
      t(
        'ИИ готовит резюме под вакансию, письмо и ответы на анкету. Вы всё видите, нажимаете один раз, и приложение отправляет отклик.',
      ),
    ],
    [
      t('Пройдите собеседование и обсудите оффер'),
      t(
        'Тренировки собеседований, разбор прохождения интервью и подготовка к разговору о деньгах: какую сумму назвать и как её обосновать.',
      ),
    ],
  ];
}

export type ToolIcon = 'list' | 'calc' | 'target' | 'doc' | 'chat' | 'globe';

export interface HomeTool {
  readonly href: string;
  readonly icon: ToolIcon;
  readonly title: string;
  readonly text: string;
}

export function homeTools(): readonly HomeTool[] {
  return [
    {
      href: '/vacancies',
      icon: 'list',
      title: t('Каталог вакансий'),
      text: t('По городам и профессиям, удалённые тоже.'),
    },
    {
      href: '/tools/salary-calculator',
      icon: 'calc',
      title: t('Сколько останется на руки'),
      text: t('НДФЛ 2026 и налоги ещё в {count} странах.', { count: CALC_COUNTRIES.length - 1 }),
    },
    {
      href: '/salaries',
      icon: 'target',
      title: t('Зарплаты по профессиям'),
      text: t('Сколько просить на вашей должности и в вашем городе.'),
    },
    {
      href: '/tools/resume',
      icon: 'doc',
      title: t('Собрать резюме'),
      text: t('По шагам, с примерами. Скачать в PDF и DOCX.'),
    },
    {
      href: '/tools/interview-questions',
      icon: 'chat',
      title: t('Вопросы на собеседовании'),
      text: t('По профессиям, с разбором сильного ответа.'),
    },
    {
      href: '/tools/relocation',
      icon: 'globe',
      title: t('В какую страну переехать'),
      text: t('Какие пути открыты с вашим паспортом и профессией.'),
    },
  ];
}

const MIN_TOOL_CARDS = 3;

/** Что на этом языке открыто без регистрации помимо инструментов: добирает ряд до трёх карточек. */
function readingCards(): readonly HomeTool[] {
  return [
    {
      href: '/blog',
      icon: 'doc',
      title: t('Статьи о поиске работы'),
      text: t('Как составить резюме и почему отклики остаются без ответа.'),
    },
    {
      href: '/faq',
      icon: 'chat',
      title: t('Вопросы и ответы'),
      text: t('Как устроены подбор вакансий, отклики и тарифы.'),
    },
    {
      href: '/tariffs',
      icon: 'list',
      title: t('Сравнение тарифов'),
      text: t('Что входит в бесплатный и платные тарифы.'),
    },
  ];
}

/**
 * B874: инструменты, которые есть на языке страницы. Переведённый инструмент появляется сам;
 * пока их меньше трёх, ряд дополняют статьи, вопросы и тарифы, чтобы не стояла одна карточка.
 */
export function shownTools(): readonly HomeTool[] {
  const own = (tools: readonly HomeTool[]) =>
    tools.flatMap((tool) => {
      const href = pageHref(tool.href);
      return href ? [{ ...tool, href }] : [];
    });
  const tools = own(homeTools());
  if (tools.length >= MIN_TOOL_CARDS) return tools;
  return [...tools, ...own(readingCards()).slice(0, MIN_TOOL_CARDS - tools.length)];
}

export interface HomeTier {
  readonly id: TariffTierId;
  readonly name: string;
  readonly who: string;
  readonly price: string;
  readonly term: string;
  readonly lead?: string;
  readonly items: readonly string[];
  readonly action: { readonly label: string; readonly href: string };
  readonly memberAction?: { readonly label: string; readonly href: string };
  readonly recommended: boolean;
}

interface TierText {
  readonly who: string;
  readonly term: string;
  readonly price?: string;
  readonly lead?: string;
  readonly items: readonly string[];
  readonly action: { readonly label: string; readonly href: string };
  /** Shown instead of `action` to a signed-in visitor (B574, rule of #191). */
  readonly memberAction?: { readonly label: string; readonly href: string };
}

function tierTexts(): Record<TariffTierId, TierText> {
  return { free: freeText(), go: goText(), pro: proText(), max: maxText() };
}

function freeText(): TierText {
  return {
    who: t('Узнайте, кем и где вам работать'),
    term: t('навсегда'),
    items: [
      t('Рекомендации по должностям и зарплатам'),
      t('Оценка соответствия вакансии: по 1 роли'),
      t('Конструктор резюме, подключение LinkedIn и hh.ru, усиление резюме и проверка на ATS'),
      t('Сопроводительное письмо и резюме под вакансию: 2 в месяц'),
      t('ИИ карьерный консультант: 3 диалога в месяц'),
    ],
    action: { label: t('Начать бесплатно'), href: '/signup?from=home-tariffs' },
    memberAction: { label: t('Открыть кабинет'), href: '/app' },
  };
}

function goText(): TierText {
  return {
    who: t('Больше ролей и откликов'),
    term: t('в месяц'),
    lead: t('Всё из Free, плюс:'),
    items: [
      t('Оценка соответствия вакансии: по 3 ролям'),
      t('Сопроводительное письмо и резюме под вакансию: 30 в месяц'),
      t('Тренировки собеседований: 3 в месяц'),
      t('Хочу в компанию и адаптация на новом месте'),
      t('ИИ карьерный консультант: 10 диалогов в месяц'),
    ],
    action: {
      label: t('Выбрать {name}', { name: TARIFF_NAMES.go }),
      href: '/signup?plan=basic&from=home',
    },
  };
}

function proText(): TierText {
  return {
    who: t('Подготовка к собеседованиям и все роли'),
    term: t('в месяц'),
    lead: t('Всё из Standard, плюс:'),
    items: [
      t('Оценка соответствия вакансии: по всем ролям'),
      t('Сопроводительное письмо и резюме под вакансию: 150 в месяц'),
      t('Тренировки собеседований: 15 в месяц'),
      t('Вопросы к собеседованиям, проверка навыков'),
      t('ИИ карьерный консультант: 40 диалогов в месяц'),
    ],
    action: {
      label: t('Выбрать {name}', { name: TARIFF_NAMES.pro }),
      href: '/signup?plan=pro&from=home',
    },
  };
}

function maxText(): TierText {
  return {
    who: t('Резюме, письма и тренировки без лимита'),
    term: t('в месяц'),
    lead: t('Всё из Pro, плюс:'),
    items: [
      t('Резюме и письма для откликов в одно нажатие: без лимита'),
      t('Тренировки собеседований: без лимита'),
      t('Разбор прохождения интервью'),
      t('Помощь в торге по офферу'),
      t('Ведение аккаунта и оптимизация профиля LinkedIn'),
      t('ИИ карьерный консультант: без ограничений'),
    ],
    action: {
      label: t('Выбрать {name}', { name: TARIFF_NAMES.max }),
      href: '/signup?plan=max&from=home',
    },
  };
}

/** Tiers in the order and with the names and prices of tariffsData.ts. */
export function homeTiers(): readonly HomeTier[] {
  const texts = tierTexts();
  return TARIFF_LEVELS.map((level) => {
    const text = texts[level.id];
    return {
      id: level.id,
      name: level.name,
      who: text.who,
      price: text.price ?? level.price,
      term: text.term,
      ...(text.lead ? { lead: text.lead } : {}),
      items: text.items,
      action: text.action,
      ...(text.memberAction ? { memberAction: text.memberAction } : {}),
      recommended: level.id === 'pro',
    };
  });
}

export interface HomeFaqLink {
  readonly text: string;
  readonly href: string;
}

export interface HomeFaq {
  readonly question: string;
  readonly answer: string;
  readonly links?: readonly HomeFaqLink[];
}

/** Two columns of four. */
export function homeFaq(): readonly (readonly HomeFaq[])[] {
  return [productQuestions(), trustQuestions()];
}

function productQuestions(): readonly HomeFaq[] {
  /** Cheapest paid tier, so the answer follows tariffsData.ts when prices change. */
  const fromPrice = TARIFF_LEVELS.find((level) => level.id === 'go')?.price ?? '';
  return [
    {
      question: t('Что я получу бесплатно?'),
      answer: t(
        'Free остаётся с вами навсегда, карта не нужна. В нём оценка профиля, должности, на которые вы проходите, подбор вакансий по одной роли с процентом совпадения и 2 отклика в месяц с резюме и письмом под вакансию.',
      ),
    },
    {
      question: t('Сколько стоит?'),
      answer: t('Free бесплатно и без срока, карта не нужна. Платные тарифы от {price} в месяц.', {
        price: fromPrice,
      }),
    },
    {
      question: t('Кем я могу работать с моим опытом?'),
      answer: t(
        'Загрузите резюме или расскажите о себе. Покажем должности, на которые вы проходите уже сейчас, чего не хватает для соседних и сколько там платят. Знать свою профессию заранее не нужно.',
      ),
    },
    resumeQuestion(),
  ];
}

function trustQuestions(): readonly HomeFaq[] {
  return [
    {
      question: t('Кто отправляет отклики?'),
      answer: t(
        'Приложение для Mac или Windows, по вашему нажатию. ИИ готовит резюме, письмо и ответы на анкету из ваших фактов, вы их видите и можете поправить. Без вашего нажатия ничего не уйдёт. Все отклики видны одним списком.',
      ),
    },
    {
      question: t('Что с моим резюме и данными?'),
      answer: t(
        'Профиль видите только вы. Работодатели его не видят, отклик получает только компания, куда он отправлен. Резюме и письма собираются из ваших фактов, и вы правите текст до отправки.',
      ),
    },
    {
      question: t('Можно ли вернуть деньги?'),
      answer: t(
        'Да, напишите на support@openqareer.com. Если отмените платный тариф, профиль и история останутся на Free.',
      ),
    },
    relocationQuestion(),
  ];
}

/** Ответ называет только те инструменты, что есть на языке страницы, и сам станет полным. */
function resumeQuestion(): HomeFaq {
  const own = t(
    'Подключите LinkedIn или hh.ru, загрузите резюме или просто расскажите о себе. ИИ задаст вопросы о ваших результатах и соберёт резюме сам.',
  );
  const builder = pageHref('/tools/resume')
    ? ` ${t('Можно начать и с нуля в конструкторе резюме.')}`
    : '';
  return {
    question: t('Как составить резюме, если не умею?'),
    answer: own + builder,
    links: [{ text: t('конструкторе резюме'), href: '/tools/resume' }],
  };
}

function relocationAnswer(): string {
  const values = { count: CALC_COUNTRIES.length };
  const calculator = pageHref('/tools/salary-calculator') !== null;
  const relocation = pageHref('/tools/relocation') !== null;
  if (calculator && relocation) {
    return t(
      'Да: удалённые и зарубежные вакансии, расчёт зарплаты на руки в {count} странах и оценка путей переезда.',
      values,
    );
  }
  if (calculator) {
    return t(
      'Да: удалённые и зарубежные вакансии и расчёт зарплаты на руки в {count} странах.',
      values,
    );
  }
  if (relocation) return t('Да: удалённые и зарубежные вакансии и оценка путей переезда.');
  return t('Да: удалённые и зарубежные вакансии.');
}

function relocationQuestion(): HomeFaq {
  return {
    question: t('Подходит ли, если я хочу переехать или работать удалённо?'),
    answer: relocationAnswer(),
    links: [
      { text: t('расчёт зарплаты на руки'), href: '/tools/salary-calculator' },
      { text: t('оценка путей переезда'), href: '/tools/relocation' },
    ],
  };
}
