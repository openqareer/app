/**
 * B914: what each share picture says. Headings repeat the page's own h1; the names
 * and figures on the cards are examples, plan limits and the salary sum are the
 * ones the page itself shows.
 */

/** Raise it with every redraw: messengers cache a picture by its address. */
export const OG_VERSION = 'v3';

/** B874: the home pictures of the other languages were redrawn alone, so only they moved on. */
export const TRANSLATED_HOME_VERSION = 'v4';

const home = (heading, caption, title, meta, figure, facts) => ({
  heading,
  caption,
  size: 54,
  version: TRANSLATED_HOME_VERSION,
  card: {
    kind: 'fit',
    title,
    meta,
    figure,
    size: 72,
    summary: '',
    facts: facts.map((text) => [text, true]),
  },
});
const questions = (...rows) => ({ kind: 'list', narrow: true, rows: rows.map((row) => [row]) });
const plans = (title, meta, unlimited) => ({
  kind: 'list',
  narrow: true,
  head: [title, meta],
  rows: [
    ['Free', '', '2'],
    ['Standard', '', '30'],
    ['Pro', '', '150'],
    ['Max', '', unlimited],
  ],
});

const RUSSIAN = {
  home: {
    heading: ['Отклик на вакансию', 'в одно нажатие'],
    caption: 'ИИ собрал резюме, письмо и ответы на анкету. Вы нажали, отклик ушёл',
    size: 54,
    card: {
      kind: 'fit',
      title: 'Руководитель проектов',
      meta: 'Москва · Гибрид',
      figure: 'Отклик<br>готов',
      size: 96,
      summary: '',
      facts: [
        ['Резюме под вакансию', true],
        ['Письмо', true],
        ['Ответы на анкету', true],
      ],
    },
  },
  faq: {
    heading: ['Какую работу выбрать', 'и как её найти'],
    size: 74,
    card: questions(
      'Кем я могу работать с моим опытом?',
      'Почему нет ответа на отклики?',
      'Как найти работу без опыта?',
      'Можно ли торговаться по офферу?',
    ),
  },
  tariffs: {
    heading: ['Начните бесплатно:', '2 отклика в месяц'],
    caption: 'Резюме, письмо и отклик в одно нажатие. Карта не нужна',
    size: 54,
    card: plans('Резюме и письмо под вакансию', 'в месяц', 'без лимита'),
  },
  'salary-calculator': {
    heading: ['Калькулятор зарплаты на руки', 'после вычета налогов'],
    size: 72,
    card: {
      kind: 'fit',
      title: 'Россия',
      meta: '300 000 ₽ в месяц до налогов',
      figure: '259 000',
      unit: '₽',
      size: 92,
      summary: 'на руки в месяц, в среднем за год',
      facts: [
        ['Январь – август: 261 000 ₽', true],
        ['Сентябрь – декабрь: 255 000 ₽', true],
        ['С сентября ставка 15 %', false],
      ],
    },
  },
  resume: {
    heading: ['Конструктор резюме онлайн', 'с образцом и проверкой на ATS'],
    size: 68,
    card: {
      kind: 'fit',
      title: 'Главный бухгалтер',
      meta: 'Проверка резюме на ATS',
      figure: '3/4',
      summary: 'Структура, даты и формат в порядке',
      facts: [
        ['Разделы читаются системой', true],
        ['Одна колонка, без таблиц', true],
        ['Нет слов из вакансии', false],
      ],
    },
  },
  'interview-questions': {
    heading: ['Вопросы на собеседовании', 'и ответы по профессиям'],
    size: 62,
    card: {
      kind: 'fit',
      title: 'Менеджер по работе с клиентами',
      meta: 'Тест перед собеседованием',
      figure: '4/5',
      summary: '4 верных ответа из 5',
      facts: [
        ['Клиентский портфель', true],
        ['Допродажи', true],
        ['Удержание клиентов', false],
      ],
    },
  },
  relocation: {
    heading: ['Работа за границей:', 'в какую страну вы можете переехать'],
    size: 70,
    card: {
      kind: 'list',
      narrow: true,
      head: ['Пути, которые вам открыты', 'По шести ответам'],
      rows: [
        ['Германия', 'Blue Card под оффер компании'],
        ['ОАЭ', 'Рабочее разрешение под оффер'],
        ['Грузия', 'Удалёнка на зарубежную компанию'],
      ],
    },
  },
  salaries: {
    heading: ['Сколько зарабатывают', 'по профессиям'],
    size: 74,
    card: {
      kind: 'fit',
      title: 'Аналитик данных',
      meta: 'Пример · Москва · Гибрид',
      figure: '200 000',
      unit: '₽',
      size: 92,
      summary: '174 000 ₽ на руки в месяц',
      facts: [
        ['SQL', true],
        ['Python', true],
        ['A/B-тесты', false],
      ],
    },
  },
  vacancies: {
    heading: ['Больше 2\u00a0млн<br>вакансий', 'в одном списке'],
    caption: 'Загрузите резюме и увидите процент совпадения с вашим опытом',
    size: 58,
    card: {
      kind: 'list',
      rows: [
        ['Руководитель проектов', 'Москва · Гибрид', '86 %'],
        ['Бизнес-аналитик', 'Удалённо', '80 %'],
        ['Операционный менеджер', 'Казань · Офис', '75 %'],
        ['Менеджер продукта', 'Санкт-Петербург · Гибрид', '67 %'],
      ],
    },
  },
};

