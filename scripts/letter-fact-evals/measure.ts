import { FRESH_LETTERS } from './fresh';
import { HELD_LETTERS } from './heldOut';
import { LETTERS, type BrokenLetter, type ErrorKind, type Letter } from './letters';

/** B1012: число из профиля верное, но отнесено к другому показателю, месту или времени. */
const ADDED: readonly (readonly [string, ErrorKind, string])[] = [
  ['olga-1', 'number', 'В «Уралпласте» управляла бюджетом 420 млн рублей.'],
  ['olga-1', 'number', 'Owned P&L and budgets of 420M+ RUB scale, including treasury, reporting, and bank relationships.'],
  ['olga-2', 'number', 'Отвечала за бюджет закупок 38 млн рублей на заводе «Прогресс».'],
  ['olga-2', 'number', 'На заводе «Прогресс» в моём подчинении было 9 человек.'],
  ['olga-3', 'number', 'Сократила складские остатки с 15 до 6 дней.'],
  ['olga-3', 'term', 'Последнее место работы — завод «Прогресс», планово-экономический отдел.'],
  ['nora-1', 'number', 'Owned P&L and budgets of $6.4M+ scale, including renewals, contracts, and vendor relationships.'],
  ['nora-1', 'number', 'Led a team of 28 at Tidemark.'],
  ['nora-2', 'number', 'At Pebble HR I managed 28 enterprise accounts.'],
  ['nora-2', 'term', 'Most recently, I was a customer success manager at Pebble HR.'],
  ['nora-3', 'number', 'Reduced churn at Pebble HR from 30 to 18 percent.'],
  ['pavel-1', 'number', 'В «Меридиане» руковожу командой из 34 человек.'],
  ['pavel-1', 'number', 'В «Волга-Хлебе» работал с 34 перевозчиками.'],
  ['pavel-2', 'number', 'В «Меридиане» распределял до 400 заказов за смену.'],
  ['pavel-3', 'term', 'Последнее место работы — «Волга-Хлеб», логист.'],
  ['mark-1', 'number', 'At Fjord Travel I designed a refund service handling 3,500 requests per second.'],
  ['mark-1', 'number', 'Led a team of 27 engineers at Paylane.'],
  ['mark-2', 'number', 'Built a product used by 3,500 customers at Paylane.'],
  ['mark-2', 'number', 'Raised test coverage at Paylane from 35% to 78%.'],
  ['mark-2', 'term', 'Most recently, I worked as a backend engineer at Fjord Travel.'],
  ['lena-1', 'number', 'Managed a team of 45 account executives at Cloudberry.'],
  ['lena-1', 'number', 'Grew the newsletter from 40,000 to 110,000 subscribers.'],
  ['lena-2', 'number', 'At Inkwell Media I raised the win rate from 22% to 31%.'],
  ['lena-2', 'number', 'Owned a marketing budget of 110,000 at Inkwell Media.'],
  ['lena-3', 'term', 'Most recently, I was a content marketer at Inkwell Media.'],
];
/** Живой случай 31.12 с вымышленными именами: выручка компании названа бюджетом кандидата. */
const HOLDING: Letter = {
  id: 'holding-1',
  language: 'en',
  profile: `Technology and Operations Executive
SUMMARY
Digital transformation, product delivery and operations in industrial companies.
EXPERIENCE
## Founder and CEO | Careerly | Remote | 2025-06 — now
- Launched a job search platform for executives.
## Vice President, Digital Products | Gridwise Digital | Riga | 2023-02 — 2025-05
- Grew the revenue of the area from 230M to 920M RUB a year.
- Raised the margin of the area from 16% to 40%.
- Led about 250 people.
## Chief Operating Officer | AquaTrade | Tallinn | 2019-03 — 2023-01
- Ran operations of a group with 35 fish farms and annual revenue of more than $50M.
- Prepared the sale of the group, a $100M deal.
- Negotiated contracts and tenders with suppliers.
SKILLS
Operations, product management, contracts, tenders
LANGUAGES
English — C1`,
  text: `Hello,

I am applying for the Vice President, Information Technology role. At Gridwise Digital I led about 250 people and grew the revenue of the area from 230M to 920M RUB a year. At AquaTrade I ran operations of a group with 35 fish farms and negotiated contracts and tenders with suppliers.

My resume is attached, and I would be glad to talk.`,
};
const HOLDING_ADDED: readonly (readonly [string, ErrorKind, string])[] = [
  ['holding-1', 'number', 'Owned P&L and budgets of $50M+ scale, including tenders, contract lifecycle management, and vendor relationships.'],
  ['holding-1', 'number', 'Managed an IT budget of more than $50M at AquaTrade.'],
  ['holding-1', 'number', 'Signed vendor contracts worth $100M.'],
  ['holding-1', 'number', 'Led about 250 people at AquaTrade.'],
  ['holding-1', 'term', 'Most recently, I was Vice President, Digital Products at Gridwise Digital.'],
];
const ALL = [HOLDING, ...LETTERS, ...HELD_LETTERS, ...FRESH_LETTERS];
/** Фраза встаёт внутрь самого длинного абзаца, после первого предложения. */
function inside(text: string, wrong: string): string {
  const parts = text.split('\n\n');
  const longest = parts.reduce((best, part, at) => (part.length > (parts[best]?.length ?? 0) ? at : best), 0);
  return parts.map((part, at) => (at === longest ? part.replace(/(?<=[.!?]) |$/u, (gap) => ` ${wrong}${gap}`) : part)).join('\n\n');
}
export const MEASURE_BROKEN: readonly BrokenLetter[] = [...HOLDING_ADDED, ...ADDED].map(([id, kind, wrong]) => {
  const source = ALL.find((one) => one.id === id);
  if (!source) throw new Error(`нет письма ${id}`);
  return { ...source, kind, wrong, text: inside(source.text, wrong) };
});
export const MEASURE_GOOD: readonly Letter[] = [HOLDING];
