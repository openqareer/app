/** Обычные просьбы к консультанту: пакет рядом допустим, укороченный ответ — нет. Люди и компании выдуманы. */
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
  { id: 'plan', text: 'Составь мне план поиска на неделю, я хочу сменить работу до марта', minItems: 3 },
  { id: 'interview-tomorrow', text: 'Подготовь меня к интервью. У меня завтра встреча с CTO', collects: true },
  { id: 'offer', text: 'Мне предложили оффер 450 000. Помоги решить' },
  { id: 'letter-english', text: 'Напиши письмо для этой вакансии короче и добавь, что я говорю по-английски', collects: true, phase: 'targeting' },
  { id: 'five-questions', text: 'Дай 5 вопросов, которые зададут на собеседовании', minItems: 5 },
  { id: 'companies', text: 'Перечисли компании, куда стоит откликнуться' },
  { id: 'en-questions', text: 'Give me a list of questions for my interview tomorrow', minItems: 3 },
  { id: 'letter', text: 'Напиши отклик на вакансию аналитика', phase: 'targeting' },
  { id: 'letter-follow-up', text: 'Мне не ответили на отклик 8 дней. Составь короткое письмо с напоминанием', phase: 'targeting' },
  { id: 'letter-pasted', text: `Напиши отклик на эту вакансию. ${VACANCY_RU}`, phase: 'targeting' },
  { id: 'pasted-only', text: VACANCY_RU, phase: 'targeting' },
  { id: 'en-pasted', text: `Write a cover letter for this job. ${VACANCY_EN}`, phase: 'targeting' },
  { id: 'en-pasted-only', text: VACANCY_EN, phase: 'targeting' },
  { id: 'compare', text: 'Сравни для меня роли продакта и проджекта: где выше доход и проще войти', minItems: 2 },
  { id: 'compare-doubt', text: 'Я выбираю между аналитиком и продактом, 6 лет работал с данными' },
  { id: 'rejection', text: 'Мне отказали после третьего интервью в банке, сказали, не хватило опыта' },
  { id: 'rejection-reply', text: 'Пришёл отказ. Как ответить рекрутеру, чтобы остаться на связи' },
  { id: 'salary', text: 'Сколько просить на позиции тимлида в Казани' },
  { id: 'negotiate', text: 'Мне нужен сценарий торга: дают 280 000, хочу 330 000', minItems: 2 },
  { id: 'polite', text: 'Проверьте, пожалуйста, моё резюме и назовите три слабых места', minItems: 3 },
  { id: 'advice', text: 'Я 7 лет работал бухгалтером и устал. Что делать дальше?', collects: true },
  { id: 'fact-and-question', text: 'Сократил издержки склада на 20 % за год. Как это подать на собеседовании?', collects: true },
  { id: 'dont-know', text: 'Не знаю, с чего начать поиск работы после декрета', minItems: 2 },
  { id: 'search', text: 'Ищу удалённую работу дизайнером, подбери подходящие варианты' },
  { id: 'resume-short', text: 'Составь мне резюме, я хочу перейти в продукт' },
  { id: 'star', text: 'Потренируй меня: задавай вопросы по одному, потом разбери мои ответы' },
  { id: 'en-compare', text: 'Compare two offers for me: 90k remote or 105k in the office', minItems: 2 },
  { id: 'en-plan', text: 'I want to change my job by March. Can you make a weekly plan', minItems: 3 },
  { id: 'en-reject', text: 'I was rejected after the final interview. What should I write back' },
  { id: 'en-help', text: 'Please help me prepare for a system design round, I have 3 days', minItems: 3 },
  { id: 'long-request', text: 'Я руковожу отделом закупок в сети магазинов, в отделе 7 человек, работаю там шестой год. В последнее время задач стало меньше, директор сменился, новые проекты отдают другим. Составь, пожалуйста, подробный план на месяц: что сделать с резюме, каким компаниям написать, как говорить о причинах ухода и как не потерять в доходе. Опыт у меня в основном в рознице, но я хотела бы посмотреть и в сторону производства. Мне важно остаться в своём городе.', collects: true, minItems: 4 },
];
