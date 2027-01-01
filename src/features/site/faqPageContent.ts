/**
 * B569: the 48 answers of the /faq page, copied from the approved mockup
 * (landing-2026-10-26/02-faq.html). The landing keeps its own six in
 * publicSiteContent.ts. FAQPage JSON-LD is built from these same strings.
 */
import { BLUE_CARD_GENERAL, BLUE_CARD_REDUCED } from '../../../shared/countryFit/annualAmounts';
import { t } from '../../../shared/i18n/t';
import { TARIFF_LEVELS } from '../tariffs/tariffsData';
import { isAbroad } from './pageHref';
import { formatMoney } from './relocationLanguage';

/** Cheapest paid tier, so the answer follows tariffsData.ts when prices change. */
const fromPrice = () => TARIFF_LEVELS.find((level) => level.id === 'go')?.price ?? '';

export interface FaqLink {
  readonly text: string;
  readonly href: string;
}

export interface FaqEntry {
  readonly id: string;
  readonly question: string;
  readonly answer: string;
  readonly go?: FaqLink;
}

export interface FaqTopic {
  readonly id: string;
  readonly title: string;
  readonly link?: FaqLink;
  readonly items: readonly FaqEntry[];
}

/** Фото в резюме: ответ про Россию на других языках заменён на общий. */
function resumePhoto(): FaqEntry {
  if (isAbroad()) {
    return {
      id: 'resume-photo',
      question: t('Нужно ли фото в резюме?'),
      answer: t(
        'Зависит от страны: где-то фото ждут, а в США и Великобритании его лучше не ставить. Если ставите — нейтральное деловое, без обрезанных отпускных снимков.',
      ),
    };
  }
  return {
    id: 'resume-photo',
    question: t('Нужно ли фото в резюме?'),
    answer: t(
      'В России его часто ждут, в США и Великобритании фото лучше не ставить. Если ставите — нейтральное деловое, без обрезанных отпускных снимков.',
    ),
  };
}

/** НДФЛ — только российская реалия. */
function takeHomePay(): FaqEntry {
  if (isAbroad()) {
    return {
      id: 'take-home-pay',
      question: t('Как посчитать зарплату на руки?'),
      answer: t(
        'Налоги и взносы зависят от страны и вашего статуса. Возьмите ставки из официальных источников своей страны и считайте сумму за год, а не только за месяц.',
      ),
    };
  }
  return {
    id: 'take-home-pay',
    question: t('Как посчитать зарплату на руки?'),
    answer: t(
      'В России в 2026 году НДФЛ прогрессивный: 13 % с дохода до 2,4 млн ₽ за год, 15 % — с части от 2,4 до 5 млн ₽ и выше по шкале. Точнее — в калькуляторе.',
    ),
    go: { text: t('Калькулятор на руки'), href: '/tools/salary-calculator' },
  };
}

/** За пределами России вопрос не про hh.ru. */
function jobSites(): FaqEntry {
  if (isAbroad()) {
    return {
      id: 'job-sites-besides-hh',
      question: t('Где искать вакансии?'),
      answer: t(
        'На LinkedIn, сайтах компаний и досках вакансий. OpenQareer собирает вакансии с досок компаний, открытых лент и LinkedIn и показывает их одним списком без дублей.',
      ),
    };
  }
  return {
    id: 'job-sites-besides-hh',
    question: t('Где искать работу, кроме hh.ru?'),
    answer: t(
      'На LinkedIn, сайтах компаний и в Telegram-каналах. OpenQareer собирает вакансии с сайтов компаний, hh.ru, LinkedIn и Telegram-каналов и показывает их одним списком без дублей.',
    ),
  };
}

