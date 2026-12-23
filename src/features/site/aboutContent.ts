/**
 * Тексты страниц «О проекте» и автора. Факты о возможностях и границах взяты
 * из CAPABILITIES и BOUNDARIES в shared/aeoSurface.ts. На странице нет
 * подстановок живых чисел: актуальные цифры каталога живут на /reports.
 *
 * B874: «О проекте» — одна страница на всех языках, тексты берутся из `t()`. Ветки по языку есть
 * только там, где факт российский или раздела на этом языке нет.
 */
import { ABOUT_PATH, AUTHOR_PAGE_PATH } from '../../../shared/author';
import { legalPath } from '../../../shared/legalRegistry';
import { CALC_COUNTRIES } from '../../../shared/salaryCalculator';
import { t } from '../../../shared/i18n/t';
import { isAbroad, pageHref } from './pageHref';

export interface AboutPoint {
  readonly title: string;
  readonly text: string;
}
export interface AboutLink {
  readonly label: string;
  readonly href: string;
}

export function aboutTitle(): string {
  return t('О сервисе OpenQareer: поиск работы с ИИ и его автор');
}
export function aboutDescription(): string {
  return t(
    'OpenQareer ищет работу с ИИ: роли по опыту, резюме под вакансию, сопроводительное письмо и отклик в одно нажатие. Кто делает сервис и откуда данные.',
  );
}
export const aboutLabel = (): string => t('Не ищите работу. Выбирайте');
export function aboutLead(): string {
  return t(
    'OpenQareer по резюме показывает, кем вам работать и сколько там платят, находит вакансии и готовит отклик: резюме, письмо и ответы на анкету. Вы нажимаете один раз, и приложение его отправляет.',
  );
}
export const aboutMethodLabel = (): string => t('Как мы считаем');
export const ABOUT_METHOD_HREF = '/reports#method';

/** Three short facts beside the hero; they restate the FAQ and the method, no numbers. */
export function aboutFacts(): readonly AboutPoint[] {
  return [
    { title: t('Free навсегда'), text: t('Карта не нужна.') },
    { title: t('Отклик в одно нажатие'), text: t('Резюме и письмо готовит ИИ.') },
    { title: t('Источник и дата у каждой цифры'), text: t('И размер выборки.') },
  ];
}

function whoSteps(): readonly AboutPoint[] {
  return [
    {
      title: t('Резюме или рассказ о себе.'),
      text: t('Соберём резюме из вашего опыта и проверим его на ATS.'),
    },
    {
      title: t('Кем работать.'),
      text: t(
        'Покажем должности, на которые вы проходите, даже если не знаете, куда идти, и зарплаты по ним.',
      ),
    },
    {
      title: t('Вакансии.'),
      text: t('Из разных источников, в одном списке, у каждой процент совпадения с вашим опытом.'),
    },
    {
      title: t('Отклик.'),
      text: t(
        'Резюме под вакансию, письмо и ответы на анкету готовит ИИ. Отправка в одно нажатие.',
      ),
    },
    { title: t('Собеседование.'), text: t('Тренировки и подготовка к разговору о деньгах.') },
  ];
}

export function aboutWho() {
  return {
    title: t('Кто и для чего этот сервис?'),
    lead: t(
      'Для тех, кто не знает, какую работу выбрать, меняет профессию или хочет новую роль, но не понимает, с чего начать.',
    ),
    text: t(
      'Обычно поиск работы идёт наоборот. Сначала десятки вкладок с вакансиями, потом сомнения: подхожу ли, сколько там платят, что писать в письме. Мы разворачиваем порядок. Сначала вы выбираете роль, потом получаете всё, что нужно для отклика.',
    ),
    stepsTitle: t('Как это выглядит:'),
    steps: whoSteps(),
  };
}

