import { FRESH_LETTERS } from './fresh';
import { HELD_LETTERS } from './heldOut';
import { LETTERS, type BrokenLetter, type ErrorKind } from './letters';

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
const ALL = [...LETTERS, ...HELD_LETTERS, ...FRESH_LETTERS];
export const MEASURE_BROKEN: readonly BrokenLetter[] = ADDED.map(([id, kind, wrong]) => {
  const source = ALL.find((one) => one.id === id);
  if (!source) throw new Error(`нет письма ${id}`);
  const parts = source.text.split('\n\n');
  return { ...source, kind, wrong, text: [...parts.slice(0, -1), wrong, ...parts.slice(-1)].join('\n\n') };
});
