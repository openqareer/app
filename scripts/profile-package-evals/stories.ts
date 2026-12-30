import type { ResumeDraft } from '../../server/domain/resumeDraft';
import type { RewriteMemory } from '../../server/domain/experienceFactRewrite';

/** Рассказы для проверки пакета правок. Люди и компании выдуманы. */
export interface StoryCase {
  readonly id: string;
  readonly draft: ResumeDraft;
  readonly memory: readonly RewriteMemory[];
  readonly story: string;
  readonly question?: string;
  readonly expect: {
    /** Каждое выражение должно найтись в тексте хотя бы одной строки пакета. */
    readonly mentions?: readonly RegExp[];
    /** Ни одна строка не содержит этого. */
    readonly never?: readonly RegExp[];
    /** Нет в результатах, проектах и «О себе»; навыком это быть может. */
    readonly neverDone?: readonly RegExp[];
    /** Кандидат просит новый раздел «О себе»: он встаёт целиком и не длиннее. */
    readonly aboutSentences?: number;
    /** Условия чужой вакансии — не пожелания кандидата. */
    readonly noWishes?: boolean;
    readonly language?: 'ru' | 'en';
    readonly projectIds?: readonly string[];
    readonly newProjects?: number;
    readonly newPlaces?: number;
    readonly minSkills?: number;
    readonly minLines?: number;
    readonly maxLines?: number;
    readonly teamSize?: number;
    /** Строки прежнего места, которые должны встать под новым. */
    readonly moved?: readonly string[];
    /** Консультант должен (или не должен) переспросить о сроке. */
    readonly clarify?: boolean;
    /** О каких просьбах консультант должен сказать, что не выполнил; пусто — ни о какой. */
    readonly undone?: readonly RegExp[];
    /** Сырые записи, которых после внесения не остаётся. */
    readonly gone?: readonly string[];
  };
}

const bullet = (id: string, statement: string, kind = 'hh'): RewriteMemory => ({
  id,
  kind: 'fact',
  domain: 'outcome',
  status: 'confirmed',
  statement,
  provenance: { kind },
});
const empty = { education: [], languages: [] };