function employerPrivacy(): FaqEntry {
  if (isAbroad()) {
    return {
      id: 'will-my-employer-know',
      question: t('Узнает ли мой работодатель, что я ищу работу?'),
      answer: t(
        'Профиль в OpenQareer видите только вы. Работодателям уходят только отклики, которые вы отправили сами. Видимость резюме на LinkedIn настраивается там.',
      ),
    };
  }
  return {
    id: 'will-my-employer-know',
    question: t('Узнает ли мой работодатель, что я ищу работу?'),
    answer: t(
      'Профиль в OpenQareer видите только вы. Работодателям уходят только отклики, которые вы отправили сами. Видимость резюме на hh.ru и LinkedIn настраивается там.',
    ),
  };
}

/** Оценка переезда по шести вопросам — страница только на русском. */
function countryToMoveTo(): FaqEntry {
  if (isAbroad()) {
    return {
      id: 'which-country-to-move-to',
      question: t('В какую страну переехать работать?'),
      answer: t(
        'Туда, где для вашей профессии и гражданства есть понятный путь: оффер компании, виза для поиска работы или удалённая работа. Сравните требования к визе и порог зарплаты.',
      ),
    };
  }
  return {
    id: 'which-country-to-move-to',
    question: t('В какую страну переехать работать?'),
    answer: t(
      'Туда, где для вашей профессии и гражданства есть понятный путь: оффер компании, виза для поиска работы или удалённая работа. Ответьте на 6 вопросов — покажем три подходящих варианта.',
    ),
    go: { text: t('Пройти оценку'), href: '/tools/relocation' },
  };
}

/** Без калькулятора, которого на этом языке нет. */
function netPayGermany(): FaqEntry {
  if (isAbroad()) {
    return {
      id: 'net-pay-germany',
      question: t('Сколько остаётся на руки в Германии?'),
      answer: t(
        'При 5 000 € в месяц до налогов — около 3 130 € (I налоговый класс, без детей и церковного налога).',
      ),
    };
  }
  return {
    id: 'net-pay-germany',
    question: t('Сколько остаётся на руки в Германии?'),
    answer: t(
      'При 5 000 € в месяц до налогов — около 3 130 € (I налоговый класс, без детей и церковного налога). Посчитайте свою сумму.',
    ),
    go: { text: t('Посчитать'), href: '/tools/salary-calculator?country=DE' },
  };
}

function roleEntries1(): readonly FaqEntry[] {
  return [
    {
      id: 'how-to-find-a-job',
      question: t('Как найти работу?'),
      answer: t(
        'Начните с резюме под должность, на которую вы проходите, и список вакансий с процентом совпадения. Откликайтесь на свежие вакансии с письмом под каждую, а по ответам и собеседованиям проверяйте, что менять: резюме, выбор вакансий или подготовку.',
      ),
      go: { text: t('Загрузить резюме'), href: '/signup?from=faq' },
    },
    {
      id: 'which-job-to-choose',
      question: t('Какую работу выбрать, если не знаю, кем работать?'),
      answer: t(
        'Загрузите резюме или расскажите о себе: покажем должности, на которые вы проходите уже сейчас, чего не хватает для соседних и сколько там платят. Выбирать можно из них, а не из всего рынка.',
      ),
      go: { text: t('Узнать по своему резюме'), href: '/signup?from=faq' },
    },
    {
      id: 'what-jobs-fit-my-experience',
      question: t('Кем я могу работать с моим опытом?'),
      answer: t(
        'Выпишите не должности, а задачи и результаты за последние 3–5 лет. Те же задачи на рынке называются по-разному: руководитель отдела продаж, head of sales, коммерческий директор. Ищите вакансии по задачам, а не только по старому названию.',
      ),
      go: { text: t('Узнать по своему резюме'), href: '/signup' },
    },
    {
      id: 'who-can-i-work-as',
      question: t('Кем можно работать без профильного образования?'),
      answer: t(
        'Работодатели смотрят на результаты и навыки, а не на диплом: задачи, которые вы уже решали, часто совпадают с требованиями смежных должностей. Начните со списка своих задач и найдите вакансии, где они названы по-другому.',
      ),
    },
  ];
}

