/**
 * B919: places of work and study are read from their own sections. The shared
 * parser lost the title or the company in the layouts Spanish, Portuguese,
 * German and French CVs use.
 */
import {
  EMPTY_JOB,
  RESUME_BULLETS_MAX,
  RESUME_JOBS_MAX,
  type BuilderEducation,
  type BuilderJob,
} from '../../../../shared/resumeBuilder/model';
import { EDUCATION_MARK, JOB_MARK, MARK } from './ownFileLayout';

const PERIOD =
  /^(?:(.+?)\s*·\s*)?((?:\p{L}+\s+)?(?:19|20)\d{2})\s*[—–-]\s*(present|(?:\p{L}+\s+)?(?:19|20)\d{2})$/iu;
const BULLET = /^\s*[-•*–]\s+/u;
const DATE = '(?:\\p{L}+\\s+)?(?:19|20)\\d{2}';
/** «(2015/2017)», on its own line or after the name of a place. */
const BRACKETED = new RegExp(
  `^(.{0,120}?)\\s*\\((${DATE})\\s*[—–/-]\\s*(present|${DATE})\\)$`,
  'iu',
);
const SLASHED_YEARS = /^((?:19|20)\d{2})\s*\/\s*((?:19|20)\d{2})$/u;
const SUFFIX =
  '(?:S\\.\\s?L\\.(?:\\s?U\\.)?|S\\.\\s?A\\.(?:\\s?S\\.)?|SL|SA|SAS|SARL|Ltda\\.?|LTDA|Ltd\\.?|LLC|Inc\\.?|Corp\\.?|GmbH|mbH|AG|KG|SE|S\\/A|plc|PLC)';
const COMPANY = new RegExp(`(?<![\\p{L}])${SUFFIX}(?![\\p{L}])`, 'u');
const SUFFIX_ONLY = new RegExp(`^${SUFFIX}$`, 'u');

interface Place {
  readonly role: string;
  readonly company: string;
  readonly city: string;
}

const place = (role = '', company = '', city = ''): Place => ({ role, company, city });

/** «Acme, Inc.» is one name, not a name and a city. */
function commaParts(value: string): string[] {
  return value.split(/,\s+/u).reduce<string[]>((parts, piece) => {
    if (parts.length && SUFFIX_ONLY.test(piece.trim())) {
      return [...parts.slice(0, -1), `${parts.at(-1)}, ${piece}`];
    }
    return [...parts, piece];
  }, []);
}

const companyIsSecond = (first: string, second: string) =>
  COMPANY.test(second) && !COMPANY.test(first);

/** «Company — Role» or «Role, Company»; one bare name stays without its pair. */
function oneLine(line: string): Place | null {
  const dashed = line.split(/\s+[—–|]\s+/u);
  if (dashed.length === 2) {
    const [first, second] = dashed;
    const [company, role] = companyIsSecond(first, second) ? [second, first] : [first, second];
    const [name, ...city] = commaParts(company);
    return place(role, name, city.join(', '));
  }
  const parts = commaParts(line);
  if (parts.length < 2) return null;
  const marked = parts.findIndex((part) => COMPANY.test(part));
  if (marked === 0) return place(parts[1], parts[0], parts.slice(2).join(', '));
  const at = marked < 0 ? 1 : marked;
  return place(parts.slice(0, at).join(', '), parts[at], parts.slice(at + 1).join(', '));
}

/**
 * «Ingeniero QA» over «Banco Santander, Madrid» is a title and a company with its city, not
 * one line. Only a title that opens a block counts: the line above it is not running text.
 */
function isTitleOverCompany(lines: readonly string[], period: number): boolean {
  const near = lines[period - 1].trim();
  const far = lines[period - 2];
  if (!isHeaderLine(far) || /\s[—–|]\s/u.test(near) || COMPANY.test(near)) return false;
  const title = far.trim();
  const opensBlock = !isHeaderLine(lines[period - 3]);
  return opensBlock && !/[,.;:]|\s[—–|]\s/u.test(title) && title.split(/\s+/u).length <= 6;
}

