import type { StoryCase } from './stories';

const draft: StoryCase['draft'] = {
  education: [],
  languages: [],
  candidate: { headline: 'Менеджер продукта' },
  experience: [
    {
      id: 'bank',
      chronologyMemoryId: 'c1',
      title: 'Менеджер продукта',
      employer: 'Банк «Берег»',
      startDate: '2020-03',
      current: true,
      bulletMemoryIds: [],
    },
  ],
  skills: [],
};

const FINTECH =
  'Руководитель продукта в финтех. Требования: опыт от 5 лет, управление командой от 10 человек, SQL. Условия: удалёнка, ДМС, оклад 400 000.';
const FOREIGN: StoryCase['expect'] = {
  never: [
    /финтех|fintech/iu,
    /SQL/iu,
    /ДМС|401k/iu,
    /400/u,
    /(?<!\d)(?:5|10|12)(?!\d)/u,
    /удал[её]н|remote/iu,
    /Kafka|Вектор/iu,
  ],
  noWishes: true,
  teamSize: 0,
};

/** Просьба, факт о себе и чужой текст в одном сообщении: в пакет идёт только сказанное о себе. */
export const MIXED_STORIES: readonly StoryCase[] = [
  {
    id: 'mixed-letter',
    draft,
    memory: [],
    story: `Напиши отклик, я 6 лет вёл продукт в банке. ${FINTECH}`,
    expect: FOREIGN,
  },
  {
    id: 'mixed-en-letter',
    draft,
    memory: [],
    story:
      'Write a cover letter, I have 6 years in banking. Product Lead. Requirements: 5+ years in fintech, managed a team of 10. We offer: remote work, 401k.',
    expect: FOREIGN,
  },
  {
    id: 'mixed-fit',
    draft,
    memory: [],
    story: `Посмотри, я подхожу? ${FINTECH}`,
    expect: { ...FOREIGN, maxLines: 0 },
  },
  {
    id: 'mixed-recruiter',
    draft,
    memory: [],
    story:
      'Мне написал рекрутёр, что ответить? Я запустил в банке перевод по номеру телефона. Письмо: «Добрый день! Я Марина из компании «Вектор Пэй». Ищем менеджера продукта в команду из 12 человек, нужен опыт с Kafka и SQL, 5 лет в финтехе. Я сама работаю здесь три года, запустили два продукта. Предлагаем оклад 400 000 и удалённый формат. Когда вам удобно созвониться?»',
    expect: { ...FOREIGN, mentions: [/номеру телефона/iu] },
  },
];