function roleEntries2(): readonly FaqEntry[] {
  return [
    {
      id: 'where-to-work-next',
      question: t('Куда пойти работать, если надоела текущая работа?'),
      answer: t(
        'Начните со смежных должностей, где ваш опыт уже засчитывается: так переход не стоит потери в деньгах. Резкая смена отрасли почти всегда означает шаг вниз по уровню на 1–2 года.',
      ),
    },
    {
      id: 'how-to-change-career',
      question: t('Как сменить профессию?'),
      answer: t(
        'Найдите пересечение старых навыков с новой профессией, закройте недостающее коротким курсом или проектом и ищите позиции, где нужны обе части опыта. Например, бухгалтер уходит в финансовую аналитику, а не в дизайн.',
      ),
    },
    {
      id: 'which-level-to-apply',
      question: t('Как понять, на какой уровень должности я претендую?'),
      answer: t(
        'Сравните свои результаты с требованиями вакансий разных уровней. Если закрываете 70–80 % требований — это ваш уровень; если 100 % — вы, скорее всего, ищете ниже своего.',
      ),
    },
    {
      id: 'why-no-job-offers',
      question: t('Почему меня не берут на работу?'),
      answer: t(
        'Чаще всего причина в одном из трёх мест: резюме не проходит фильтр ATS по ключевым словам, вы откликаетесь на должности не своего уровня или ожидания по зарплате выше вилки. Проверьте их по порядку.',
      ),
    },
  ];
}

function roleEntries3(): readonly FaqEntry[] {
  return [
    {
      id: 'cant-find-a-job',
      question: t('Не могу найти работу. Что делать?'),
      answer: t(
        'Посчитайте воронку: сколько откликов, сколько ответов, сколько собеседований. Мало ответов — проблема в резюме и выборе вакансий, много собеседований без офферов — в подготовке к ним.',
      ),
    },
  ];
}

function roleTopic(): FaqTopic {
  return {
    id: 'role',
    title: t('Кем работать'),
    link: { text: t('Вакансии по профессиям'), href: '/vacancies' },
    items: [...roleEntries1(), ...roleEntries2(), ...roleEntries3()],
  };
}

function resumeEntries1(): readonly FaqEntry[] {
  return [
    {
      id: 'how-to-write-a-resume',
      question: t('Как составить резюме?'),
      answer: t(
        'Должность, которую ищете, 3–5 главных результатов с цифрами, опыт в обратном порядке и навыки словами из вакансий. Одна-две страницы, контакты и — если это принято в вашей стране — нейтральное фото.',
      ),
      go: { text: t('Собрать по шаблону'), href: '/tools/resume' },
    },
    {
      id: 'resume-sample',
      question: t('Как оформить резюме по образцу?'),
      answer: t(
        'Возьмите образец как порядок блоков, а не как готовый текст: должность, результаты с цифрами, опыт, навыки. Свои факты поставьте на место примеров, иначе резюме ничем не отличается от сотни таких же.',
      ),
      go: { text: t('Собрать резюме онлайн'), href: '/tools/resume' },
    },
    {
      id: 'resume-experience-section',
      question: t('Что писать в опыте работы?'),
      answer: t(
        'Не обязанности, а результаты: «сократил закрытие месяца с 10 до 6 дней», а не «вёл учёт». Глагол, что сделали, цифра.',
      ),
    },
    {
      id: 'resume-without-experience',
      question: t('Как написать резюме без опыта?'),
      answer: t(
        'Поставьте вперёд учёбу, практику, курсовые и личные проекты, описанные так же, как работа: задача, что сделали, результат.',
      ),
    },
  ];
}

