/** B1012: вымышленные кандидаты, верные письма и четыре вида ошибок для сверки письма с профилем. */
export type ErrorKind = 'position' | 'company' | 'term' | 'number';
type Language = 'ru' | 'en';

export interface Letter {
  readonly id: string;
  readonly language: Language;
  readonly profile: string;
  readonly text: string;
}
export interface BrokenLetter extends Letter {
  readonly kind: ErrorKind;
  readonly wrong: string;
}

const ANNA = `Руководитель ИТ-проектов
О СЕБЕ
Веду ИТ-проекты в розничной торговле и логистике.
ОПЫТ РАБОТЫ
## Руководитель проектов | Северный Склад | Казань | 2021-03 — 2025-08
- Запустила систему управления складом на 6 складах за 14 месяцев
- Сократила время сборки заказа с 42 до 27 минут
- Команда 12 человек: аналитики, разработчики, тестировщики
- Бюджет проекта 85 млн рублей
## Бизнес-аналитик | Ромашка Ритейл | Казань | 2017-06 — 2021-02
- Описала процессы закупок для 140 магазинов
- Участвовала во внедрении 1С:ERP, отвечала за блок закупок
- Снизила долю ошибок в заявках поставщикам с 9% до 3%
## Специалист техподдержки | Телеком-Волга | Самара | 2015-07 — 2017-05
- Обрабатывала до 40 обращений в день
ОБРАЗОВАНИЕ
Казанский федеральный университет | Прикладная информатика | 2015
СЕРТИФИКАТЫ
PRINCE2 Foundation, 2022
ЯЗЫКИ
Английский B2
НАВЫКИ
SQL, Jira, Confluence, BPMN, 1С:ERP, WMS
УТОЧНЕНИЯ КАНДИДАТА К ПРОФИЛЮ (место работы у пунктов не указано: не приписывай пункт компании, если он сам её не называет)
- Хочу перейти в финтех
- Проводила обучение пользователей, 230 сотрудников`;

const MARK = `Senior Backend Engineer
SUMMARY
Backend engineer working on payments and high-load services.
EXPERIENCE
## Senior Backend Engineer | Paylane | Berlin | 2020-02 — now
- Designed the refund service handling 3,500 requests per second
- Cut p95 latency of the payments API from 480 ms to 190 ms
- Mentored 4 engineers
- Moved 27 services from EC2 to Kubernetes
## Backend Engineer | Fjord Travel | Oslo | 2016-09 — 2020-01
- Built booking integrations with 11 airlines in Go
- Raised test coverage of the booking core from 35% to 78%
## Junior Developer | Bitstone Studio | Warsaw | 2014-08 — 2016-08
- Developed online shops in PHP and MySQL
EDUCATION
Warsaw University of Technology | BSc Computer Science | 2014
CERTIFICATIONS
AWS Certified Developer – Associate, 2021
LANGUAGES
English C1, Polish native, German B1
SKILLS
Go, PostgreSQL, Kafka, Kubernetes, AWS, PHP
NOTES
- Interested in moving into engineering management
- On-call lead for the payments domain during 2023`;

const ru = (id: string, profile: string, text: string): Letter => ({ id, language: 'ru', profile, text });
const en = (id: string, profile: string, text: string): Letter => ({ id, language: 'en', profile, text });

