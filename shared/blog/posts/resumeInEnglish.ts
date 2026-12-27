import type { Guide } from '../../guides/types';

/** Блог: «Резюме на английском». Правила оформления — из карьерных служб, см. `sources`. */
export const RESUME_IN_ENGLISH: Guide = {
  slug: 'resume-in-english',
  title: 'Резюме на английском: что менять вместо дословного перевода',
  description:
    'Резюме на английском для зарубежной вакансии: что убрать из русской версии, как назвать должность, готовые строки опыта и отличия CV от resume.',
  h1: 'Резюме на английском: что менять вместо дословного перевода',
  crumb: 'Резюме на английском',
  eyebrow: 'Работа за рубежом',
  lead: 'Дословный перевод сохраняет всё, что в русском резюме лишнее: дату рождения, «ответственность», должность, которой за границей не существует. Проще собрать резюме на английском заново, взяв из русского только факты.',
  short: {
    text: 'Уберите из резюме фото, возраст, семейное положение и гражданство, назовите должность так, как она звучит в зарубежных вакансиях, и опишите опыт строками «глагол + что сделали + что изменилось». Работодателей, которых за границей не знают, поясните одной фразой, а право на работу и готовность к переезду укажите рядом с контактами.',
    table: {
      caption: 'Что меняется при переходе на английский',
      head: ['В русском резюме', 'В английском'],
      rows: [
        ['Фото, дата рождения, семья', 'Не указывать для США и Великобритании'],
        ['«Ведущий специалист»', 'Роль по сути: Senior Procurement Specialist'],
        ['«Отвечал за закупки»', 'Negotiated…, Reduced…, Launched…'],
        ['ООО «Вектор»', 'Vector, auto parts distributor, 300 employees'],
        ['Раздел «О себе» в конце', 'Summary из 2–3 строк в начале'],
      ],
    },
  },
  publishedAt: '2026-12-21',
  updatedAt: '2026-12-24',
  primaryAction: {
    label: 'Собрать резюме в конструкторе',
    href: '/tools/resume',
    note: 'Строгий шаблон в одну колонку без фото, проверка дат и структуры. PDF и DOCX скачиваются после бесплатной регистрации.',
    signedIn: false,
  },
  sections: [
    {
      id: 'remove',
      title: 'Что убрать до перевода',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Государственная служба карьеры Великобритании прямо просит не указывать в CV возраст, дату рождения, семейное положение и гражданство. Карьерный центр Гарварда ставит в список «не делайте» фотографию, возраст и пол, а ещё местоимение «я» и перечень рекомендателей.',
          sourceIds: ['ncs', 'harvard'],
        },
        {
          kind: 'paragraph',
          text: 'Причина в законах о дискриминации. Американская комиссия по равным возможностям при найме (EEOC) советует работодателям не просить у кандидата фото до предложения о работе. Прислав его сами, вы ставите рекрутёра в неловкое положение.',
          sourceIds: ['eeoc'],
        },
        {
          kind: 'paragraph',
          text: 'В других странах обычаи отличаются, где-то фото до сих пор в ходу. Посмотрите примеры на сайте местной службы занятости, прежде чем вставлять или убирать его.',
        },
      ],
    },
    {
      id: 'title-and-company',
      title: 'Должность и компания: объясните то, что в России понятно без слов',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Откройте десять вакансий в нужной стране и найдите свою работу по обязанностям, а не по словарю. «Менеджер по продажам», который сам ищет клиентов и закрывает сделки, — Account Executive или Sales Representative. Sales Manager руководит командой. «Главный инженер проекта» ближе к Lead Design Engineer или Engineering Project Manager, смотря чем вы занимались.',
        },
        {
          kind: 'list',
          ordered: false,
          items: [
            'Официальную должность из трудовой можно оставить в скобках, если название сильно отличается.',
            'Не повышайте себя переводом: Head of предполагает подчинённых и бюджет.',
            'К компании добавьте отрасль и размер: «regional grocery chain, 40 stores».',
            'Вуз называйте так, как он сам пишет себя по-английски. Специалитет поясните: Specialist degree, 5 years.',
            'РСБУ, ФСТЭК и ГОСТ расшифруйте в двух словах: Russian accounting standards (RAS).',
          ],
        },
      ],
    },
    {
      id: 'experience',
      title: 'Опыт: как переписать строку',
      blocks: [
        {
          kind: 'compare',
          weak: 'Was responsible for the work with suppliers and carried out control of deliveries.',
          strong:
            'Renegotiated contracts with 14 packaging suppliers and cut average delivery time from 21 to 15 days.',
        },
        {
          kind: 'paragraph',
          text: 'Строка начинается с глагола в прошедшем времени, без I. Для текущей работы — в настоящем: Manage, Lead. Потом идёт предмет, потом то, что изменилось. Если измерить нечем, назовите масштаб: на сколько филиалов, для какой команды, с каким бюджетом.',
        },
        {
          kind: 'example',
          title: 'Пример: блок опыта инженера',
          text: 'Process Engineer, Volga Polymers (plastic packaging manufacturer, 450 employees), Samara, Russia\nMar 2022 – Present\n\n• Redesigned changeover on two extrusion lines, reducing downtime from 90 to 55 minutes\n• Trained 11 operators on new quality checks across three shifts\n• Prepared documentation for ISO 9001 recertification, passed with no major findings',
          why: 'Каждая строка отвечает на вопрос «и что?». Компания объяснена в скобках, и число сотрудников помогает понять, большой завод или мастерская. Подставьте свои факты: выдуманную цифру раскроет первый же вопрос на интервью.',
        },
        {
          kind: 'paragraph',
          text: 'Рабочие глаголы вместо was responsible for: built, launched, negotiated, reduced, trained, automated, resolved, scheduled. Длинный список по группам есть в руководстве Гарварда.',
          sourceIds: ['harvard'],
        },
      ],
      action: {
        label: 'Сравнить резюме с вакансией',
        href: '/tools/resume',
        note: 'Вставьте текст зарубежной вакансии: конструктор покажет, каких слов из требований нет в резюме.',
        signedIn: false,
      },
    },
    {
      id: 'summary-contacts',
      title: 'Summary, контакты и право на работу',
      blocks: [
        {
          kind: 'example',
          title: 'Пример: шапка и summary',
          text: 'Ilya Morozov\nBelgrade, Serbia (CET) · ilya.morozov@example.com · +381 … · linkedin.com/in/…\nVisa sponsorship required · Open to relocation\n\nBackend developer with 6 years in payment systems (Java, PostgreSQL). Moved a monolith billing service to three independent services without downtime. Looking for a product team in fintech.',
          why: 'Город и часовой пояс сразу снимают вопрос про созвоны. Нужна ли виза, сказано честно: это сэкономит неделю обеим сторонам.',
        },
        {
          kind: 'paragraph',
          text: 'Если право на работу в стране уже есть, напишите это: authorized to work in Germany. Если нет, фразы visa sponsorship required достаточно. Российский номер телефона оставьте, но добавьте почту и LinkedIn: по ним ответят быстрее. Имя пишите как в загранпаспорте.',
        },
      ],
    },
    {
      id: 'cv-or-resume',
      title: 'CV или resume, одна страница или две',
      blocks: [
        {
          kind: 'paragraph',
          text: 'В США resume — короткий документ под конкретную вакансию, а CV — полный список публикаций и проектов для науки. В Великобритании CV называют обычное резюме для работы. Если в вакансии стоит одно из слов, повторите его в имени файла.',
        },
        {
          kind: 'paragraph',
          text: 'До десяти лет опыта обычно хватает страницы, дальше нормальны две. Роли пятнадцатилетней давности сократите до названия и дат. Язык проверяйте чтением вслух: если фразу трудно произнести, её трудно и прочитать. Нейросеть исправит артикли, но должность и факты сверяйте сами: переводчик охотно превращает «участвовал» в led.',
        },
      ],
    },
    {
      id: 'final-check',
      title: 'Проверка перед отправкой',
      blocks: [
        {
          kind: 'checklist',
          title: 'Английская версия готова, если',
          items: [
            'Даты записаны месяцем словом: 03/04/2024 в США и Европе читают по-разному.',
            'Везде один вариант языка, американский или британский.',
            'Нет таблиц, иконок и текста внутри картинок.',
            'Ссылки открываются без входа в аккаунт.',
            'Каждую строку вы можете рассказать по-английски.',
          ],
        },
        {
          kind: 'links',
          items: [
            { label: 'Поиск работы в LinkedIn', href: '/blog/linkedin-job-search' },
            { label: 'Работа за границей: с чего начать', href: '/blog/working-abroad' },
          ],
        },
      ],
    },
  ],
  faq: [
    {
      question: 'Можно ли перевести резюме переводчиком?',
      answer:
        'Как черновик да. Потом замените названия должностей на те, что встречаются в вакансиях, уберите личные данные и проверьте, не усилил ли переводчик вашу роль.',
    },
    {
      question: 'Нужно ли указывать уровень английского?',
      answer:
        'Да, строкой Languages: English B2, Russian native. Для англоязычной вакансии само резюме уже показывает уровень, поэтому завышать его бессмысленно.',
    },
    {
      question: 'Писать ли в резюме, что я из России?',
      answer:
        'Гражданство указывать не нужно, а страну проживания и потребность в визе лучше назвать: от них зависит, может ли компания вас нанять.',
    },
    {
      question: 'Нужна ли английская версия для российской компании?',
      answer:
        'Только если её просят в вакансии или команда международная. В этом случае отправьте обе в одном письме.',
    },
  ],
  sources: [
    {
      id: 'ncs',
      title: 'How to write a CV (дата — проверка)',
      publisher: 'National Careers Service, Великобритания',
      url: 'https://nationalcareers.service.gov.uk/careers-advice/cv-sections',
      date: '2026-12-21',
    },
    {
      id: 'harvard',
      title: 'Harvard College Guide to Creating a Strong Resume (дата — проверка)',
      publisher: 'Harvard FAS, Mignone Center for Career Success',
      url: 'https://careerservices.fas.harvard.edu/resources/create-a-strong-resume/',
      date: '2026-12-21',
    },
    {
      id: 'eeoc',
      title: 'Prohibited Employment Policies/Practices (дата — проверка)',
      publisher: 'U.S. Equal Employment Opportunity Commission',
      url: 'https://www.eeoc.gov/prohibited-employment-policiespractices',
      date: '2026-12-21',
    },
  ],
  related: [
    '/blog/working-abroad',
    '/blog/linkedin-job-search',
    '/blog/achievements-in-a-resume',
    '/tools/relocation',
  ],
  queries: ['резюме на английском', 'cv на английском', 'резюме на английском языке'],
};