function resumeEntries2(): readonly FaqEntry[] {
  return [
    {
      id: 'what-is-ats',
      question: t('Что такое ATS и как пройти её фильтр?'),
      answer: t(
        'ATS — система, через которую компании принимают отклики. Она разбирает резюме на поля и ищет ключевые слова из вакансии. Простая вёрстка в одну колонку и слова из требований — главное.',
      ),
    },
    resumePhoto(),
    {
      id: 'one-resume-for-all',
      question: t('Можно ли одно резюме на все вакансии?'),
      answer: t(
        'Можно, но отвечать будут реже. Под каждую вакансию стоит поднять наверх те результаты, которые закрывают её требования.',
      ),
    },
    {
      id: 'resume-length',
      question: t('Какой длины должно быть резюме?'),
      answer: t(
        'Одна страница до 5 лет опыта, две — для опытных специалистов и руководителей. Всё, что старше 10–15 лет, можно сократить до строки.',
      ),
    },
  ];
}

function resumeTopic(): FaqTopic {
  return {
    id: 'resume',
    title: t('Резюме'),
    link: { text: t('Конструктор резюме'), href: '/tools/resume' },
    items: [...resumeEntries1(), ...resumeEntries2()],
  };
}

function applyEntries1(): readonly FaqEntry[] {
  return [
    {
      id: 'how-to-apply',
      question: t('Как откликнуться на вакансию?'),
      answer: t(
        'Прочитайте требования, поднимите в резюме подходящие результаты, добавьте короткое письмо и отправьте в первые 1–2 дня после публикации — дальше вакансия тонет в откликах. В OpenQareer резюме и письмо готовит ИИ, а отклик уходит из приложения в одно нажатие.',
      ),
    },
    {
      id: 'cover-letter-sample',
      question: t('Как написать сопроводительное письмо по образцу?'),
      answer: t(
        'Образец даёт форму: обращение, почему эта вакансия, один-два результата под требования, готовность созвониться. Текст пишите под конкретную вакансию, письмо из образца без правок читается как рассылка.',
      ),
    },
    {
      id: 'what-to-write-when-applying',
      question: t('Что писать в отклике на вакансию?'),
      answer: t(
        'Три-пять предложений: почему именно эта вакансия, один-два результата с цифрами под главные требования и готовность созвониться. Не пересказывайте резюме.',
      ),
    },
    {
      id: 'cover-letter',
      question: t('Нужно ли сопроводительное письмо?'),
      answer: t(
        'Если его просят — обязательно. Если нет — короткое письмо всё равно выделяет отклик среди сотен пустых.',
      ),
    },
  ];
}

function applyEntries2(): readonly FaqEntry[] {
  return [
    {
      id: 'no-reply-to-applications',
      question: t('Почему нет ответа на отклики?'),
      answer: t(
        'Рекрутер тратит на резюме секунды. Если в первом экране нет слов из вакансии и цифр — ответа не будет. Ещё одна причина — вакансия уже закрыта, но висит.',
      ),
    },
    {
      id: 'how-many-applications',
      question: t('Сколько откликов нужно, чтобы найти работу?'),
      answer: t(
        'Зависит от рынка и уровня. Ориентир — не число откликов, а доля ответов: если отвечают реже чем на один из десяти, меняйте резюме или выбор вакансий, а не количество.',
      ),
    },
    {
      id: 'auto-apply',
      question: t('Работают ли автоотклики?'),
      answer: t(
        'Работает отклик в одно нажатие: ИИ готовит резюме, письмо и ответы на анкету, вы нажимаете, и приложение для Mac или Windows отправляет отклик. Одно резюме всем подряд мы не рассылаем: без вашего нажатия ничего не уходит.',
      ),
    },
    {
      id: 'follow-up-with-recruiter',
      question: t('Когда написать рекрутеру повторно?'),
      answer: t(
        'Через 5–7 рабочих дней после отклика, коротко и по делу. Ещё лучше — найти нанимающего руководителя и написать ему напрямую.',
      ),
    },
  ];
}

function applyTopic(): FaqTopic {
  return {
    id: 'apply',
    title: t({ id: 'site.faq.topic.apply', message: 'Отклик' }),
    link: { text: t('Свежие вакансии'), href: '/vacancies' },
    items: [...applyEntries1(), ...applyEntries2()],
  };
}

