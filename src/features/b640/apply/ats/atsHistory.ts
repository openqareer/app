import type { ResumeDocument } from '../../../resume/resumeTypes';
import type { AtsField } from './atsFormTypes';

/** B1012: последнее место работы и последняя учёба из профиля. */
export interface HistoryFacts {
  readonly jobTitle?: string;
  readonly employer?: string;
  readonly jobStart?: string;
  readonly school?: string;
  readonly degree?: string;
  readonly schoolStart?: string;
}

const LEVELS: readonly RegExp[] = [
  /\b(ph\.?d|doctor|doctorate)|кандидат наук|доктор наук/iu,
  // Само слово master степенью не является: «Scrum Master», «Master class».
  /\bmaster(?:['’]?s)? (?:of|degree)\b|\bmaster['’]s\b|^masters?$|\bm\.?sc\b|\bm\.a\.|\bmba\b|магистр/iu,
  /\b(bachelor|b\.?sc)|бакалавр/iu,
];

const levelOf = (degree: string): RegExp | undefined =>
  LEVELS.find((pattern) => pattern.test(degree));

type Dated = { readonly startDate: { readonly value: string } | null };

const latest = <T extends Dated>(items: readonly T[], date: (item: T) => string): T | undefined =>
  [...items].sort((a, b) => date(b).localeCompare(date(a)))[0];

export function historyFacts({
  experience = [],
  education = [],
}: Partial<Pick<ResumeDocument, 'experience' | 'education'>>): HistoryFacts {
  const current = experience.filter((one) => one.current?.value);
  const job = latest(current.length ? current : experience, (one) => one.startDate?.value ?? '');
  // Курс — не степень: без записи со степенью об учёбе спрашивается у кандидата.
  const study = latest(
    education.filter((one) => levelOf(one.qualification?.value ?? '')),
    (one) => (one.endDate ?? one.startDate)?.value ?? '',
  );
  const said = (fact: { readonly value: string } | null | undefined) =>
    fact?.value.trim() || undefined;
  return {
    jobTitle: said(job?.title),
    employer: said(job?.employer),
    jobStart: said(job?.startDate),
    school: said(study?.institution),
    degree: said(study?.qualification),
    schoolStart: said(study?.startDate),
  };
}

type Fact = keyof HistoryFacts;

/** Dayforce подписывает поле названием раздела и своим: «Employment History: Start Date». */
const FIELDS: Readonly<Record<'work' | 'education', Readonly<Record<string, Fact>>>> = {
  work: { 'position title': 'jobTitle', 'employer name': 'employer', 'start date': 'jobStart' },
  education: { school: 'school', degree: 'degree', 'start date': 'schoolStart' },
};

function factOf({ key, label }: AtsField): Fact | null {
  // Только первое место: профиль даёт последнее, о прежних спрашивается.
  const section = /(work|education)History_0_/u.exec(key)?.[1] as 'work' | 'education' | undefined;
  if (!section) return null;
  const name = label.split(':').at(-1)!.replace(/\*/gu, '').trim().toLowerCase();
  return FIELDS[section][name] ?? null;
}

const MONTHS = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ');
const FORMATS: Readonly<Record<string, (year: string, month?: string, day?: string) => unknown>> = {
  YYYY: (year) => year,
  'MM/YYYY': (year, month) => month && `${month}/${year}`,
  'YYYY-MM': (year, month) => month && `${year}-${month}`,
  'MMM YYYY': (year, month) => month && `${MONTHS[Number(month) - 1]} ${year}`,
  'MM/DD/YYYY': (year, month, day) => day && `${month}/${day}/${year}`,
  'DD/MM/YYYY': (year, month, day) => day && `${day}/${month}/${year}`,
  'YYYY-MM-DD': (year, month, day) => day && `${year}-${month}-${day}`,
};

/** Дата так, как её ждёт поле; чего в профиле нет (день, месяц), не придумывается. */
function dated(value: string, { kind, placeholder }: AtsField): string | undefined {
  const parts = /^(\d{4})(?:-(0[1-9]|1[0-2])(?:-(\d{2}))?)?$/u.exec(value);
  const format = kind === 'date' ? 'YYYY-MM-DD' : (placeholder?.trim().toUpperCase() ?? '');
  if (!parts || !Object.hasOwn(FORMATS, format)) return undefined;
  return (FORMATS[format]!(parts[1]!, parts[2], parts[3]) as string | undefined) || undefined;
}

/** Степень из списка — пункт того же уровня, если он один. */
function degreeOption(degree: string, { options }: AtsField): string | undefined {
  const level = levelOf(degree);
  const fitting = level ? options.filter(({ label }) => level.test(label)) : [];
  return fitting.length === 1 ? fitting[0]!.label : undefined;
}

/** Ответ из истории: `null` — поле не про неё, `undefined` — про неё, но ответить нечем. */
export function historyOf(field: AtsField, facts: HistoryFacts): string | null | undefined {
  const fact = factOf(field);
  if (!fact) return null;
  const value = facts[fact];
  if (!value) return undefined;
  if (fact === 'jobStart' || fact === 'schoolStart') return dated(value, field);
  if (field.options.length === 0) return value;
  const same = field.options.find(
    ({ label }) => label.trim().toLowerCase() === value.toLowerCase(),
  );
  return same?.label ?? (fact === 'degree' ? degreeOption(value, field) : undefined);
}