function marked(line: string): Place | null {
  if (!line.startsWith(JOB_MARK)) return null;
  const [company, city, role] = line.slice(JOB_MARK.length + MARK.length).split(MARK);
  return place(role, company, city);
}

const isHeaderLine = (line: string | undefined): line is string =>
  Boolean(line?.trim()) && !BULLET.test(line!) && !PERIOD.test(line!.trim());

/** Два имени на двух строках: компанию выдаёт её форма, иначе первой стоит должность. */
function pair(first: string, second: string): Place {
  const firstIsCompany = COMPANY.test(first) && !COMPANY.test(second);
  const [role, company] = firstIsCompany ? [second, first] : [first, second];
  const [name, ...city] = commaParts(company);
  return place(role, name, city.join(', '));
}

const alone = (name: string): Place => (COMPANY.test(name) ? place('', name) : place(name));

/** The lines above a period: one line with both names, or «role», «company» on two lines. */
function header(lines: readonly string[], period: number): { start: number; read: Place } {
  const near = lines[period - 1];
  const own = near === undefined ? null : marked(near);
  if (own) return { start: period - 1, read: own };
  if (!isHeaderLine(near)) return { start: period, read: place() };
  const both = isTitleOverCompany(lines, period) ? null : oneLine(near.trim());
  if (both) return { start: period - 1, read: both };
  const far = lines[period - 2];
  if (!isHeaderLine(far)) return { start: period - 1, read: alone(near.trim()) };
  return { start: period - 2, read: pair(far.trim(), near.trim()) };
}

/** A name of a title or a company, as opposed to a line of the description. */
function isNameLine(line: string | undefined): line is string {
  if (!isHeaderLine(line)) return false;
  const text = line.trim();
  return COMPANY.test(text) || (!/[.!?;:]$/u.test(text) && text.split(/\s+/u).length <= 8);
}

/** «Dates / company / title»: the section opens with a period and the names stand under it. */
function headerBelow(lines: readonly string[], period: number): { body: number; read: Place } {
  const first = lines[period + 1];
  if (!isNameLine(first)) return { body: period + 1, read: place() };
  const second = lines[period + 2];
  const [name, ...city] = commaParts(first.trim());
  // «Company Ltd, Berlin» over the title is not «title, company».
  if (COMPANY.test(name) && isNameLine(second) && !oneLine(second.trim())) {
    return { body: period + 3, read: place(second.trim(), name, city.join(', ')) };
  }
  const both = oneLine(first.trim());
  if (both) return { body: period + 2, read: both };
  if (!isNameLine(second)) return { body: period + 2, read: alone(first.trim()) };
  return { body: period + 3, read: pair(first.trim(), second.trim()) };
}

/** Where each place's names are and where its bullets begin and end. */
function places(lines: readonly string[], periods: readonly number[]) {
  if (lines.findIndex((line) => line.trim()) === periods[0]) {
    return periods.map((period, index) => {
      const { body, read } = headerBelow(lines, period);
      return { period, read, body, end: periods[index + 1] ?? lines.length };
    });
  }
  const headers = periods.map((period) => header(lines, period));
  return periods.map((period, index) => ({
    period,
    read: headers[index].read,
    body: period + 1,
    end: headers[index + 1]?.start ?? lines.length,
  }));
}

/** A year without a month stays in the field: the person sees it and can complete it. */
function monthAndYear(value: string, toMonthYear: (value: string) => string): string {
  return /^(?:19|20)\d{2}$/u.test(value) ? value : toMonthYear(value);
}

/** Every way of writing a period becomes a line of its own, «2015 — 2017». */
function periodLines(line: string): string[] {
  const text = line.trim();
  const slashed = SLASHED_YEARS.exec(text);
  if (slashed) return [`${slashed[1]} — ${slashed[2]}`];
  const found = BULLET.test(line) ? null : BRACKETED.exec(text);
  if (!found) return [line];
  const [, name, start, end] = found;
  return [...(name ? [name] : []), `${start} — ${end}`];
}