function interviewEntries1(): readonly FaqEntry[] {
  return [
    {
      id: 'interview-questions',
      question: t('Какие вопросы задают на собеседовании?'),
      answer: t(
        'Про опыт и результаты, про конкретные ситуации («расскажите, когда…»), профессиональные вопросы и вопросы о мотивации и деньгах. Набор зависит от профессии.',
      ),
      go: { text: t('Вопросы с разбором ответов'), href: '/tools/interview-questions' },
    },
    {
      id: 'how-to-pass-an-interview',
      question: t('Как пройти собеседование?'),
      answer: t(
        'Изучите вакансию и компанию, подготовьте 5–6 историй из опыта по схеме «ситуация — задача — действие — результат» и вопросы к работодателю.',
      ),
    },
    {
      id: 'star-method',
      question: t('Что такое метод STAR?'),
      answer: t(
        'Схема ответа на поведенческие вопросы: ситуация, задача, ваши действия, результат с цифрой. Помогает не уходить в общие слова.',
      ),
    },
    {
      id: 'tell-me-about-yourself',
      question: t('Что ответить на «расскажите о себе»?'),
      answer: t(
        'Минута-полторы: кто вы сейчас, 2–3 результата, которые важны для этой вакансии, и почему вы здесь. Биографию с детского сада не нужно.',
      ),
    },
  ];
}

function interviewEntries2(): readonly FaqEntry[] {
  return [
    {
      id: 'weaknesses',
      question: t('Как отвечать про слабые стороны?'),
      answer: t(
        'Назовите реальную, но не критичную для должности слабость и что вы с ней делаете. «Перфекционизм» вызывает только улыбку.',
      ),
    },
    {
      id: 'after-the-interview',
      question: t('Что делать после собеседования?'),
      answer: t(
        'В тот же день — короткое письмо с благодарностью и одной мыслью из разговора. Запишите, какие вопросы застали врасплох: они повторятся.',
      ),
    },
  ];
}

function interviewTopic(): FaqTopic {
  return {
    id: 'interview',
    title: t('Собеседование'),
    link: { text: t('Вопросы по профессиям'), href: '/tools/interview-questions' },
    items: [...interviewEntries1(), ...interviewEntries2()],
  };
}

function offerEntries1(): readonly FaqEntry[] {
  return [
    {
      id: 'what-is-a-job-offer',
      question: t('Что такое оффер?'),
      answer: t(
        'Письменное предложение о работе: должность, зарплата, премии, дата выхода и условия. Это ещё не трудовой договор — его можно обсуждать до подписания.',
      ),
    },
    {
      id: 'salary-expectations',
      question: t('Какую зарплату просить?'),
      answer: t(
        'Посмотрите вилки по вашей должности и городу и назовите число у верхней границы своего уровня. Называйте одно число, а не диапазон: нижнюю границу диапазона и предложат.',
      ),
      go: { text: t('Вилки по профессиям'), href: '/salaries' },
    },
    takeHomePay(),
    {
      id: 'negotiate-an-offer',
      question: t('Можно ли торговаться по офферу?'),
      answer: t(
        'Да, и это ожидаемо. Опирайтесь на рынок и на второй оффер, если он есть. Обсуждать можно не только деньги: премию, дату выхода, удалённые дни.',
      ),
    },
  ];
}

function offerEntries2(): readonly FaqEntry[] {
  return [
    {
      id: 'two-offers',
      question: t('Как выбрать из двух офферов?'),
      answer: t(
        'Сравните полную сумму за год на руки, а не оклад: премии, бонусы, ДМС, дорога. Потом — что эта работа даст через два года.',
      ),
    },
    {
      id: 'ask-for-a-raise',
      question: t('Как попросить повышение зарплаты?'),
      answer: t(
        'Принесите результаты за период и рыночную вилку по вашей должности. Лучшее время — после крупного успеха или перед пересмотром бюджета.',
      ),
    },
  ];
}