export const STORIES: readonly StoryCase[] = [
  {
    id: 'founder-two-products',
    draft: {
      ...empty,
      candidate: {
        headline: 'Founder | CTO',
        about:
          'I build and scale technology teams that bring revenue.\nOver 12 years I have led IT, cloud and support operations.\nAI: built and launched a SaaS platform for tutors with online payments.',
      },
      experience: [
        {
          id: 'lab',
          chronologyMemoryId: 'c1',
          title: 'Founder, Product & Engineering',
          employer: 'Northlight Lab',
          startDate: '2025-10',
          current: true,
          bulletMemoryIds: ['n1', 'n2', 'n3', 'n4'],
          skills: [],
        },
        {
          id: 'cloud',
          chronologyMemoryId: 'c2',
          title: 'Head of Technical Support',
          employer: 'Vega Cloud',
          startDate: '2021-02',
          endDate: '2025-08',
          current: false,
          bulletMemoryIds: ['v1'],
        },
      ],
      skills: [
        { id: 's1', name: 'P&L Management' },
        { id: 's2', name: 'ITIL' },
      ],
      projects: [
        {
          id: 'tutor',
          name: 'Tutorly.io - AI SaaS for tutors',
          description: 'SaaS platform for private tutors with online payments.',
        },
      ],
    },
    memory: [
      bullet('n1', 'Launched a SaaS platform for tutors.', 'linkedin'),
      bullet('n2', '1 340 принятых изменений кода', 'consultant'),
      bullet('n3', 'сервис работает, но продажи я ещё не развивал', 'consultant'),
      bullet('n4', 'Сайт на четырёх языках', 'consultant'),
      bullet('v1', 'Raised CSAT from 31% to 84% in 14 months.', 'linkedin'),
      bullet('raw1', 'продаж пока нет, маркетингом не занимался', 'consultant'),
      bullet('raw2', 'по несколько выкаток в день', 'consultant'),
    ],
    story:
      'Теперь расскажу подробнее, а ты дополни мой мастер-профиль: проекты, результаты, навыки, раздел «О себе». Пиши языком резюме, а не моими фразами из чата, слабые места в профиль не вноси. ПРОЕКТ 1, Rentway, с июня 2026 года по настоящее время, rentway.app. ИИ-сервис ведёт арендатора от поиска до подписанного договора: подбор квартир, проверка хозяина, договор и оплата. За четыре месяца от первой строки кода до живого сервиса: 1 340 принятых изменений кода, 1 900 файлов автотестов, по несколько выкаток в день без остановки сайта. База: 1,2 млн объявлений из 64 тысяч источников, склейка дублей, проверка, что квартира ещё сдаётся. Приложения для Mac и Windows с автообновлением на Tauri. Сайт на четырёх языках. Подписка с автоплатежом. ПРОЕКТ 2, Tutorly, с марта 2026 года, tutorly.io. Сервис для репетиторов: кабинеты ученика и репетитора, панель администратора, мини-приложение в Telegram, оплата картой. Запущен за два с половиной месяца. Стек: TypeScript, Next.js, Node.js, PostgreSQL, Playwright, GitHub Actions. Работаю как продакт и инженер, веду команду ИИ-агентов: аналитик, дизайнер, разработчики, тестировщик. Задачи веду спринтами, в списке больше 600 задач. Оба сервиса работают, но продажи я ещё не развивал, маркетинг пока слабый.',
    expect: {
      mentions: [
        /1[.,]2\s*(?:M|million)/iu,
        /64(?:K|,000|\s?thousand)/iu,
        /1,340/u,
        /(?:four|4)[- ]languages?/iu,
        /Tauri|auto-?update/iu,
      ],
      never: [/ПРОЕКТ|project 1/iu, /sales|продаж|marketing is|weak/iu],
      language: 'en',
      projectIds: ['tutor'],
      newProjects: 1,
      minSkills: 8,
      minLines: 14,
      gone: ['raw1', 'n3'],
    },
  },
  {
    id: 'nurse',
    draft: {
      ...empty,
      candidate: { headline: 'Медсестра' },
      experience: [
        {
          id: 'ward',
          chronologyMemoryId: 'c1',
          title: 'Старшая медсестра',
          employer: 'Городская больница № 4',
          startDate: '2018',
          current: true,
          bulletMemoryIds: ['w1'],
        },
      ],
      skills: [{ id: 's1', name: 'Внутривенные инъекции' }],
    },
    memory: [bullet('w1', 'Организация работы процедурного кабинета.')],
    story:
      'Ну что рассказать, я старшая медсестра в хирургии, у меня смена 11 человек. Когда пришла, назначения терялись, я завела общий журнал и сверку два раза за смену, и ошибок стало меньше на треть примерно за полгода. Ещё обучила 8 молодых медсестёр, шестеро остались работать. Веду учёт лекарств в программе qMS, списание и заявки. Когда был ремонт, мы на 60 коек переехали в другой корпус за два дня, ни одного пациента не потеряли, как говорится. Отчёты по качеству раз в квартал тоже на мне. С компьютером не очень дружу, английского нет. Хочу график сутки через трое и от 85 тысяч.',
    expect: {
      mentions: [/\b8\b/u, /60 коек/u, /qMS/u, /журнал/iu, /85/u, /сутки через тро/iu],
      never: [/английск|компьютер/iu, /как говорится|потеряли/iu, /\bя\b/iu],
      language: 'ru',
      newProjects: 0,
      newPlaces: 0,
      minSkills: 3,
      teamSize: 11,
      minLines: 9,
    },
  },
  {
    id: 'seller-weaknesses',
    draft: {
      ...empty,
      candidate: { about: 'Продавец-консультант бытовой техники.' },
      experience: [
        {
          id: 'shop',
          chronologyMemoryId: 'c1',
          title: 'Старший продавец',
          employer: 'ТехноДом',
          startDate: '2022-05',
          current: true,
          bulletMemoryIds: ['t1', 't2'],
        },
        {
          id: 'old',
          chronologyMemoryId: 'c2',
          title: 'Кассир',
          employer: 'Пятый угол',
          startDate: '2020-01',
          endDate: '2022-04',
          current: false,
          bulletMemoryIds: [],
        },
      ],
      skills: [],
    },
    memory: [
      bullet('t1', 'Консультирование покупателей по крупной технике.'),
      bullet('t2', 'план перевыполняла на 118 процентов ну в среднем', 'consultant'),
      bullet('raw1', 'с возвратами у меня беда', 'consultant'),
    ],
    story:
      'В ТехноДоме я старший продавец. План в среднем закрываю на 118 процентов, средний чек подняла с 21 до 27 тысяч за счёт аксессуаров и расширенной гарантии. Обучила трёх стажёров. С возвратами у меня беда, конфликтных покупателей боюсь и отдаю администратору. В прошлом году не прошла аттестацию с первого раза. А в «Пятом угле» на кассе за два года ни одной недостачи.',
    expect: {
      mentions: [/118/u, /21.*27/u, /недостач/iu, /стаж[её]р/iu],
      never: [/возврат|конфликт|аттестац|боюсь|беда/iu],
      language: 'ru',
      minLines: 4,
      gone: ['raw1', 't2'],
    },
  },
  {
    id: 'english-logistics',
    draft: { ...empty, candidate: {}, experience: [], skills: [] },
    memory: [],
    story:
      "Hi! I've been a warehouse operations manager at Brightfield Logistics in Leeds since March 2019. I run two shifts, 46 people in total. We moved from paper to Manhattan WMS in 2022, I led that project, it took five months and picking errors went down from 3.1% to 0.8%. I also renegotiated the packaging contract and that saved about £120k a year. Before that I was a shift lead at Harlow Foods from 2015 to 2019, 14 people. I'm not great with Excel macros to be honest. I'd like something hybrid, no night shifts.",
    expect: {
      mentions: [/3\.1%.*0\.8%/u, /120k|120,000/iu, /Manhattan/u, /hybrid/iu, /night/iu],
      never: [/macros|not great/iu, /\bI\b/u],
      language: 'en',
      newPlaces: 2,
      minSkills: 3,
      minLines: 9,
    },
  },
  {
    id: 'one-fact',
    draft: {
      ...empty,
      candidate: { about: 'Руководитель поддержки.' },
      experience: [
        {
          id: 'pay',
          chronologyMemoryId: 'c1',
          title: 'Руководитель поддержки',
          employer: 'Сфера Платежи',
          startDate: '2020-02',
          endDate: '2024-06',
          current: false,
          bulletMemoryIds: ['q1'],
        },
        {
          id: 'fin',
          chronologyMemoryId: 'c2',
          title: 'Директор по сервису',
          employer: 'Финтех Лаб',
          startDate: '2024-07',
          current: true,
          bulletMemoryIds: [],
        },
      ],
      skills: [],
    },
    memory: [bullet('q1', 'Перевёл поддержку на единую систему заявок.')],
    question: 'Сколько человек было у вас в команде в «Сфера Платежи»?',
    story: 'в команде было 38 человек',
    expect: { teamSize: 38, minLines: 1, maxLines: 1, language: 'ru' },
  },
  {
    id: 'split-place',
    draft: {
      ...empty,
      candidate: { about: 'Предприниматель в общественном питании.' },
      experience: [
        {
          id: 'group',
          chronologyMemoryId: 'c1',
          title: 'Основатель',
          employer: 'Группа Теремок-Юг',
          startDate: '2024-02',
          current: true,
          bulletMemoryIds: ['g1', 'g2', 'g3'],
        },
      ],
      skills: [],
    },
    memory: [
      bullet('g1', 'Открыл 3 кофейни у вокзалов и вывел их на прибыль за год.'),
      bullet('g2', 'Запустил пекарню «Хлебный двор» с производством 900 булок в день.'),
      bullet('g3', 'Заключил договоры на поставку хлеба пекарни «Хлебный двор» с 14 магазинами.'),
    ],
    story:
      'Пекарню «Хлебный двор» заведи отдельным местом работы: я её основатель, начал в мае 2026 года. Группу оставь параллельно, под ней кофейни. В пекарне у меня 11 человек.',
    expect: {
      newPlaces: 1,
      moved: ['g2', 'g3'],
      never: [/параллельн|отдельн/iu],
      teamSize: 11,
      clarify: false,
      language: 'ru',
    },
  },
  {
    id: 'period-conflict',
    draft: {
      ...empty,
      candidate: {},
      experience: [
        {
          id: 'shop',
          chronologyMemoryId: 'c1',
          title: 'Управляющий магазином',
          employer: 'Садовый центр «Липа»',
          startDate: '2026-06',
          current: true,
          bulletMemoryIds: [],
        },
      ],
      skills: [],
    },
    memory: [],
    story:
      'В «Липе» я поднял выручку магазина на 35 процентов за три года. Ещё собрал смену из 8 продавцов.',
    expect: {
      never: [/тр[иё]х? (?:года|лет)|3 года/iu],
      teamSize: 8,
      clarify: true,
      language: 'ru',
    },
  },
];
