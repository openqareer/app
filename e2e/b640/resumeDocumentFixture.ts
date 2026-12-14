/** Полное резюме из профиля для снимков и тестов отклика (макет o03). */

const claim = (value: string | boolean) => ({
  value,
  memoryId: 'm',
  sourceMessageIds: [],
  reviewFlags: [],
});

function place(
  id: string,
  employer: string,
  title: string,
  start: string,
  end: string | null,
  bullets: string[],
) {
  return {
    id,
    title: claim(title),
    employer: claim(employer),
    location: claim('Москва'),
    startDate: claim(start),
    endDate: end ? claim(end) : null,
    current: claim(!end),
    description: null,
    bullets: bullets.map(claim),
  };
}

/** Те же данные, что в макете o03. */
const DOCUMENT = {
  kind: 'master',
  targetRole: 'Head of Engineering',
  contact: {
    fullName: 'Марина Соколова',
    email: 'm.sokolova@mail.ru',
    phone: '+7 916 245-18-07',
    location: 'Москва',
    links: ['https://linkedin.com/in/msokolova'],
  },
  about: null as string | null,
  experience: [
    place('1', 'Финтех Лаб', 'Руководитель группы разработки', '2021', null, [
      'Команда из 9 человек, 6 из них наняла сама',
      'Релиз раз в 3 дня вместо 2 недель',
      'Перевела платформу на Kubernetes без остановки сервиса, 2024',
      'Вела бэкенд и релизный процесс платформы',
      'Стек команды: Go, Kotlin, PostgreSQL',
    ]),
    place('2', 'Сфера Платежи', 'Руководитель группы бэкенда', '2018', '2021', [
      'Вела бэкенд платёжного шлюза для интернет-магазинов',
      'Отвечала за надёжность шлюза и дежурства группы',
      'Подключала новые способы оплаты по запросам магазинов',
    ]),
    place('3', 'Городские сервисы', 'Ведущий разработчик', '2016', '2018', [
      'Сервис оплаты парковок: от прототипа до 40 тыс. платежей в день',
      'Команда из 4 разработчиков',
    ]),
    place('4', 'Ритейл Тех', 'Разработчик', '2015', '2016', [
      'Мобильный бэкенд программы лояльности',
      'Интеграция с кассами магазинов сети',
    ]),
    place('5', 'Студия Код', 'Младший разработчик', '2014', '2015', [
      'Сайты и интеграции для клиентов студии',
    ]),
  ],
  education: [
    {
      id: 'd',
      institution: claim('МГТУ им. Баумана'),
      qualification: claim('Информатика и системы управления'),
      startDate: null,
      endDate: claim('2014'),
    },
  ],
  skills: ['Kubernetes', 'Go', 'PostgreSQL', 'Kotlin', 'найм и развитие команды'].map((name) => ({
    id: name,
    name,
  })),
  languages: [] as object[],
  unknowns: [],
};

export const FULL = {
  ...DOCUMENT,
  about: 'Руковожу платформой 8 лет',
  languages: [{ id: 'l', name: claim('Английский'), cefr: claim('C1') }],
};
