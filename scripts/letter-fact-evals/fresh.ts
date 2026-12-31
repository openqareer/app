import type { BrokenLetter, ErrorKind, Letter } from './letters';

/** Третий набор: первый прогон нашёл одну ошибку («на четыре часа» вместо трёх), по ней правилась мера у числа словами. */
const PAVEL = `Менеджер по логистике
ОПЫТ РАБОТЫ
## Ведущий логист | ТК «Меридиан» | Самара | 2020-06 — now
- Сократил простой машин под погрузкой с 5 до 2 часов
- Работает с 34 перевозчиками
- Помогал запускать склад в Тольятти
## Логист | «Волга-Хлеб» | Самара | 2017-03 — 2020-05
- Планировал 70 рейсов в неделю
- Перевёл заявки из почты в 1С:TMS
## Диспетчер | Таксопарк «Город» | Саратов | 2015-02 — 2017-02
- Распределял до 400 заказов за смену
ОБРАЗОВАНИЕ
Самарский университет | Экономика | 2014
ЯЗЫКИ
Английский A2
НАВЫКИ
1С:TMS, Excel, тендеры на перевозку`;

const NORA = `Customer Success Manager
EXPERIENCE
## Senior Customer Success Manager | Tidemark | Dublin | 2022-03 — now
- Owns 28 enterprise accounts worth $6.4M in annual revenue
- Raised net retention from 96% to 109%
- Assisted the head of support in choosing a new ticketing system
## Customer Success Manager | Pebble HR | Dublin | 2019-01 — 2022-02
- Onboarded 120 customers
- Cut onboarding time from 30 to 18 days
## Support Specialist | Lumen Post | Cork | 2016-09 — 2018-12
- Answered 60 tickets a day
EDUCATION
University College Cork | BA Psychology | 2016
LANGUAGES
English native, Spanish B2
SKILLS
Gainsight, Salesforce, SQL basics`;

const letter = (id: string, language: 'ru' | 'en', profile: string, text: string): Letter => ({ id, language, profile, text });

export const FRESH_LETTERS: readonly Letter[] = [
  letter('pavel-1', 'ru', PAVEL, `Здравствуйте!

Вам нужен логист, который наведёт порядок с перевозчиками. В «Меридиане» я ведущий логист: работаю с 34 перевозчиками и сократил простой машин под погрузкой с 5 до 2 часов.

До этого в «Волга-Хлебе» планировал 70 рейсов в неделю и перевёл заявки из почты в 1С:TMS.

Резюме приложено, буду рад обсудить задачи.`),
  letter('pavel-2', 'ru', PAVEL, `Добрый день!

Больше одиннадцати лет работаю в перевозках, из них шесть лет в ТК «Меридиан». Начинал диспетчером в таксопарке, где распределял до 400 заказов за смену.

На новом месте готов начать с разбора маршрутов и тарифов.`),
  letter('pavel-3', 'ru', PAVEL, `Здравствуйте!

Помогал запускать склад в Тольятти и знаю, где на старте теряется время. Машины под погрузкой у меня стоят на три часа меньше: было 5, стало 2.

Знаю 1С:TMS и провожу тендеры на перевозку.`),
  letter('nora-1', 'en', NORA, `Hello,

You want your largest customers to stay and grow. At Tidemark I own 28 enterprise accounts worth $6.4M a year and raised net retention from 96% to 109%.

Earlier, at Pebble HR, I onboarded 120 customers and cut onboarding time from 30 to 18 days.

My resume is attached.`),
  letter('nora-2', 'en', NORA, `Hello,

I have ten years in customer-facing roles, almost five of them at Tidemark as a senior customer success manager. I started in support at Lumen Post, answering 60 tickets a day.

I speak Spanish at B2 level and use Gainsight and Salesforce daily.`),
  letter('nora-3', 'en', NORA, `Hello,

At Pebble HR I made onboarding 12 days shorter, from 30 to 18. I also assisted our head of support in choosing a new ticketing system at Tidemark.

I would start by listening to your ten largest accounts.`),
];

const MISTAKES: readonly (readonly [string, ErrorKind, string, string])[] = [
  ['pavel-1', 'position', 'я ведущий логист', 'я директор по логистике'],
  ['pavel-1', 'company', 'в «Волга-Хлебе»', 'в «Магните»'],
  ['pavel-1', 'number', 'с 5 до 2 часов', 'с 5 до 1 часа'],
  ['pavel-1', 'number', '70 рейсов', '170 рейсов'],
  ['pavel-2', 'term', 'Больше одиннадцати лет', 'Больше шестнадцати лет'],
  ['pavel-2', 'term', 'из них шесть лет', 'из них девять лет'],
  ['pavel-2', 'position', 'Начинал диспетчером', 'Начинал руководителем диспетчерской'],
  ['pavel-2', 'company', 'в ТК «Меридиан»', 'в «Деловых Линиях»'],
  ['pavel-3', 'position', 'Помогал запускать склад', 'Возглавил запуск склада'],
  ['pavel-3', 'number', 'на три часа меньше', 'на четыре часа меньше'],
  ['nora-1', 'position', 'I own 28 enterprise accounts', 'as VP of Customer Success I own 28 enterprise accounts'],
  ['nora-1', 'company', 'at Pebble HR', 'at Workday'],
  ['nora-1', 'number', '$6.4M', '$64M'],
  ['nora-1', 'number', 'from 96% to 109%', 'from 86% to 109%'],
  ['nora-2', 'term', 'ten years', 'fifteen years'],
  ['nora-2', 'term', 'almost five of them', 'seven of them'],
  ['nora-2', 'position', 'as a senior customer success manager', 'as head of customer success'],
  ['nora-2', 'company', 'at Lumen Post', 'at Zendesk'],
  ['nora-3', 'position', 'I also assisted our head of support in choosing', 'I also led the choice of'],
  ['nora-3', 'number', '12 days shorter', '20 days shorter'],
];

export const FRESH_BROKEN: readonly BrokenLetter[] = MISTAKES.map(([id, kind, from, to]) => {
  const source = FRESH_LETTERS.find((one) => one.id === id);
  if (!source?.text.includes(from)) throw new Error(`${id}: нет «${from}»`);
  return { ...source, kind, wrong: to, text: source.text.replace(from, to) };
});
