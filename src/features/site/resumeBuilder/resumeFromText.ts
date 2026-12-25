import { parseResumeContent } from '../../workspace/resumeParser';
import type { ParsedResume } from '../../workspace/resumeParserTypes';
import { isRussianResume, isSectionHeading, readForeignResume } from './foreignResumeText';
import { monthYear } from '../../../../shared/resumeBuilder/monthYear';
import {
  EMPTY_BUILDER_RESUME,
  EMPTY_EDUCATION,
  EMPTY_JOB,
  RESUME_BULLETS_MAX,
  RESUME_JOBS_MAX,
  type BuilderResume,
} from '../../../../shared/resumeBuilder/model';

function yearOf(value?: string): string {
  return /(19|20)\d{2}/u.exec(value ?? '')?.[0] ?? '';
}

/** What the browser read from the visitor's file, laid into the builder's fields. */
export function builderFromParsed(parsed: ParsedResume): BuilderResume {
  const jobs = parsed.experience.slice(0, 15).map((job) => ({
    ...EMPTY_JOB,
    company: job.employer,
    city: job.location ?? '',
    role: job.title,
    start: monthYear(job.startDate),
    end: job.current ? '' : monthYear(job.endDate),
    current: job.current,
    bullets: [...job.achievements, ...job.responsibilities].slice(0, 12),
  }));
  const education = parsed.education.slice(0, 6).map((item) => ({
    ...EMPTY_EDUCATION,
    school: item.institution,
    degree: item.qualification ?? '',
    year: yearOf(item.endDate ?? item.startDate),
  }));
  return {
    ...EMPTY_BUILDER_RESUME,
    fullName: parsed.fullName ?? '',
    title: parsed.targetRole ?? parsed.headline ?? '',
    city: parsed.contact.location ?? '',
    phone: parsed.contact.phone ?? '',
    email: parsed.contact.email ?? '',
    jobs: jobs.length ? jobs : EMPTY_BUILDER_RESUME.jobs,
    education: education.length ? education : EMPTY_BUILDER_RESUME.education,
    skills: parsed.skills.join(', '),
  };
}

/** Первая строка вида «Lucía García»: общий разбор имён с диакритикой не узнаёт. */
const NAME_LINE = /^\p{Lu}[\p{L}'’-]+(?: \p{Lu}[\p{L}'’.-]*){1,3}$/u;

function headLines(text: string): string[] {
  const lines = text.split('\n').map((line) => line.replace(/^#+\s*|<!--.*?-->/gu, '').trim());
  return lines.filter(Boolean).slice(0, 2);
}

const firstLine = (text: string): string => headLines(text)[0] ?? '';

/** The line under the name is the title, unless it is the contact line. */
function headline(text: string): string {
  const line = headLines(text)[1] ?? '';
  const isTitle = !/[@·\d:]/u.test(line) && line !== line.toUpperCase() && line.split(' ').length <= 8;
  return isTitle ? line : '';
}

/** A template prints the name in capitals; the field holds it as a person writes it. */
function personName(name: string): string {
  if (name !== name.toUpperCase()) return name;
  return name.replace(/\p{L}+/gu, (word) => word[0] + word.slice(1).toLowerCase());
}

/** What the file says, and whether it is complete enough to replace a draft. */
export interface FileResume {
  readonly resume: BuilderResume;
  readonly usable: boolean;
  /** An experience section was there but its places were not fully read. */
  readonly partial?: boolean;
}

/** With no place fully read, the section's lines go into one place for the person to sort out. */
function withFileLines(resume: BuilderResume, lines: readonly string[]): BuilderResume {
  if (resume.jobs.some((job) => job.role.trim() && job.company.trim())) return resume;
  // A long section goes on into further places, so that no line of the file is dropped.
  const count = Math.min(Math.ceil(lines.length / RESUME_BULLETS_MAX), RESUME_JOBS_MAX);
  const jobs = Array.from({ length: count }, (_, index) => ({
    ...EMPTY_JOB,
    bullets: lines.slice(index * RESUME_BULLETS_MAX, (index + 1) * RESUME_BULLETS_MAX),
  }));
  return { ...resume, jobs };
}

/**
 * With an experience section every place needs a title and a company: half-read places
 * would wipe what the person typed. Without one, any work or study is enough.
 */
function isUsable(resume: BuilderResume, hasExperience: boolean): boolean {
  // The parser may add a place with nothing in it; it is not a half-read one.
  const places = resume.jobs.filter(
    (job) => job.role || job.company || job.start || job.bullets.some(Boolean),
  );
  if (hasExperience) {
    return places.length > 0 && places.every((job) => job.role.trim() && job.company.trim());
  }
  return (
    resume.jobs.some((job) => job.company.trim() || job.role.trim()) ||
    resume.education.some((entry) => entry.school.trim())
  );
}

/** Text of a CV in any of the site's languages, laid into the builder's fields. */
export function resumeFromText(text: string): FileResume {
  const {
    text: rest,
    hasExperience,
    experienceLines,
    unsure,
    ...sections
  } = readForeignResume(text);
  const parsed = builderFromParsed(parseResumeContent(rest));
  const found = Object.fromEntries(Object.entries(sections).filter(([, value]) => value));
  const first = firstLine(text);
  // The first line stands in for the name only outside Russian CVs.
  const fullName = isRussianResume(text)
    ? parsed.fullName
    : personName(parsed.fullName || (NAME_LINE.test(first) ? first : ''));
  const stated = parsed.title || (isRussianResume(text) ? '' : headline(text));
  // A section that follows the name at once is not the title.
  const title = isSectionHeading(stated) ? '' : stated;
  const resume: BuilderResume = { ...parsed, ...found, fullName, title };
  const usable = !unsure && isUsable(resume, hasExperience);
  if (usable || !experienceLines?.length) return { resume, usable };
  return { resume: withFileLines(resume, experienceLines), usable, partial: true };
}

export function builderFromText(text: string): BuilderResume {
  return resumeFromText(text).resume;
}
