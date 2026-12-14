// Данные макета linkedin.html v2 для сверки LinkedIn.
const DAY_MS = 86_400_000;
const AT = '2026-11-29T10:00:00.000Z';

const offer = (key: string, text: string, applied: boolean) => ({
  key,
  variants: [text],
  doneAt: applied ? AT : null,
});

export function profile(applied: boolean) {
  const section = (id: string, current: string, text?: string) => ({
    id,
    current,
    offer: text ? offer(id, text, applied) : null,
  });
  return {
    kind: 'ready',
    rewriting: false,
    sections: [
      section(
        'headline',
        'Операционный директор · Северный Терминал',
        'Операционный директор · склады и транспорт · бюджет 140 млн ₽',
      ),
      section(
        'about',
        'Руковожу операциями складского терминала. Отвечаю за склад, транспорт и учётные системы.',
        'Руковожу операциями терминала «Северный Терминал»: бюджет 140 млн ₽ в год, склад, транспорт и команда. Ищу роль операционного директора в логистике и ритейле.',
      ),
      section(
        'experience',
        'Северный Терминал · Операционный директор. Руковожу операциями терминала.',
        'Бюджет 140 млн ₽ в год. Убрал ручную сверку документов на въезде: оборот контейнера сократился до 34 часов.',
      ),
      section(
        'skills',
        'Управление операциями · Логистика · Бюджетирование',
        'Управление операциями · Логистика · Бюджетирование · Цифровизация процессов · Управление командой',
      ),
      section('education', 'СПбГУТ · логистика и управление цепями поставок'),
      section('courses', 'Курс по управлению складом · 2023'),
      section('languages', 'Русский — родной · английский — B2'),
    ],
  };
}

export const WEEKDAYS = ['mon', 'tue', 'wed', 'thu', 'fri'];

export const RHYTHM = {
  postsPerWeek: 1,
  days: ['fri'],
  time: '10:00',
  timezone: 'Europe/Moscow',
  comments: {
    perDay: 2,
    days: ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'],
    from: '10:00',
    to: '18:00',
  },
};

const queued = (id: string, kind: string, draftId: string, text: string, scheduledAt: string) => ({
  id,
  draftId,
  kind,
  text,
  scheduledAt,
  state: 'queued',
  updatedAt: AT,
  remindedAt: null,
  openUrl: null,
});

/** Комментарии очереди — сегодня и через несколько дней; посты — на датах макета. */
export function queue() {
  const today = new Date();
  today.setUTCHours(11, 20, 0, 0);
  const later = new Date(today.getTime() + 8 * DAY_MS);
  return [
    queued(
      'q1',
      'comment',
      'c1',
      'Мы прошли тот же путь: ежедневный разбор снял простои…',
      today.toISOString(),
    ),
    queued(
      'q2',
      'comment',
      'c2',
      'Согласен: каждая смена сама отвечает за окно, так мы и сократили оборот.',
      later.toISOString(),
    ),
    queued('q3', 'post', 'd1', 'Пост о сверке документов', '2026-12-04T07:00:00.000Z'),
    queued('q4', 'post', 'd2', 'Пост о единой учётной системе', '2026-12-09T07:00:00.000Z'),
  ];
}

const feedPost = (draftId: string, excerpt: string, comment: string) => ({
  draftId,
  postUrl: 'https://www.linkedin.com/posts/example',
  postExcerpt: excerpt,
  comment,
  state: 'draft',
  createdAt: AT,
  scheduledAt: null,
});

export const FEED = [
  feedPost(
    'f1',
    'Как мы ушли от ночных простоев. Три года мы разгружали суда ночью, потому что боялись простоев. Прошлой весной перестали: каждая смена сама отвечает за окно…',
    'Мы прошли тот же путь: ежедневный разбор оборота контейнера снял простои без ночных смен. Как вы договорились с перевозчиками об окнах?',
  ),
  feedPost('f2', 'Кого мы ищем в руководители складов', 'Черновик'),
  feedPost('f3', 'Оборот контейнера: что даёт ежедневный разбор', 'Черновик'),
];

const event = (
  id: string,
  kind: string,
  at: string,
  text: string | null,
  contact: unknown = null,
) => ({ id, kind, at, text, url: null, contact });

export const JOURNAL = {
  events: [
    event('reply:p1', 'replied', '2026-11-25T13:05:00.000Z', null, { id: 'p1', name: 'Павел Ким' }),
    event('queue:e2', 'comment_published', '2026-11-24T08:00:00.000Z', 'Склад и транспорт'),
    event('queue:e3', 'post_published', '2026-11-19T07:00:00.000Z', 'Оборот контейнера'),
  ],
  total: 4,
  offset: 0,
  limit: 20,
  month: { month: '2026-11-01', posts: 1, comments: 4, replies: 2 },
};

const draft = (id: string, status: string, topic: string, text: string) => ({
  id,
  kind: 'post',
  status,
  topic,
  text,
  ...(status === 'published' ? { publishedAt: '2026-11-19T07:00:00.000Z' } : {}),
});

export const DRAFTS = [
  draft(
    'd1',
    'draft',
    'Как мы убрали ручную сверку документов на въезде',
    'Полгода назад каждая машина стояла на въезде по 40 минут: сверяли бумаги вручную. Мы убрали сверку, и оборот контейнера сократился с 38 до 34 часов. Расскажу, что именно изменили и что не получилось.',
  ),
  draft('d2', 'approved', 'Как я перевёл склад на единую учётную систему', 'Текст поста'),
  draft('d3', 'published', 'Оборот контейнера: с 38 до 34 часов', 'Текст поста'),
];

const sample = (title: string, kind: string) => ({ title, kind, text: 'Текст образца' });

export const STRATEGY = {
  voiceSamples: [
    sample('Оборот контейнера: с 38 до 34 часов', 'post'),
    sample('Письмо в «Северный Терминал»', 'letter'),
    sample('Комментарий Павлу Киму', 'comment'),
  ],
  audience: 'Руководители логистики и ритейла',
  topics: ['Оборот контейнера', 'Склад и транспорт', 'Учётные системы', 'Управление командой'],
  frequency: 'weekly',
};

const topic = (letter: string, title: string) => ({
  id: letter.repeat(64),
  title,
  source: 'Резюме',
  sourceRef: `resume:${letter}`,
});

export const TOPICS = {
  items: [topic('a', 'Бюджет 140 млн ₽ в год'), topic('b', 'Учётная система на 14 складах')],
  total: 2,
  cadence: { timezone: 'UTC', lastPublishedAt: null, nextAllowedAt: null, canPublish: true },
};

export const QUOTA = 'Ваши посты: осталось 0 из 3 в этом месяце. Обновится 1 января.';
