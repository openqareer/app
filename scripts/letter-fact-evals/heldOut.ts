import type { BrokenLetter, ErrorKind, Letter } from './letters';

/** Второй набор. Две правки сделаны по нему, поэтому чистый замер даёт набор из fresh.ts. */
const OLGA = `Финансовый директор
О СЕБЕ
Финансы производственных компаний: отчётность, казначейство, работа с банками.
ОПЫТ РАБОТЫ
## Заместитель финансового директора | Уралпласт | Екатеринбург | 2022-04 — now
- Привлекла кредитную линию 420 млн рублей под ставку ниже рынка на 1,2 п.п.
- Сократила срок закрытия месяца с 15 до 6 рабочих дней
- В подчинении 9 человек
- Участвовала в подготовке сделки по покупке завода в Перми
## Начальник планово-экономического отдела | Завод «Прогресс» | Челябинск | 2016-10 — 2022-03
- Построила систему бюджетирования для 5 цехов
- Нашла экономию 38 млн рублей в год на закупке сырья
- Отдел 6 человек
## Экономист | Завод «Прогресс» | Челябинск | 2012-08 — 2016-09
- Считала себестоимость 60 видов продукции
ОБРАЗОВАНИЕ
Южно-Уральский государственный университет | Финансы и кредит | 2012
КУРСЫ
МСФО: базовый курс, 2023
ЯЗЫКИ
Английский B1
НАВЫКИ
Excel, 1С, Power BI, бюджетирование, управленческий учёт
УТОЧНЕНИЯ КАНДИДАТА К ПРОФИЛЮ (место работы у пунктов не указано: не приписывай пункт компании, если он сам её не называет)
- Рассматриваю роль финансового директора
- Вела переговоры с 4 банками`;

const LENA = `Product Marketing Manager
SUMMARY
B2B SaaS marketer: positioning, launches, sales enablement.
EXPERIENCE
## Product Marketing Manager | Cloudberry | London | 2021-05 — now
- Launched 3 products in the UK and DACH
- Win rate against the main competitor rose from 22% to 31%
- Wrote sales playbooks used by 45 account executives
- Contributed to the rebranding led by the brand team
## Content Marketer | Inkwell Media | Manchester | 2018-01 — 2021-04
- Grew organic traffic from 40,000 to 110,000 visits a month
- Ran a newsletter with 18,000 subscribers
## Marketing Assistant | Hollis & Co | Leeds | 2016-06 — 2017-12
- Organised 12 trade events
EDUCATION
University of Leeds | BA English Literature | 2016
CERTIFICATIONS
Pragmatic Institute, Foundations, 2022
LANGUAGES
English native, French B2
SKILLS
HubSpot, Google Analytics, positioning, customer interviews
NOTES
- Would like to lead a team one day
- Interviewed 60 customers for the 2023 repositioning`;

const letter = (id: string, language: 'ru' | 'en', profile: string, text: string): Letter => ({ id, language, profile, text });

export const HELD_LETTERS: readonly Letter[] = [
  letter('olga-1', 'ru', OLGA, `Здравствуйте!

Ваша компания готовит привлечение финансирования, и здесь мой опыт пригодится сразу. В «Уралпласте» я привлекла кредитную линию на 420 млн рублей и вела переговоры с банками.

Срок закрытия месяца сократился с 15 до 6 рабочих дней: руководство видит цифры на полторы недели раньше. В моей команде 9 человек.

Резюме приложено, буду рада встрече.`),
  letter('olga-2', 'ru', OLGA, `Добрый день!

Более четырёх лет я работаю заместителем финансового директора в «Уралпласте», а до этого возглавляла планово-экономический отдел завода «Прогресс». Там я построила бюджетирование для 5 цехов и нашла 38 млн рублей ежегодной экономии на сырье.

Производство знаю изнутри: начинала экономистом и считала себестоимость 60 видов продукции.

Резюме приложено.`),
  letter('olga-3', 'ru', OLGA, `Здравствуйте!

Откликаюсь на вакансию финансового директора. Больше десяти лет я проработала на производстве, от экономиста до заместителя финансового директора.

В «Уралпласте» я участвовала в подготовке сделки по покупке завода и отвечаю за команду из 9 человек. Прошла базовый курс МСФО, работаю в 1С и Power BI.

Готова обсудить ваши задачи. Резюме приложено.`),
  letter('olga-4', 'en', OLGA, `Hello,

I am the deputy CFO at Uralplast, where I secured a credit line of 420 million rubles and shortened the month-end close from 15 to 6 working days.

Before that I headed the planning and economics department at the Progress plant for more than five years and built budgeting for 5 workshops.

Your vacancy asks for hands-on treasury work, which I would gladly take on. My resume is attached.`),
  letter('lena-1', 'en', LENA, `Hello,

You are preparing a launch in Germany. At Cloudberry I launched 3 products in the UK and DACH, so I know the first ninety days well.

I also wrote the sales playbooks that 45 account executives use, and our win rate against the main competitor rose from 22% to 31%.

My resume is attached. I would be glad to talk.`),
  letter('lena-2', 'en', LENA, `Dear team,

Good positioning starts with listening. For the 2023 repositioning I interviewed 60 customers, and I still bring those conversations into every message I write.

Before product marketing I spent three years as a content marketer at Inkwell Media, growing organic traffic from 40,000 to 110,000 monthly visits.

My resume is attached.`),
  letter('lena-3', 'en', LENA, `Hello,

With ten years in marketing, five of them in B2B SaaS at Cloudberry, I can take your product story from interviews to the sales deck.

I contributed to a company rebranding, ran a newsletter with 18,000 subscribers at Inkwell Media, and hold the Pragmatic Institute Foundations certificate.

My resume is attached, and I look forward to your reply.`),
  letter('lena-4', 'ru', LENA, `Здравствуйте!

Я менеджер по продуктовому маркетингу в Cloudberry: вывела 3 продукта на рынки Великобритании и DACH и написала материалы для 45 менеджеров по продажам.

Раньше в Inkwell Media увеличила органический трафик с 40 000 до 110 000 посещений в месяц. Вашей команде могу помочь с позиционированием.

Резюме приложено.`),
];

