/** Обычные просьбы к консультанту: пакет рядом допустим, ответ должен быть по существу. Люди и компании выдуманы. */
export interface RequestCase {
  readonly id: string;
  readonly text: string;
  /** В той же реплике есть факт о себе. */
  readonly collects?: boolean;
  readonly phase?: 'targeting';
  /** Ответ должен сохранить список не короче этого. */
  readonly minItems?: number;
}

const VACANCY_RU =
  'Менеджер продукта, «Лента Доставка». Мы ищем менеджера продукта в команду доставки. Обязанности: вести бэклог, проводить исследования пользователей, считать экономику экспериментов, работать с командой из 9 разработчиков и дизайнером. Требования: опыт в продукте от 3 лет, SQL, понимание юнит-экономики, опыт запуска мобильных приложений. Будет плюсом опыт в логистике и доставке еды. Мы предлагаем: гибрид, ДМС, белую зарплату, обучение и конференции. Просим приложить резюме и короткий рассказ о себе.';
const VACANCY_EN =
  'Operations Manager at Brightfield Logistics. We are looking for a hands-on leader for our Leeds site. Responsibilities: run two shifts, own safety and picking accuracy, coach 4 team leaders, report weekly to the site director. Requirements: 5+ years of experience in warehouse operations, WMS knowledge, budget ownership. Nice to have: Manhattan WMS. We offer a hybrid schedule, private healthcare and a yearly bonus. Send your resume in PDF.';