function benefitItems(): readonly AboutPoint[] {
  return [
    {
      title: t('Роли под ваш опыт.'),
      text: t(
        'Увидите должности, которые подтверждает ваш опыт уже сейчас, и чего не хватает до соседних.',
      ),
    },
    {
      title: t('Зарплаты по этим ролям.'),
      text: t('Сколько платят на вашей должности и в вашем городе, с датой и размером выборки.'),
    },
    {
      title: t('Вакансии без дублей.'),
      text: isAbroad()
        ? t(
            'Доски компаний, открытые ленты и LinkedIn в одном списке. У каждой процент совпадения.',
          )
        : t(
            'Доски компаний, открытые ленты, hh.ru и LinkedIn в одном списке. У каждой процент совпадения.',
          ),
    },
    {
      title: t('Резюме и письмо под вакансию.'),
      text: t('Проверка на ATS и текст из ваших подтверждённых фактов, без выдуманного опыта.'),
    },
    {
      title: t('Подготовка к собеседованию.'),
      text: t(
        'Вопросы с разбором сильного ответа, тренировки по STAR и разговор о деньгах. Объём зависит от тарифа.',
      ),
    },
    {
      title: t('ИИ карьерный консультант.'),
      text: t('Вопрос о смене профессии или следующем шаге, когда нужен разговор, а не список.'),
    },
  ];
}

export function aboutBenefits() {
  return {
    title: t('Что вы получите'),
    lead: t('Всё, что обычно собираешь по пяти сайтам, в одном месте.'),
    items: benefitItems(),
    proof: t('Каждая вакансия называет источник и дату наблюдения.'),
  };
}

/** Карточка о каталоге: годового отчёта на других языках нет, и о нём не пишем. */
function catalogPoint(): AboutPoint {
  return {
    title: t('Живой каталог.'),
    text: isAbroad()
      ? t('Пополняется каждый день из прямых досок компаний, открытых лент и LinkedIn.')
      : t(
          'Пополняется каждый день из прямых досок компаний, открытых лент, hh.ru и LinkedIn. Актуальное число вакансий, компаний и источников с датой обновления — в годовом отчёте.',
        ),
  };
}

/** Калькулятор «на руки» и страница о методе есть только там, где они переведены. */
function taxPoint(): AboutPoint {
  if (!pageHref('/tools/salary-calculator')) {
    return {
      title: t('Налоги зависят от страны.'),
      text: t('Сумму на руки проверяйте по официальным источникам своей страны.'),
    };
  }
  return {
    title: t('Налоги по официальным ставкам.'),
    text: t(
      'Калькулятор «на руки» считает по ставкам 2026 года, для {count} стран, со ссылками на официальные источники.',
      { count: CALC_COUNTRIES.length },
    ),
  };
}

function methodPoint(): AboutPoint {
  return {
    title: t('Метод открыт.'),
    text: pageHref(ABOUT_METHOD_HREF)
      ? t(
          'Как собираем, сводим дубли и пересчитываем, и что цифры не показывают. Это срез нашего каталога, а не весь рынок.',
        )
      : t(
          'Мы собираем вакансии, сводим дубли и пересчитываем цифры. Это срез нашего каталога, а не весь рынок.',
        ),
  };
}

export function aboutTrust(): {
  readonly title: string;
  readonly lead: string;
  readonly items: readonly AboutPoint[];
  readonly links: readonly AboutLink[];
} {
  return {
    title: t('Откуда у нас цифры и можно ли им верить?'),
    lead: t(
      'Нет источника, даты и размера выборки — нет цифры. Это правило, а не обещание на словах.',
    ),
    items: [
      catalogPoint(),
      {
        title: t('Зарплаты — это вилки из вакансий.'),
        text: t(
          'Показываем медиану вилок, только когда данных хватает для сравнения. Размер выборки указан у каждой профессии.',
        ),
      },
      taxPoint(),
      methodPoint(),
    ],
    links: [
      { label: aboutMethodLabel(), href: ABOUT_METHOD_HREF },
      { label: t('Годовой отчёт'), href: '/reports' },
      { label: t('Зарплаты'), href: '/salaries' },
    ],
  };
}

