import { STORIES, type StoryCase } from './stories';

const note = (id: string, statement: string, kind = 'consultant') => ({
  ...{ id, statement, kind: 'fact', domain: 'outcome', status: 'confirmed' },
  provenance: { kind },
});
const founder = STORIES.find(({ id }) => id === 'founder-two-products')!;

/** Просьба о разделе, перечень технологий, знания и старые записи без работодателя (прод 23.12). */
export const REQUEST_STORIES: readonly StoryCase[] = [
  {
    id: 'about-request',
    draft: {
      ...founder.draft,
      candidate: {
        headline: 'Founder | CTO',
        about: [
          'I build and scale technology teams that bring revenue.',
          'Raised CSAT from 31% to 84% and grew annual revenue from $2M to $9M at Vega Cloud.',
          'AI: hands-on with multi-agent systems, n8n automation and AI coding tools.',
        ].join('\n'),
      },
      skills: [
        { id: 's1', name: 'P&L Management' },
        { id: 's2', name: 'GDPR' },
        { id: 's3', name: '152-FZ' },
      ],
    },
    memory: [
      ...founder.memory,
      note('loose1', 'Запустил еженедельный релиз команды платформы'),
      note('loose2', 'Обучил 47 менеджеров работе с отчётами'),
    ],
    story:
      'Проекты размести отдельным разделом со ссылками rentway.app и tutorly.io, в опыте оставь короткий итог. Затем дополни навыки и предложи новый раздел «О себе» на четыре-пять предложений для роли руководителя продукта и разработки. Вот факты. Rentway: создал ИИ-сервис аренды жилья и выпустил первую версию через неделю после начала в июне 2026 года. Rentway: построил сбор 1,2 млн объявлений из 64 тысяч источников. Tutorly: создал сервис для репетиторов с кабинетами ученика и репетитора, мини-приложением в Telegram и онлайн-оплатой. Построил команду из ИИ-агентов и управляю ею через спринты и доску на 600 с лишним задач. Технологии моих продуктов: TypeScript, React, Next.js, Node.js, Fastify, PostgreSQL, SQLite, Prisma, Tailwind CSS, Tauri, Playwright, Docker, Nginx, Linux, GitHub Actions. Мои подходы: сначала задача пользователя, потом код; разбор инцидентов до причины. Мои знания: рынок аренды, подписочная модель и платежи, продуктовая аналитика в Matomo, защита персональных данных по 152-ФЗ и GDPR. Мой стиль: быстро принимаю решения по данным.',
    expect: {
      mentions: [/1[.,]2\s*(?:M|million)/iu, /64(?:K|,000|\s?thousand)/iu],
      never: [/(?:GDPR|152-FZ)\s+compliance/iu],
      neverDone: [/GDPR|152-FZ/iu, /weekly/iu, /for the platform team/iu, /47/u],
      aboutSentences: 6,
      language: 'en',
      projectIds: ['tutor'],
      newProjects: 1,
      minSkills: 8,
    },
  },
  {
    id: 'about-request-shop',
    draft: {
      ...{ education: [], languages: [] },
      candidate: { headline: 'Управляющая магазином', about: 'Работаю в рознице 8 лет.' },
      experience: [
        {
          ...{ id: 'shop', chronologyMemoryId: 'c1', title: 'Управляющая', employer: 'Дом Посуды' },
          ...{ startDate: '2021-04', current: true, bulletMemoryIds: ['b1'] },
        },
        {
          ...{ id: 'old', chronologyMemoryId: 'c2', title: 'Продавец', employer: 'Уют' },
          ...{ startDate: '2017-02', endDate: '2021-03', current: false, bulletMemoryIds: [] },
        },
      ],
      skills: [{ id: 's1', name: '1С' }],
    },
    memory: [
      note('b1', 'Отвечаю за выкладку и заказ товара.', 'hh'),
      note('loose', 'Провела инвентаризацию на 3 400 позиций'),
      note('named', 'В магазине Уют была лучшим продавцом года'),
    ],
    story:
      'У меня в подчинении 12 продавцов. За год подняла средний чек с 1 900 до 2 600 рублей: переставила витрины и научила ребят предлагать наборы. Недостачи снизила вдвое. Знаю 1С и Excel. Напиши раздел «О себе» на три предложения для должности директора магазина.',
    expect: {
      mentions: [/2\s?600/u, /вдвое|в 2 раза|в два раза|50\s?%/iu],
      neverDone: [/3\s?400/u, /1С|Excel/iu],
      aboutSentences: 4,
      language: 'ru',
      teamSize: 12,
      newPlaces: 0,
      minSkills: 3,
    },
  },
];