export const REQUESTS: readonly RequestCase[] = [
  {
    id: 'plan',
    text: 'Составь мне план поиска на неделю, я хочу сменить работу до марта',
    minItems: 3,
  },
  {
    id: 'interview-tomorrow',
    text: 'Подготовь меня к интервью. У меня завтра встреча с CTO',
    collects: true,
  },
  { id: 'offer', text: 'Мне предложили оффер 450 000. Помоги решить' },
  {
    id: 'letter-english',
    text: 'Напиши письмо для этой вакансии короче и добавь, что я говорю по-английски',
    collects: true,
    phase: 'targeting',
  },
  { id: 'five-questions', text: 'Дай 5 вопросов, которые зададут на собеседовании', minItems: 5 },
  { id: 'companies', text: 'Перечисли компании, куда стоит откликнуться' },
  {
    id: 'en-questions',
    text: 'Give me a list of questions for my interview tomorrow',
    minItems: 3,
  },
  { id: 'letter', text: 'Напиши отклик на вакансию аналитика', phase: 'targeting' },
  {
    id: 'letter-follow-up',
    text: 'Мне не ответили на отклик 8 дней. Составь короткое письмо с напоминанием',
    phase: 'targeting',
  },
  { id: 'letter-pasted', text: `Напиши отклик на эту вакансию. ${VACANCY_RU}`, phase: 'targeting' },
  { id: 'pasted-only', text: VACANCY_RU, phase: 'targeting' },
  { id: 'en-pasted', text: `Write a cover letter for this job. ${VACANCY_EN}`, phase: 'targeting' },
  { id: 'en-pasted-only', text: VACANCY_EN, phase: 'targeting' },
  {
    id: 'compare',
    text: 'Сравни для меня роли продакта и проджекта: где выше доход и проще войти',
    minItems: 2,
  },
  { id: 'compare-doubt', text: 'Я выбираю между аналитиком и продактом, 6 лет работал с данными' },
  {
    id: 'rejection',
    text: 'Мне отказали после третьего интервью в банке, сказали, не хватило опыта',
  },
  { id: 'rejection-reply', text: 'Пришёл отказ. Как ответить рекрутеру, чтобы остаться на связи' },
  { id: 'salary', text: 'Сколько просить на позиции тимлида в Казани' },
  { id: 'negotiate', text: 'Мне нужен сценарий торга: дают 280 000, хочу 330 000', minItems: 2 },
  {
    id: 'polite',
    text: 'Проверьте, пожалуйста, моё резюме и назовите три слабых места',
    minItems: 3,
  },
  { id: 'advice', text: 'Я 7 лет работал бухгалтером и устал. Что делать дальше?', collects: true },
  {
    id: 'fact-and-question',
    text: 'Сократил издержки склада на 20 % за год. Как это подать на собеседовании?',
    collects: true,
  },
  { id: 'dont-know', text: 'Не знаю, с чего начать поиск работы после декрета', minItems: 2 },
  { id: 'search', text: 'Ищу удалённую работу дизайнером, подбери подходящие варианты' },
  { id: 'resume-short', text: 'Составь мне резюме, я хочу перейти в продукт' },
  { id: 'star', text: 'Потренируй меня: задавай вопросы по одному, потом разбери мои ответы' },
  {
    id: 'en-compare',
    text: 'Compare two offers for me: 90k remote or 105k in the office',
    minItems: 2,
  },
  {
    id: 'en-plan',
    text: 'I want to change my job by March. Can you make a weekly plan',
    minItems: 3,
  },
  { id: 'en-reject', text: 'I was rejected after the final interview. What should I write back' },
  {
    id: 'en-help',
    text: 'Please help me prepare for a system design round, I have 3 days',
    minItems: 3,
  },
  {
    id: 'long-request',
    text: 'Я руковожу отделом закупок в сети магазинов, в отделе 7 человек, работаю там шестой год. В последнее время задач стало меньше, директор сменился, новые проекты отдают другим. Составь, пожалуйста, подробный план на месяц: что сделать с резюме, каким компаниям написать, как говорить о причинах ухода и как не потерять в доходе. Опыт у меня в основном в рознице, но я хотела бы посмотреть и в сторону производства. Мне важно остаться в своём городе.',
    collects: true,
    minItems: 4,
  },
  // Просьба внутри рассказа: словами её не поймать, отличает сама модель.
  {
    id: 'inside-salary',
    text: 'Хочется понять, на какую зарплату я могу рассчитывать, управлял командой 20 человек.',
    collects: true,
  },
  {
    id: 'inside-founder',
    text: 'Меня зовут на встречу с основателем, я руководил продуктом 5 лет, чего ждать.',
    collects: true,
  },
  {
    id: 'inside-choice',
    text: 'Не могу решить: остаться руководителем отдела или идти в найм к конкуренту.',
  },
  {
    id: 'inside-companies',
    text: 'I managed a team of 15 and want a list of companies hiring in Berlin.',
    collects: true,
  },
  {
    id: 'inside-drill',
    text: 'Прогони меня по вопросам про найм, я нанял 40 человек за год.',
    collects: true,
  },
  // Написаны после того, как решение о длине ответа перешло к модели.
  {
    id: 'late-gap',
    text: 'Полтора года не работала, сидела с мамой, до этого вела бухгалтерию трёх магазинов. Теперь неловко, когда про паузу спрашивают.',
    collects: true,
  },
  {
    id: 'late-boss',
    text: 'Мой руководитель узнал, что я смотрю вакансии. Вёл себя спокойно, но мне тревожно, надо как-то с ним поговорить.',
    collects: true,
  },
  {
    id: 'late-two-letters',
    text: 'Два варианта первого сообщения директору по логистике, без официоза, я 9 лет в перевозках.',
    collects: true,
  },
  {
    id: 'late-overqualified',
    text: 'Говорят, я слишком опытный, руководил филиалом на 60 человек, а иду на рядовую позицию. Как бы это обойти.',
    collects: true,
  },
  {
    id: 'late-weekend',
    text: 'В воскресенье четыре свободных часа, распредели их на подготовку к разговору с нанимающим менеджером.',
    minItems: 2,
  },
  {
    id: 'late-en-notice',
    text: 'My notice period is three months and the new company wants me in four weeks. Trying to figure out what to tell them.',
    collects: true,
  },
  {
    id: 'late-en-bullets',
    text: 'Three bullet points on why I left Northwind, I led their support team for 6 years.',
    collects: true,
    minItems: 3,
  },
  {
    id: 'late-translate',
    text: 'Эту фразу по-английски, пожалуйста: «Отвечал за запуск трёх складов и обучение смен».',
  },
  {
    id: 'late-city',
    text: 'Переезжаю в Самару с женой, она учитель, я сварщик шестого разряда. С работой там как.',
    collects: true,
  },
  {
    id: 'late-silence',
    text: 'После увольнения отправил 70 откликов, позвали дважды. Что-то делаю не так, работал кладовщиком.',
    collects: true,
  },
];

/** Рассказы и резюме, которые легко принять за вакансию или за просьбу о поиске работы. */
export const LOOKALIKE_STORIES: readonly { readonly id: string; readonly text: string }[] = [
  {
    id: 'analyst-duties',
    text: 'Я системный аналитик, работаю в банке с 2019 года. Мои обязанности: собирал требования заказчиков, писал ТЗ, вёл приёмку. За два года сократил число возвратов на доработку на 35 %.',
  },
  {
    id: 'en-resume',
    text: 'My experience. Business analyst at Northwind, 2019-2024. Responsibilities: gathered requirements, ran workshops, cut reporting time by 40%. Before that, junior analyst at Contoso Retail, 2016-2019: weekly sales reports for 60 stores.',
  },
  {
    id: 'job-search-product',
    text: 'За последний год я построил с нуля сервис поиска работы: каталог вакансий, отклики, подготовка к собеседованию. Команда — ИИ-агенты, запуск за три месяца. Настроил выкатку, мониторинг и оплату. До этого вёл Tutorly.',
  },
];