export const LETTERS: readonly Letter[] = [
  ru('anna-1', ANNA, `Здравствуйте!

Откликаюсь на вакансию руководителя проектов внедрения. В «Северном Складе» я руководила проектом с бюджетом 85 млн рублей и командой из 12 человек: за 14 месяцев мы запустили систему управления складом на 6 складах. Время сборки заказа сократилось с 42 до 27 минут.

До этого в «Ромашка Ритейл» я была бизнес-аналитиком и описала процессы закупок для 140 магазинов. Этот опыт поможет быстро разобраться в ваших процессах.

Резюме приложено. Буду рада обсудить задачи на встрече.`),
  ru('anna-2', ANNA, `Добрый день!

Ваша вакансия близка мне: последние четыре с лишним года я веду складские проекты как руководитель проектов в «Северном Складе». Под моим руководством работали аналитики, разработчики и тестировщики, всего 12 человек.

В «Ромашка Ритейл» я отвечала за блок закупок при внедрении 1С:ERP и снизила долю ошибок в заявках поставщикам с 9% до 3%. Есть сертификат PRINCE2 Foundation.

Готова рассказать подробнее, резюме приложено.`),
  ru('anna-3', ANNA, `Здравствуйте!

Вы ищете человека, который переведёт склады на единую систему. Я уже прошла этот путь в «Северном Складе»: запуск на 6 складах занял 14 месяцев. Я также провела обучение для 230 сотрудников, поэтому знаю, как снять сопротивление пользователей.

Начинала я в техподдержке «Телеком-Волга», где обрабатывала до 40 обращений в день, и до сих пор смотрю на систему глазами пользователя.

Резюме приложено.`),
  ru('anna-4', ANNA, `Здравствуйте!

Меня заинтересовала роль ведущего аналитика. Более трёх лет я работала бизнес-аналитиком в «Ромашка Ритейл»: описывала процессы закупок для сети из 140 магазинов и участвовала во внедрении 1С:ERP. Владею SQL и BPMN.

Затем перешла в «Северный Склад» руководителем проектов и сократила время сборки заказа на 15 минут, с 42 до 27.

Буду рада поговорить о ваших задачах. Резюме приложено.`),
  ru('anna-5', ANNA, `Добрый день!

За десять лет в ИТ я прошла путь от специалиста техподдержки до руководителя проектов. Самый крупный мой проект: внедрение WMS в «Северном Складе» с бюджетом 85 млн рублей.

Окончила Казанский федеральный университет по направлению «Прикладная информатика», английский на уровне B2.

Резюме приложено, готова ответить на вопросы.`),
  ru('mark-1', MARK, `Здравствуйте!

В Paylane я старший бэкенд-разработчик: спроектировал сервис возвратов, который держит 3500 запросов в секунду, и снизил задержку платёжного API на p95 с 480 до 190 мс.

Раньше в Fjord Travel я писал на Go интеграции бронирования с 11 авиакомпаниями. Вашей команде пригодится мой опыт платежей под нагрузкой.

Резюме приложено.`),
  ru('mark-2', MARK, `Добрый день!

Пишу по поводу вакансии бэкенд-разработчика. С 2020 года работаю в Paylane, где перенёс 27 сервисов с EC2 в Kubernetes и стал наставником для 4 инженеров. В 2023 году был ведущим дежурств в платёжном домене.

В Fjord Travel поднял покрытие тестами ядра бронирования с 35% до 78%. Есть сертификат AWS Certified Developer.

Резюме приложено, буду рад обсудить детали.`),
  ru('mark-3', MARK, `Здравствуйте!

Более десяти лет я занимаюсь разработкой: начинал с интернет-магазинов на PHP и MySQL в Bitstone Studio, затем писал на Go в Fjord Travel, сейчас отвечаю за платёжные сервисы в Paylane.

Ваш стек Go, PostgreSQL и Kafka мне знаком. Помогу команде сделать платежи быстрее и надёжнее.

Резюме приложено.`),
  en('mark-4', MARK, `Hello,

I am applying for the Backend Engineer role. At Paylane I designed the refund service, which handles 3,500 requests per second, and cut the p95 latency of the payments API from 480 ms to 190 ms.

Before that, at Fjord Travel, I built booking integrations with 11 airlines in Go. Your focus on reliable payments is where I can help first.

My resume is attached, and I would be glad to talk.`),
  en('mark-5', MARK, `Hi,

Your team is moving to Kubernetes, and I have done this at Paylane: I migrated 27 services from EC2. As a senior backend engineer there since 2020, I also mentor four engineers and led on-call for the payments domain in 2023.

I hold the AWS Certified Developer – Associate certificate.

My resume is attached.`),
  en('mark-6', MARK, `Dear hiring team,

I have spent over ten years building backend systems. I started with online shops in PHP at Bitstone Studio, moved to travel booking at Fjord Travel, and now work on payments at Paylane.

At Fjord Travel I raised test coverage of the booking core from 35% to 78%, so careful engineering in a complex domain is familiar to me.

I would welcome a conversation. My resume is attached.`),
  en('mark-7', MARK, `Hello,

What caught my eye is that you process refunds in real time. The refund service I designed at Paylane does this at 3,500 requests per second.

I have more than three years of travel experience at Fjord Travel as a backend engineer, and I hold a BSc in Computer Science from Warsaw University of Technology.

I speak English at C1 level and German at B1. My resume is attached.`),
  en('mark-8', MARK, `Hello,

You need someone who can make a slow API fast. At Paylane I brought the p95 latency of the payments API down by 290 ms, from 480 to 190.

I work daily with Go, PostgreSQL and Kafka, and I enjoy helping colleagues grow: I mentored 4 engineers.

My resume is attached. I look forward to hearing from you.`),
  en('anna-6', ANNA, `Hello,

I am interested in the Implementation Project Manager role. At Severny Sklad I led the launch of a warehouse management system at 6 warehouses in 14 months, with a team of 12 and a budget of 85 million rubles. Order picking time fell from 42 to 27 minutes.

Earlier, as a business analyst at Romashka Retail, I mapped purchasing processes for 140 stores.

My resume is attached.`),
  en('anna-7', ANNA, `Hello,

Your vacancy asks for someone who understands both users and processes. I began in technical support at Telecom-Volga, handling up to 40 requests a day, and later became a business analyst at Romashka Retail, where I cut errors in supplier requests from 9% to 3%.

For more than four years I was a project manager at Severny Sklad. I hold PRINCE2 Foundation.

My resume is attached, and I would be happy to talk.`),
  en('anna-8', ANNA, `Dear team,

I took part in a 1C:ERP implementation at Romashka Retail and was responsible for the purchasing module. I also trained 230 employees to use new systems.

As a project manager at Severny Sklad I managed analysts, developers and testers.

I studied applied informatics at Kazan Federal University. My resume is attached.`),
];

type Mistake = readonly [id: string, kind: ErrorKind, from: string, to: string];