const TRANSLATED = {
  en: {
    home: home(
      ['Apply to a job', 'in one click'],
      'AI prepared the resume, the letter and the form answers. One click, and the application is sent',
      'Project Manager',
      'London · Hybrid',
      'Application<br>ready',
      ['Resume tailored to the job', 'Cover letter', 'Form answers'],
    ),
    'interview-questions': {
      heading: ['Interview questions', 'and answers by profession'],
      size: 62,
      card: {
        kind: 'fit',
        title: 'Account Manager',
        meta: 'Self-check before the interview',
        figure: '4/5',
        summary: '4 correct answers out of 5',
        facts: [
          ['Client portfolio', true],
          ['Upselling', true],
          ['Customer retention', false],
        ],
      },
    },
    tariffs: {
      heading: ['From choosing<br>a role', 'to an offer'],
      size: 78,
      card: plans('Tailored resume and cover letter', 'a month', 'unlimited'),
    },
    faq: {
      heading: ['Questions', 'and answers'],
      size: 92,
      card: questions(
        'What jobs fit my experience?',
        'Why is there no reply to my applications?',
        'Do I need a cover letter?',
        'Can I negotiate an offer?',
      ),
    },
  },
  de: {
    home: home(
      ['Bewerben Sie sich', 'mit einem Klick'],
      'Die KI hat Lebenslauf, Anschreiben und Formularantworten erstellt. Ein Klick, und die Bewerbung ist raus',
      'Projektleitung',
      'Berlin · Hybrid',
      'Bewerbung<br>fertig',
      ['Passender Lebenslauf', 'Anschreiben', 'Antworten im Formular'],
    ),
    'interview-questions': {
      heading: ['Fragen im<br>Vorstellungsgespräch', 'und Antworten nach Beruf'],
      size: 54,
      card: {
        kind: 'fit',
        title: 'Kundenbetreuung',
        meta: 'Selbsttest vor dem Gespräch',
        figure: '4/5',
        summary: '4 von 5 Antworten richtig',
        facts: [
          ['Kundenportfolio', true],
          ['Zusatzverkäufe', true],
          ['Kundenbindung', false],
        ],
      },
    },
    tariffs: {
      heading: ['Von der<br>Rollenwahl', 'bis zum<br>Jobangebot'],
      size: 78,
      card: plans('Angepasster Lebenslauf und Anschreiben', 'im Monat', 'unbegrenzt'),
    },
    faq: {
      heading: ['Fragen', 'und Antworten'],
      size: 76,
      card: questions(
        'Welche Stellen passen zu meiner Erfahrung?',
        'Warum antwortet niemand auf meine Bewerbungen?',
        'Brauche ich ein Anschreiben?',
        'Kann ich über ein Jobangebot verhandeln?',
      ),
    },
  },
  es: {
    home: home(
      ['Postúlate a un empleo', 'con un clic'],
      'La IA preparó el currículum, la carta y las respuestas del formulario. Un clic y la candidatura se envía',
      'Jefe de proyectos',
      'Madrid · Híbrido',
      'Candidatura<br>lista',
      ['Currículum para la oferta', 'Carta de presentación', 'Respuestas del formulario'],
    ),
    'interview-questions': {
      heading: ['Preguntas de entrevista', 'y respuestas por profesión'],
      size: 62,
      card: {
        kind: 'fit',
        title: 'Gestor de cuentas',
        meta: 'Autoevaluación antes de la entrevista',
        figure: '4/5',
        summary: '4 respuestas correctas de 5',
        facts: [
          ['Cartera de clientes', true],
          ['Venta adicional', true],
          ['Retención de clientes', false],
        ],
      },
    },
    tariffs: {
      heading: ['De elegir un puesto', 'a recibir una oferta'],
      size: 78,
      card: plans('Currículum y carta adaptados', 'al mes', 'sin límite'),
    },
    faq: {
      heading: ['Preguntas', 'y respuestas'],
      size: 84,
      card: questions(
        '¿Qué empleos encajan con mi experiencia?',
        '¿Por qué nadie contesta mis candidaturas?',
        '¿Necesito carta de presentación?',
        '¿Se puede negociar una oferta?',
      ),
    },
  },
  'pt-br': {
    home: home(
      ['Candidate-se à vaga', 'com um clique'],
      'A IA preparou o currículo, a carta e as respostas do formulário. Um clique e a candidatura foi enviada',
      'Gerente de projetos',
      'São Paulo · Híbrido',
      'Candidatura<br>pronta',
      ['Currículo para a vaga', 'Carta de apresentação', 'Respostas do formulário'],
    ),
    'interview-questions': {
      heading: ['Perguntas de entrevista', 'e respostas por profissão'],
      size: 62,
      card: {
        kind: 'fit',
        title: 'Gerente de contas',
        meta: 'Autoteste antes da entrevista',
        figure: '4/5',
        summary: '4 respostas certas de 5',
        facts: [
          ['Carteira de clientes', true],
          ['Upsell', true],
          ['Retenção de clientes', false],
        ],
      },
    },
    tariffs: {
      heading: ['Da escolha do cargo', 'à proposta'],
      size: 78,
      card: plans('Currículo e carta adaptados', 'por mês', 'ilimitado'),
    },
    faq: {
      heading: ['Perguntas', 'e respostas'],
      size: 84,
      card: questions(
        'Que vagas combinam com a minha experiência?',
        'Por que ninguém responde às minhas candidaturas?',
        'Preciso de carta de apresentação?',
        'Dá para negociar uma proposta?',
      ),
    },
  },
  fr: {
    home: home(
      ['Postulez à une offre', 'en un clic'],
      'L’IA a préparé le CV, la lettre et les réponses au questionnaire. Un clic, et la candidature part',
      'Chef de projet',
      'Paris · Hybride',
      'Candidature<br>prête',
      ['CV adapté à l’offre', 'Lettre de motivation', 'Réponses au questionnaire'],
    ),
    'interview-questions': {
      heading: ['Questions d’entretien', 'et réponses par métier'],
      size: 62,
      card: {
        kind: 'fit',
        title: 'Chargé de clientèle',
        meta: 'Test avant l’entretien',
        figure: '4/5',
        summary: '4 bonnes réponses sur 5',
        facts: [
          ['Portefeuille clients', true],
          ['Ventes additionnelles', true],
          ['Fidélisation', false],
        ],
      },
    },
    tariffs: {
      heading: ['Du choix du poste', 'à la proposition d’embauche'],
      size: 78,
      card: plans('CV et lettre adaptés', 'par mois', 'illimité'),
    },
    faq: {
      heading: ['Questions', 'et réponses'],
      size: 92,
      card: questions(
        'Quelles offres correspondent à mon expérience ?',
        'Pourquoi personne ne répond à mes candidatures ?',
        'Comment rédiger un CV ?',
        'Peut-on négocier une proposition ?',
      ),
    },
  },
};

const pictures = (lang, pages, prefix) =>
  Object.entries(pages).map(([name, page]) => ({ lang, name: `${prefix}${name}`, ...page }));

export const OG_PICTURES = [
  ...pictures('ru', RUSSIAN, ''),
  ...Object.entries(TRANSLATED).flatMap(([lang, pages]) => pictures(lang, pages, `${lang}-`)),
];