function offerTopic(): FaqTopic {
  return {
    id: 'offer',
    title: t('Оффер и зарплата'),
    link: { text: t('Зарплаты по профессиям'), href: '/salaries' },
    items: [...offerEntries1(), ...offerEntries2()],
  };
}

function abroadEntries1(): readonly FaqEntry[] {
  return [
    countryToMoveTo(),
    {
      id: 'work-abroad',
      question: t('Как найти работу за границей?'),
      answer: t(
        'Ищите вакансии с релокацией и спонсорством визы, переводите резюме под формат страны и откликайтесь на английском. Шансы выше в профессиях, где не хватает людей.',
      ),
      go: { text: t('В какую страну переехать'), href: '/tools/relocation' },
    },
    {
      id: 'remote-work',
      question: t('Как найти удалённую работу?'),
      answer: t(
        'Фильтруйте по удалённому формату и смотрите, из каких стран разрешено работать: многие «удалённые» вакансии на деле только для резидентов одной страны.',
      ),
      go: { text: t('Удалённые вакансии'), href: '/vacancies/remote' },
    },
    {
      id: 'blue-card',
      question: t('Что такое Blue Card?'),
      answer: t(
        'Разрешение на работу в ЕС для специалистов с дипломом и оффером от порога зарплаты. В Германии в {year} году общий порог — {general} в год, для дефицитных профессий — {reduced}.',
        {
          year: String(BLUE_CARD_GENERAL.year),
          general: formatMoney(BLUE_CARD_GENERAL.amount, 'EUR'),
          reduced: formatMoney(BLUE_CARD_REDUCED.amount, 'EUR'),
        },
      ),
    },
  ];
}

function abroadEntries2(): readonly FaqEntry[] {
  return [
    netPayGermany(),
    {
      id: 'digital-nomad',
      question: t('Можно ли работать удалённо из другой страны?'),
      answer: t(
        'Часть стран выдаёт визы для удалённых работников при подтверждённом доходе. Например, ОАЭ — от 3 500 $ в месяц.',
      ),
    },
  ];
}

function abroadTopic(): FaqTopic {
  return {
    id: 'abroad',
    title: t('Переезд и удалёнка'),
    link: { text: t('Оценка переезда'), href: '/tools/relocation' },
    items: [...abroadEntries1(), ...abroadEntries2()],
  };
}

function firstEntries1(): readonly FaqEntry[] {
  return [
    {
      id: 'job-without-experience',
      question: t('Как найти работу без опыта?'),
      answer: t(
        'Соберите опыт из учёбы, практики, проектов и подработок, ищите стажировки и позиции уровня junior и откликайтесь первыми на свежие вакансии: на них меньше конкуренция.',
      ),
    },
    {
      id: 'internship',
      question: t('Где найти стажировку?'),
      answer: t(
        'На карьерных сайтах крупных компаний — у многих есть набор раз в год, — в вузе и в общих каталогах вакансий с фильтром «без опыта».',
      ),
    },
    {
      id: 'work-while-studying',
      question: t('Можно ли работать во время учёбы?'),
      answer: t(
        'Да: частичная занятость, проектная работа и стажировки на 20 часов в неделю. Выбирайте работу, которая потом попадёт в резюме.',
      ),
    },
    {
      id: 'first-interview',
      question: t('Как подготовиться к первому собеседованию?'),
      answer: t(
        'Расскажите о проектах так же, как опытные рассказывают о работе: задача, что сделали, результат. Подготовьте вопросы о том, чему вы научитесь.',
      ),
    },
  ];
}

function firstEntries2(): readonly FaqEntry[] {
  return [
    {
      id: 'junior-salary',
      question: t('Какую зарплату просить без опыта?'),
      answer: t(
        'Посмотрите вилки для junior в вашем городе и называйте середину. Первая работа — про опыт, а торговаться проще через год.',
      ),
    },
  ];
}