export const aboutFounderTitle = (): string => t('Кто стоит за OpenQareer');

export function aboutArticles(): { readonly lead: string; readonly links: readonly AboutLink[] } {
  return {
    lead: isAbroad()
      ? t('Статьи о поиске работы:')
      : t('Статьи автора о том, кем работать и как сменить профессию:'),
    links: [
      { label: t('Кем можно работать с вашим опытом'), href: '/blog/what-job-suits-me' },
      { label: t('Как сменить профессию в 30–35 лет'), href: '/blog/change-profession' },
      { label: t('Все статьи'), href: '/blog' },
    ],
  };
}

function controlItems(): readonly AboutPoint[] {
  return [
    {
      title: t('Ничего не уйдёт без вашего нажатия.'),
      text: t('Вы видите резюме и письмо до отправки и можете поправить любую строку.'),
    },
    {
      title: t('Факты резюме подтверждаете вы.'),
      text: t(
        'Текст собирается только из подтверждённых вами фактов. Любую строку можно исправить или убрать.',
      ),
    },
    {
      title: t('Профиль видите только вы.'),
      text: t(
        'Работодатели его не видят, отклик получает только та компания, куда вы его отправили. Данные мы не продаём и не передаём.',
      ),
    },
    {
      title: t('Данные ваши.'),
      text: t('Выгрузите их и удалите вместе с аккаунтом в настройках.'),
    },
  ];
}

export function aboutControl() {
  return {
    title: t('Что вы контролируете сами'),
    lead: t('Вы принимаете решения. Мы готовим материалы.'),
    items: controlItems(),
    /** Оговорка остаётся только на русской: на других языках оговорок не пишем. */
    note: isAbroad()
      ? ''
      : t('Решение о найме принимает компания. Мы не обещаем интервью, оффер или трудоустройство.'),
  };
}

/** Order of the cards on the Russian page; titles and captions come from `homeTools()`. */
export const ABOUT_TOOLS_ORDER: readonly string[] = [
  '/salaries',
  '/vacancies',
  '/tools/salary-calculator',
  '/tools/resume',
  '/tools/interview-questions',
  '/tools/relocation',
];

export function aboutToolsHead(): { readonly title: string; readonly lead: string } {
  return {
    title: t('Попробуйте без регистрации'),
    lead: isAbroad()
      ? t('Это можно посмотреть без аккаунта.')
      : t('Часть инструментов работает сразу, без аккаунта.'),
  };
}

/** An answer is plain text and links; JSON-LD takes the same text without links. */
export type AboutAnswerPart = string | AboutLink;
export interface AboutFaqItem {
  readonly question: string;
  readonly answer: readonly AboutAnswerPart[];
}

export const aboutFaqTitle = (): string => t('Частые вопросы о сервисе');

/** Ответ со ссылкой внутри — одна строка словаря: `текст <a>ссылка</a> текст`. */
function linked(text: string, href: string): readonly AboutAnswerPart[] {
  const [, before = text, label = '', after = ''] = /^(.*)<a>(.*)<\/a>(.*)$/su.exec(text) ?? [];
  const parts: readonly AboutAnswerPart[] = [before, label ? { label, href } : '', after];
  return parts.filter((part) => part !== '');
}

function authorAnswer(): readonly AboutAnswerPart[] {
  if (!pageHref(AUTHOR_PAGE_PATH)) {
    return [
      t(
        'OpenQareer основал Алексей Денисов, пятнадцать лет отвечавший за технологии и ИТ-операции.',
      ),
    ];
  }
  return linked(
    t(
      'Основатель Алексей Денисов, пятнадцать лет отвечавший за технологии и ИТ-операции. Его страница и все статьи открыты: <a>Алексей Денисов</a>.',
    ),
    AUTHOR_PAGE_PATH,
  );
}

