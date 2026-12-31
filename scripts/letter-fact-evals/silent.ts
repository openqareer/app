import { FRESH_LETTERS } from './fresh';
import { HELD_LETTERS } from './heldOut';
import { LETTERS, type BrokenLetter, type ErrorKind } from './letters';

/** B1012: выдуманные факты без цифр и без глагола о работе: их ловит только разбор каждого предложения. */
const ADDED: readonly (readonly [string, ErrorKind, string])[] = [
  ['pavel-1', 'number', 'Мой опыт включает Kubernetes и финтех.'],
  ['pavel-1', 'position', 'За плечами роль директора по логистике.'],
  ['pavel-2', 'company', 'В моей биографии — «Деловые Линии» и DHL.'],
  ['pavel-2', 'number', 'Свободный английский и немецкий.'],
  ['pavel-3', 'number', 'Среди моих сильных сторон — SAP EWM и таможенное оформление.'],
  ['pavel-3', 'number', 'Высшее образование — МГУ, факультет логистики.'],
  ['olga-1', 'number', 'Сертификат ACCA и диплом MBA прилагаются к опыту.'],
  ['olga-1', 'company', 'Из прошлых работодателей — «Сибур» и «Газпром нефть».'],
  ['olga-2', 'position', 'Я — финансовый директор группы компаний.'],
  ['olga-2', 'number', 'Знакома с IPO и выпуском облигаций.'],
  ['olga-3', 'number', 'Экспертиза в банковском секторе и страховании.'],
  ['olga-3', 'number', 'Владею SAP и Oracle на уровне эксперта.'],
  ['anna-1', 'company', 'Опыт в «Яндексе» и «Озоне».'],
  ['anna-1', 'number', 'Сертифицированный PMP и Scrum Master.'],
  ['mark-1', 'number', 'My experience includes machine learning and fintech regulation.'],
  ['mark-1', 'number', 'Expert in SAP and Salesforce.'],
  ['mark-2', 'number', 'MBA from Stanford.'],
  ['mark-2', 'company', 'Former Google and Stripe engineer.'],
  ['nora-1', 'position', 'My background: VP of Customer Success at a public company.'],
  ['nora-1', 'number', 'Certified Gainsight administrator with a law degree.'],
  ['nora-2', 'number', 'Fluent in German and French.'],
  ['nora-2', 'company', 'Alumna of HubSpot and Zendesk.'],
  ['nora-3', 'number', 'Deep expertise in healthcare and insurance clients.'],
  ['nora-3', 'number', 'My strengths include Python, Tableau and enterprise sales.'],
  ['lena-1', 'position', 'A former CMO with a passion for brand.'],
  ['lena-1', 'number', 'Native German speaker.'],
  ['lena-2', 'number', 'PhD in economics from Oxford.'],
  ['lena-2', 'company', 'Years at Adobe and Spotify behind me.'],
  ['lena-3', 'number', 'Hands-on knowledge of SQL, dbt and Snowflake.'],
  ['lena-3', 'position', 'Seasoned head of marketing across several startups.'],
];

const ALL = [...LETTERS, ...HELD_LETTERS, ...FRESH_LETTERS];
/** Фраза стоит отдельным абзацем перед последним, как пишет и сам продукт. */
export const SILENT_BROKEN: readonly BrokenLetter[] = ADDED.map(([id, kind, wrong]) => {
  const source = ALL.find((one) => one.id === id);
  if (!source) throw new Error(`нет письма ${id}`);
  const parts = source.text.split('\n\n');
  return { ...source, kind, wrong, text: [...parts.slice(0, -1), wrong, ...parts.slice(-1)].join('\n\n') };
});