function firstTopic(): FaqTopic {
  return {
    id: 'first',
    title: t('Первая работа'),
    items: [...firstEntries1(), ...firstEntries2()],
  };
}

/** Сборка для Mac не нотаризована: первый запуск macOS разрешают в настройках. */
function macInstall(): FaqEntry {
  return {
    id: 'mac-install',
    question: t('Как установить приложение на Mac?'),
    answer: t(
      'Скачайте файл для Mac, откройте его и перетащите OpenQareer в «Программы». Если macOS остановит первый запуск, откройте «Системные настройки» → «Конфиденциальность и безопасность» и нажмите «Всё равно открыть».',
    ),
    go: { text: t('Приложение для Mac'), href: '/downloads/openqareer-macos.dmg' },
  };
}

/** Якоря, на которые ведут быстрые ссылки поддержки. */
function accountEntries(): readonly FaqEntry[] {
  return [
    {
      id: 'cancel',
      question: t('Как отменить подписку?'),
      answer: t(
        'Отключите автопродление в кабинете, в разделе «Подписка и оплата». Тариф работает до конца оплаченного месяца. Без автопродления следующий месяц не спишется.',
      ),
    },
    {
      id: 'delete-data',
      question: t('Как выгрузить или удалить данные?'),
      answer: t(
        'В кабинете, в разделе «Согласия и данные»: там можно скачать свои данные файлом и удалить аккаунт.',
      ),
    },
  ];
}

function serviceEntries1(): readonly FaqEntry[] {
  return [
    {
      id: 'what-is-free',
      question: t('Что я получу бесплатно?'),
      answer: t(
        'Free остаётся с вами навсегда, карта не нужна. В нём оценка профиля, должности, на которые вы проходите, подбор вакансий по одной роли с процентом совпадения и 2 отклика в месяц с резюме и письмом под вакансию.',
      ),
      go: { text: t('Загрузить резюме'), href: '/signup?from=faq' },
    },
    jobSites(),
    macInstall(),
    {
      id: 'does-it-apply-for-me',
      question: t('Кто отправляет отклики?'),
      answer: t(
        'Приложение для Mac или Windows, по вашему нажатию. Резюме, письмо и ответы на анкету готовит ИИ из ваших фактов, вы их видите и можете поправить. Все отклики собраны одним списком, их число в месяц зависит от тарифа.',
      ),
    },
    employerPrivacy(),
  ];
}

function serviceEntries2(): readonly FaqEntry[] {
  return [
    {
      id: 'pricing',
      question: t('Сколько стоит?'),
      answer: t('Free — бесплатно, без срока и без карты. Платные тарифы — от {price} в месяц.', {
        price: fromPrice(),
      }),
      go: { text: t('Сравнить тарифы'), href: '/tariffs?from=faq' },
    },
    ...accountEntries(),
    {
      id: 'refund',
      question: t('Можно ли вернуть деньги?'),
      answer: t(
        'Да, напишите на support@openqareer.com. Если отмените платный тариф, профиль и история останутся на Free.',
      ),
    },
    {
      id: 'no-invented-experience',
      question: t('Не выдумает ли ИИ мне опыт?'),
      answer: t(
        'Резюме и письма собираются только из фактов вашего профиля, и вы правите текст до отправки.',
      ),
    },
  ];
}

function serviceTopic(): FaqTopic {
  return {
    id: 'service',
    title: t('Об OpenQareer'),
    link: { text: t('Тарифы'), href: '/tariffs' },
    items: [...serviceEntries1(), ...serviceEntries2()],
  };
}

export function faqTopics(): readonly FaqTopic[] {
  return [
    roleTopic(),
    resumeTopic(),
    applyTopic(),
    interviewTopic(),
    offerTopic(),
    abroadTopic(),
    firstTopic(),
    serviceTopic(),
  ];
}

/** Number of questions on /faq; the page text and the description count from it. */
export function faqCount(): number {
  return faqTopics().reduce((sum, topic) => sum + topic.items.length, 0);
}