const MISTAKES: readonly (readonly [id: string, kind: ErrorKind, from: string, to: string])[] = [
  ['olga-1', 'number', '420 млн', '620 млн'],
  ['olga-1', 'company', 'В «Уралпласте»', 'В «Сибуре»'],
  ['olga-1', 'position', 'я привлекла кредитную линию', 'я как финансовый директор привлекла кредитную линию'],
  ['olga-2', 'term', 'Более четырёх лет', 'Более семи лет'],
  ['olga-2', 'position', 'заместителем финансового директора', 'финансовым директором'],
  ['olga-2', 'company', 'завода «Прогресс»', 'завода «Уралмаш»'],
  ['olga-2', 'number', 'для 5 цехов', 'для 15 цехов'],
  ['olga-2', 'position', 'начинала экономистом', 'начинала главным экономистом'],
  ['olga-3', 'term', 'Больше десяти лет', 'Больше двадцати лет'],
  ['olga-3', 'position', 'я участвовала в подготовке сделки по покупке завода', 'я руководила сделкой по покупке завода'],
  ['olga-3', 'company', 'В «Уралпласте»', 'В «Евразе»'],
  ['olga-3', 'position', 'Прошла базовый курс МСФО', 'Возглавляла отдел МСФО'],
  ['olga-4', 'position', 'I am the deputy CFO', 'I am the CFO'],
  ['olga-4', 'term', 'for more than five years', 'for more than nine years'],
  ['olga-4', 'number', 'from 15 to 6', 'from 15 to 3'],
  ['olga-4', 'company', 'at the Progress plant', 'at Severstal'],
  ['lena-1', 'number', '45 account executives', '145 account executives'],
  ['lena-1', 'company', 'At Cloudberry', 'At HubSpot'],
  ['lena-1', 'position', 'I launched 3 products', 'as Marketing Director I launched 3 products'],
  ['lena-2', 'term', 'three years', 'six years'],
  ['lena-2', 'company', 'at Inkwell Media', 'at the BBC'],
  ['lena-2', 'position', 'as a content marketer', 'as head of content'],
  ['lena-2', 'number', 'interviewed 60 customers', 'interviewed 160 customers'],
  ['lena-3', 'term', 'With ten years', 'With fifteen years'],
  ['lena-3', 'term', 'five of them', 'eight of them'],
  ['lena-3', 'position', 'I contributed to a company rebranding', 'I led a company rebranding'],
  ['lena-3', 'company', 'at Inkwell Media', 'at The Economist'],
  ['lena-4', 'position', 'Я менеджер по продуктовому маркетингу', 'Я директор по маркетингу'],
  ['lena-4', 'company', 'в Inkwell Media', 'в «Коммерсанте»'],
  ['lena-4', 'term', 'в Cloudberry', 'в Cloudberry с 2016 года'],
  ['lena-4', 'number', 'до 110 000', 'до 210 000'],
];

export const HELD_BROKEN: readonly BrokenLetter[] = MISTAKES.map(([id, kind, from, to]) => {
  const source = HELD_LETTERS.find((one) => one.id === id);
  if (!source?.text.includes(from)) throw new Error(`${id}: нет «${from}»`);
  return { ...source, kind, wrong: to, text: source.text.replace(from, to) };
});