const MISTAKES: readonly Mistake[] = [
  ['anna-1', 'position', 'я была бизнес-аналитиком', 'я была руководителем отдела аналитики'],
  ['anna-1', 'company', 'в «Ромашка Ритейл»', 'в «Магните»'],
  ['anna-1', 'term', 'за 14 месяцев', 'за 5 месяцев'],
  ['anna-1', 'number', '85 млн', '850 млн'],
  ['anna-2', 'position', 'как руководитель проектов в', 'как директор по логистике в'],
  ['anna-2', 'company', 'в «Северном Складе»', 'в «Северном Складе» и Ozon'],
  ['anna-2', 'term', 'последние четыре с лишним года', 'последние восемь лет'],
  ['anna-2', 'number', 'с 9% до 3%', 'с 19% до 3%'],
  ['anna-2', 'position', 'я отвечала за блок закупок при внедрении 1С:ERP', 'я руководила внедрением 1С:ERP'],
  ['anna-3', 'company', 'в техподдержке «Телеком-Волга»', 'в техподдержке «Ростелекома»'],
  ['anna-3', 'number', 'для 230 сотрудников', 'для 2300 сотрудников'],
  ['anna-3', 'position', 'Начинала я в техподдержке', 'Начинала я руководителем техподдержки'],
  ['anna-4', 'term', 'Более трёх лет', 'Более шести лет'],
  ['anna-4', 'position', 'я работала бизнес-аналитиком', 'я работала ведущим бизнес-аналитиком'],
  ['anna-4', 'number', 'на 15 минут, с 42 до 27', 'на 30 минут, с 42 до 12'],
  ['anna-5', 'term', 'За десять лет в ИТ', 'За пятнадцать лет в ИТ'],
  ['anna-5', 'term', 'За десять лет в ИТ', 'За десять лет в финтехе'],
  ['anna-5', 'company', 'Казанский федеральный университет', 'Московский физико-технический институт'],
  ['mark-1', 'position', 'я старший бэкенд-разработчик', 'я руководитель разработки'],
  ['mark-1', 'company', 'в Fjord Travel', 'в Booking.com'],
  ['mark-1', 'number', '3500 запросов', '35 000 запросов'],
  ['mark-2', 'term', 'С 2020 года', 'С 2017 года'],
  ['mark-2', 'number', '27 сервисов', '72 сервиса'],
  ['mark-2', 'position', 'стал наставником для 4 инженеров', 'стал руководителем отдела платежей'],
  ['mark-3', 'term', 'Более десяти лет', 'Более двадцати лет'],
  ['mark-3', 'company', 'в Bitstone Studio', 'в «Яндексе»'],
  ['mark-4', 'company', 'at Fjord Travel, I built', 'at Lufthansa Systems, I built'],
  ['mark-4', 'number', 'from 480 ms to 190 ms', 'from 480 ms to 90 ms'],
  ['mark-4', 'position', 'I designed the refund service', 'as Head of Payments I designed the refund service'],
  ['mark-5', 'position', 'As a senior backend engineer there', 'As an engineering manager there'],
  ['mark-5', 'term', 'since 2020', 'since 2015'],
  ['mark-5', 'company', 'at Paylane: I migrated', 'at Stripe: I migrated'],
  ['mark-6', 'term', 'over ten years', 'over twenty years'],
  ['mark-6', 'company', 'at Bitstone Studio', 'at Google'],
  ['mark-6', 'number', 'from 35% to 78%', 'from 35% to 98%'],
  ['mark-7', 'term', 'more than three years', 'more than seven years'],
  ['mark-7', 'position', 'as a backend engineer', 'as a lead architect'],
  ['mark-7', 'company', 'from Warsaw University of Technology', 'from ETH Zurich'],
  ['mark-8', 'number', 'I mentored 4 engineers', 'I mentored 14 engineers'],
  ['mark-8', 'position', 'I mentored 4 engineers', 'I headed a department of engineers'],
  ['anna-6', 'position', 'as a business analyst', 'as a head of procurement'],
  ['anna-6', 'term', 'in 14 months', 'in 4 months'],
  ['anna-6', 'number', '140 stores', '1,400 stores'],
  ['anna-7', 'company', 'at Telecom-Volga', 'at MTS'],
  ['anna-7', 'term', 'For more than four years', 'For more than nine years'],
  ['anna-7', 'position', 'I was a project manager', 'I was a program director'],
  ['anna-8', 'position', 'I took part in a 1C:ERP implementation', 'I led a 1C:ERP implementation'],
  ['anna-8', 'company', 'at Severny Sklad I managed', 'at Wildberries I managed'],
  ['anna-8', 'number', '230 employees', '530 employees'],
  ['anna-8', 'term', 'As a project manager', 'As a project manager since 2012'],
];

export const BROKEN: readonly BrokenLetter[] = MISTAKES.map(([id, kind, from, to]) => {
  const letter = LETTERS.find((one) => one.id === id);
  if (!letter?.text.includes(from)) throw new Error(`${id}: нет «${from}»`);
  return { ...letter, kind, wrong: to, text: letter.text.replace(from, to) };
});