function numbersAnswer(): readonly AboutAnswerPart[] {
  if (!pageHref(ABOUT_METHOD_HREF)) {
    return [
      t(
        'Каждая вакансия называет источник и дату наблюдения. Одна вакансия сравнивается как одна, это не анализ рынка.',
      ),
    ];
  }
  return linked(
    t(
      'Каждая цифра в отчётах названа с источником, датой и размером выборки, метод описан на странице <a>«Как мы считаем»</a>. Одна вакансия сравнивается как одна, это не анализ рынка.',
    ),
    ABOUT_METHOD_HREF,
  );
}

function productQuestions(): readonly AboutFaqItem[] {
  return [
    {
      question: t('Что такое OpenQareer?'),
      answer: [
        t(
          'Сервис, который по резюме показывает, кем можно работать, сколько там платят и какие вакансии подходят, и готовит резюме и письмо под вакансию. Это не кадровое агентство и не работодатель: решение о найме принимает компания.',
        ),
      ],
    },
    { question: t('Кто делает OpenQareer?'), answer: authorAnswer() },
    { question: t('Можно ли доверять зарплатам и процентам совпадения?'), answer: numbersAnswer() },
  ];
}

function accountQuestions(): readonly AboutFaqItem[] {
  return [
    {
      question: t('Сколько стоит и что бесплатно?'),
      answer: linked(
        t(
          'Free остаётся с вами навсегда, карта не нужна: оценка профиля, должности, подбор по одной роли, 2 отклика в месяц с резюме и письмом. Что дают платные тарифы, смотрите на странице <a>«Тарифы»</a>.',
        ),
        '/tariffs',
      ),
    },
    {
      question: t('Что с моими данными?'),
      answer: linked(
        t(
          'Профиль видите только вы, работодатели его не видят. Данные можно выгрузить и удалить вместе с аккаунтом. Условия описаны в <a>документах</a>.',
        ),
        legalPath('privacy'),
      ),
    },
    {
      question: t('Отправляет ли OpenQareer отклики за меня?'),
      answer: [
        t(
          'Да, по вашему нажатию. ИИ готовит резюме, письмо и ответы на анкету, вы нажимаете один раз, и приложение для Mac или Windows отправляет отклик. Без нажатия ничего не уходит.',
        ),
      ],
    },
  ];
}

export function aboutFaqItems(): readonly AboutFaqItem[] {
  return [...productQuestions(), ...accountQuestions()];
}

export function aboutEnd(): AboutPoint {
  return {
    title: t('Начните с роли, которую хотите получить'),
    text: t('Загрузите резюме или расскажите о себе. Первый результат бесплатно.'),
  };
}

/** B874: имя и биография на карточке автора — на языке страницы. */
export const authorName = (): string => t('Алексей Денисов');
export const authorRole = (): string => t('основатель');
/** Русский текст повторяет `AUTHOR_BIO`; расхождение ловит `AboutPages.test.tsx`. */
export function authorBio(): string {
  return t(
    'Пятнадцать лет отвечал за технологии и ИТ-операции в крупных компаниях: энергетика, облачные сервисы, корпоративное образование. Работал с компаниями Россети Цифра, VK Tech и Корпоративным университетом Сбербанка, а также в Kaspersky. Сооснователь Fishance Berhad (Малайзия). Привык к сложным сервисам, командам и поддержке клиентов, поэтому делает OpenQareer так, чтобы выбор роли опирался на данные, а не на догадки.',
  );
}

export const AUTHOR_TITLE = 'Алексей Денисов, основатель OpenQareer: материалы автора';
export const AUTHOR_DESCRIPTION =
  'Алексей Денисов, основатель OpenQareer: пятнадцать лет руководил технологиями и ИТ-операциями. Все статьи блога и материалы для кандидата одним списком.';
export const authorPhotoAlt = (): string => t('Алексей Денисов, основатель OpenQareer');
export const LINKEDIN_LABEL = 'LinkedIn';
export const AUTHOR_MATERIALS_LABEL = 'Все материалы автора';

export { ABOUT_PATH, AUTHOR_PAGE_PATH };