/** Places of work of an experience section; `null` when no line states a period. */
export function readJobs(
  section: readonly string[],
  toMonthYear: (value: string) => string,
): BuilderJob[] | null {
  const lines = section.flatMap(periodLines);
  const periods = lines.flatMap((line, index) => (PERIOD.test(line.trim()) ? [index] : []));
  if (periods.length === 0) return null;
  return places(lines, periods).slice(0, RESUME_JOBS_MAX).map(({ period, read, body, end: last }) => {
    const [, city, start, end] = PERIOD.exec(lines[period].trim())!;
    const current = end.toLowerCase() === 'present';
    const bullets = lines
      .slice(body, last)
      .map((line) => line.replace(BULLET, '').trim())
      .filter(Boolean)
      .slice(0, RESUME_BULLETS_MAX);
    return {
      ...EMPTY_JOB,
      role: read.role.slice(0, 160),
      company: read.company.slice(0, 160),
      city: (read.city || city || '').slice(0, 80),
      start: monthAndYear(start, toMonthYear),
      end: current ? '' : monthAndYear(end, toMonthYear),
      current,
      bullets,
    };
  });
}

function study(line: string): BuilderEducation | null {
  if (line.startsWith(EDUCATION_MARK)) {
    const [school, year, degree] = line.slice(EDUCATION_MARK.length + MARK.length).split(MARK);
    return { school, degree, year };
  }
  const row = /^(.+?), (?:(.+), )?((?:19|20)\d{2})$/u.exec(line);
  return row ? { school: row[1], degree: row[2] ?? '', year: row[3] } : null;
}

/**
 * The contact line of our files, «City · phone · email · link». The shared parser cut a German
 * phone number short and did not find a city outside Russia.
 */
export function readContacts(
  lines: readonly string[],
): Partial<Record<'city' | 'phone' | 'email' | 'link', string>> {
  const parts = lines.find((line) => line.includes(' · ') && /@|\d{6}/u.test(line))?.split(' · ');
  if (!parts) return {};
  const email = parts.find((part) => part.includes('@'));
  const phone = parts.find((part) => /^\+?[\d\s()-]{7,}$/u.test(part.trim()));
  const link = parts.find((part) => /^\S+\.\S+\/\S*$/u.test(part.trim()));
  const city = parts.find((part) => part !== email && part !== phone && part !== link);
  return {
    ...(city ? { city: city.trim().slice(0, 80) } : {}),
    ...(phone ? { phone: phone.trim().slice(0, 40) } : {}),
    ...(email ? { email: email.trim().slice(0, 120) } : {}),
    ...(link ? { link: link.trim().slice(0, 300) } : {}),
  };
}

/** A period written in a way not read here, «2015 to 2019 (4 years)». */
const RANGE = /(?:19|20)\d{2}\s*(?:—|–|-|\bto\b)\s*(?:\p{L}+\s+)?(?:(?:19|20)\d{2}|present)/iu;

const unreadPeriod = (line: string): boolean =>
  !BULLET.test(line) && line.length <= 80 && !PERIOD.test(line.trim()) && RANGE.test(line);

/** A company told by its form, «Ltd», «GmbH», «S.L.», so the two names are not swapped. */
const allNameCompany = (jobs: readonly BuilderJob[]) =>
  jobs.every((job) => job.role && COMPANY.test(job.company));

/**
 * False when two places may have run into one, or when the names stand under the
 * dates and nothing tells which one is the company: the person has to check.
 */
export function readsSurely(section: readonly string[], jobs: readonly BuilderJob[]): boolean {
  const lines = section.flatMap(periodLines);
  if (lines.some(unreadPeriod)) return false;
  const datesFirst = PERIOD.test(lines.find((line) => line.trim())?.trim() ?? '');
  return !datesFirst || allNameCompany(jobs);
}

/** The shared parser is left only when every place is certain here. */
export const readsWithCompanies = (
  section: readonly string[],
  jobs: readonly BuilderJob[],
): boolean => allNameCompany(jobs) && readsSurely(section, jobs);

/** Study rows, only when every line of the section is one; otherwise the parser reads them. */
export function readEducation(lines: readonly string[]): BuilderEducation[] | null {
  const rows = lines.map((line) => line.trim()).filter(Boolean);
  const read = rows.map(study);
  return rows.length && read.every(Boolean) ? (read as BuilderEducation[]).slice(0, 6) : null;
}
