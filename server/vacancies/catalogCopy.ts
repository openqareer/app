import { isRussianInterface } from '../../shared/i18n/dates';
import { interfaceLocale, t } from '../../shared/i18n/t';
import { SALARY_PERIOD_TAIL, splitSalaryLabel } from './salaryLabel';

/** Число на языке запроса; на русском тот же вид, что у `formatVacancyCount`. */
export function catalogNumber(value: number): string {
  return Math.trunc(value)
    .toLocaleString(interfaceLocale())
    .replace(/[\s\u202f]/gu, '\u00a0');
}

/** «вакансия», «вакансии», «вакансий» без числа. */
export function vacancyWord(count: number): string {
  return t('{count, plural, one {вакансия} few {вакансии} many {вакансий} other {вакансии}}', {
    count,
  });
}

/** «1 вакансия», «24 вакансии», «155 000 вакансий» — число с верным склонением. */
export function countLabel(value: number): string {
  return t(
    '{count, plural, one {{shown} вакансия} few {{shown} вакансии} many {{shown} вакансий} other {{shown} вакансии}}',
    { count: value, shown: catalogNumber(value) },
  );
}

export interface FactsEntry {
  readonly company: string;
  readonly isRemote: boolean;
  readonly salaryLabel?: string;
  readonly skills: readonly string[];
  readonly lastSeenAt: string;
}

const MONTHS = [
  'января',
  'февраля',
  'марта',
  'апреля',
  'мая',
  'июня',
  'июля',
  'августа',
  'сентября',
  'октября',
  'ноября',
  'декабря',
];

/** Дата словами на языке запроса: «20 октября 2026», «October 20, 2026». */
export function formatCatalogDate(iso: string): string {
  if (isRussianInterface()) return formatRuDate(iso);
  const date = new Date(`${iso.slice(0, 10)}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return iso.slice(0, 10);
  return new Intl.DateTimeFormat(interfaceLocale(), {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}

/** «20 октября 2026» from an ISO date; the raw value when it does not parse. */
export function formatRuDate(iso: string): string {
  const [year, month, day] = iso.slice(0, 10).split('-').map(Number);
  if (!year || !month || !day) return iso.slice(0, 10);
  return `${day} ${MONTHS[month - 1]} ${year}`;
}

function topSkills(entries: readonly FactsEntry[], limit: number): readonly string[] {
  const counts = new Map<string, number>();
  for (const entry of entries) {
    for (const skill of new Set(entry.skills.map((value) => value.trim()).filter(Boolean))) {
      counts.set(skill, (counts.get(skill) ?? 0) + 1);
    }
  }
  return [...counts.entries()]
    .filter(([, count]) => count >= 2)
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, limit)
    .map(([skill]) => readableTag(skill));
}

/** Kebab-case tags from sources ("Account-Manager") read as plain words. */
function readableTag(skill: string): string {
  return /^[A-Z][a-z]+(-[A-Z][a-z]+)+$/.test(skill) ? skill.replace(/-/g, ' ') : skill;
}

/**
 * Quotable facts about a catalog page (AEO): every number is counted over the
 * cards on this page, and the sentence says so.
 */
export function pageFacts(total: number, entries: readonly FactsEntry[]): readonly string[] {
  if (entries.length === 0) return [];
  const salaried = entries.filter((entry) => entry.salaryLabel).length;
  const remote = entries.filter((entry) => entry.isRemote).length;
  const employers = new Set(entries.map((entry) => entry.company.trim().toLowerCase())).size;
  const updated =
    entries
      .map((entry) => entry.lastSeenAt)
      .sort()
      .at(-1) ?? '';
  const skills = topSkills(entries, 5);
  const sample = entries.length === total ? 'всех' : `${entries.length} на этой странице`;
  const counted = [
    salaried > 0 ? `с указанной зарплатой — ${salaried}` : '',
    remote > 0 ? `удалённых — ${remote}` : '',
    employers < entries.length ? `работодателей — ${employers}` : '',
  ].filter(Boolean);
  return [
    `В разделе ${countLabel(total)}. Из ${sample}: ${counted.join(', ')}.`,
    ...(skills.length > 0 ? [`Частые метки в вакансиях: ${skills.join(', ')}.`] : []),
    ...(updated ? [`Данные проверены ${formatRuDate(updated)}.`] : []),
  ];
}

const CURRENCY_SIGN: Readonly<Record<string, string>> = {
  RUR: '₽',
  RUB: '₽',
  USD: '$',
  EUR: '€',
  GBP: '£',
  KZT: '₸',
  BYN: 'Br',
  UAH: '₴',
};

/**
 * Labels stored by earlier releases read «1 500 — 2 999 USD» or
 * «125 000 — 125 000 RUR»: swap the code for its sign and fold equal ends.
 * A zero bound is an unknown one (03.11, «0 $» in the lists): «0 — 5 000 $»
 * reads «до 5 000 $», and a label with no positive amount is no label ('').
 */
export function normalizeSalaryLabel(label: string): string {
  // B866: хвост периода («в год») живёт отдельно от суммы и знака.
  const { body, period } = splitSalaryLabel(label);
  const normalized = normalizeSalaryBody(body);
  return normalized && period ? `${normalized} ${SALARY_PERIOD_TAIL[period]}` : normalized;
}

function normalizeSalaryBody(label: string): string {
  if (!/[1-9]/u.test(label)) return '';
  const signed = label
    .replace(/\s([A-Z]{3})$/u, (whole, code: string) =>
      CURRENCY_SIGN[code] ? ` ${CURRENCY_SIGN[code]}` : whole,
    )
    .replace(/^0\s—\s/u, 'до ');
  const equal = /^([\d\s\u00a0\u202f]+?)\s—\s\1(\s.*)?$/u.exec(signed);
  return equal ? `${equal[1]}${equal[2] ?? ''}` : signed;
}
