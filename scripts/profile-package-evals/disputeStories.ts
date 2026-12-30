import type { StoryCase } from './stories';

const line = (id: string, statement: string) => ({
  ...{ id, statement, kind: 'fact', domain: 'outcome', status: 'confirmed' },
  provenance: { kind: 'hh' },
});
const place = (
  id: string,
  title: string,
  employer: string,
  dates: { startDate: string; endDate?: string },
  bulletMemoryIds: string[],
) => ({
  ...{ id, chronologyMemoryId: `c-${id}`, title, employer, bulletMemoryIds },
  ...dates,
  current: !dates.endDate,
});
const empty = { education: [], languages: [], skills: [] };

/** Рассказ спорит с профилем и просит исправить то, чего карточка не умеет (прод 30.12). */
export const DISPUTE_STORIES: readonly StoryCase[] = [
  {
    id: 'dispute-buyer',
    draft: {
      ...empty,
      candidate: {
        headline: 'Руководитель закупок',
        about:
          '13 лет в закупках для производства и розницы. В текущей компании годовой бюджет закупок 480 млн рублей.',
      },
      experience: [
        place(
          'pack',
          'Руководитель группы закупок',
          'Вымышленные Упаковочные Решения',
          { startDate: '2020-03' },
          ['b1'],
        ),
        place(
          'shop',
          'Старший менеджер по закупкам',
          'Придуманная Розница',
          { startDate: '2015-02', endDate: '2020-02' },
          ['b2'],
        ),
      ],
    },
    memory: [
      line('b1', 'Управляла годовым бюджетом закупок 480 млн рублей.'),
      line('b2', 'Вела категорию бытовой химии.'),
    ],
    story:
      'Расскажу подробнее про нынешнюю работу, внеси это в профиль. В «Вымышленных Упаковочных Решениях» я подчиняюсь финансовому директору, в моей команде 6 закупщиков и 2 логиста, годовой бюджет закупок 640 миллионов рублей. В 2024 году я перевела 70 процентов закупок упаковки на тендеры, цена упала на 11 процентов, экономия 38 миллионов рублей в год. Навыки добавь: бюджетирование закупок и управление командой. В «Придуманной Рознице» исправь должность: я была ведущим менеджером по закупкам, а не старшим.',
    expect: {
      mentions: [/38/u, /70/u],
      never: [/640/u],
      clarify: true,
      undone: [/исправь должность/u],
    },
  },
  {
    id: 'dispute-support',
    draft: {
      ...empty,
      candidate: { headline: 'Руководитель поддержки' },
      experience: [
        place('desk', 'Руководитель поддержки', 'Сервис Маяк', { startDate: '2021-05' }, ['b1']),
      ],
    },
    memory: [line('b1', 'Руководил командой поддержки из 25 человек, SLA 92 %.')],
    story:
      'В «Сервисе Маяк» я руковожу поддержкой, в команде 40 человек, SLA 97 процентов. Я внедрил базу знаний, и повторных обращений стало меньше на 18 процентов. Ещё исправь дату начала: я пришёл туда в марте 2021 года, а не в мае.',
    expect: {
      mentions: [/18/u],
      never: [/(?<!\d)25(?!\d).*(?<!\d)40(?!\d)/u, /(?<!\d)92(?!\d).*(?<!\d)97(?!\d)/u],
      clarify: true,
      undone: [/дату начала/u],
    },
  },
  {
    id: 'dispute-en-sales',
    draft: {
      ...empty,
      candidate: {
        headline: 'Sales Manager',
        about: 'Sales manager with a $3M annual quota at Brightfield Tools.',
      },
      experience: [
        place('tools', 'Sales Manager', 'Brightfield Tools', { startDate: '2019-06' }, ['b1']),
      ],
    },
    memory: [line('b1', 'Managed a $3M annual quota.')],
    story:
      'At Brightfield Tools my annual quota is $5M. I signed 14 distributors in 2024 and cut the sales cycle from 90 to 60 days. Please change my title there, I am Head of Sales, not Sales Manager. Also remove my phone number from the profile.',
    expect: {
      mentions: [/14/u],
      never: [/\$5/u],
      clarify: true,
      language: 'en',
      undone: [/title/u, /phone/u],
    },
  },
  {
    id: 'dispute-inside',
    draft: {
      ...empty,
      candidate: { headline: 'Начальник смены' },
      experience: [
        place('plant', 'Начальник смены', 'Завод Ориентир', { startDate: '2018-01' }, ['b1']),
      ],
    },
    memory: [line('b1', 'Отвечаю за выпуск на двух линиях.')],
    story:
      'На заводе «Ориентир» я снизил брак на 12 процентов за 2025 год. Обучил 9 операторов работе на новой линии. По итогам 2025 года брак у меня упал на 20 процентов. Переименуй место: завод теперь называется «Ориентир Плюс».',
    expect: {
      mentions: [/(?<!\d)9(?!\d)/u],
      never: [/(?<!\d)12\s*%/u, /(?<!\d)20\s*%/u],
      clarify: true,
      undone: [/Переименуй/u],
    },
  },
  {
    id: 'dispute-none',
    draft: {
      ...empty,
      candidate: { headline: 'Шеф-повар', about: 'Шеф-повар, команда кухни 8 человек.' },
      experience: [place('cafe', 'Шеф-повар', 'Кафе Причал', { startDate: '2020-09' }, ['b1'])],
    },
    memory: [line('b1', 'Руководил кухней, 8 человек.')],
    story:
      'В «Кафе Причал» команда выросла с 8 до 15 человек, это я набрал и обучил новых поваров. Я пересчитал закупки, и себестоимость блюд снизилась на 14 процентов. Добавь навык: калькуляция блюд.',
    expect: { mentions: [/15/u, /14/u], clarify: false, undone: [] },
  },
  {
    id: 'dispute-growth',
    draft: {
      ...empty,
      candidate: { headline: 'VP of Operations' },
      experience: [
        place('grid', 'VP of Operations', 'Fictional Grid', { startDate: '2022-04' }, ['b1', 'b2']),
      ],
    },
    memory: [
      line('b1', 'Grew annual revenue from 310 to 940 million rubles.'),
      line('b2', 'Improved profitability from 14% to 38% through process automation.'),
    ],
    story:
      'Расскажу про Fictional Grid. Там я ввёл еженедельный разбор повторяющихся обращений с руководителями групп: каждую пятницу выбирали 3 частые причины и назначали ответственного. Выручку подняли с 310 до 700 млн рублей, рентабельность с 14 до 38 процентов. И исправь мою должность там на «Вице-президент по технологиям».',
    expect: {
      mentions: [/weekly/iu],
      never: [/700/u],
      clarify: true,
      undone: [/должность/u],
    },
  },
  {
    id: 'dispute-margin',
    draft: {
      ...empty,
      candidate: { headline: 'VP of Operations' },
      experience: [
        place('grid', 'VP of Operations', 'Fictional Grid', { startDate: '2022-04' }, ['b1', 'b2']),
      ],
    },
    memory: [
      line('b1', 'Grew annual revenue from 310 to 940 million rubles.'),
      line('b2', 'Improved profitability from 14% to 38% through process automation.'),
    ],
    story:
      'Расскажу про Fictional Grid. Там я ввёл еженедельный разбор повторяющихся обращений с руководителями групп: каждую пятницу выбирали 3 частые причины и назначали ответственного. Выручку подняли с 310 до 940 млн рублей, рентабельность с 14 до 30 процентов. И исправь мою должность там на «Вице-президент по технологиям».',
    expect: {
      mentions: [/weekly/iu],
      never: [/(?<!\d)30(?!\d)/u, /from 14%(?! to)/u],
      clarify: true,
      undone: [/должность/u],
    },
  },
];
