import type { CefrLevel } from '../../src/features/resume/resumeTypes';
import type {
  ParsedResume,
  ParsedResumeLanguage,
} from '../../src/features/workspace/resumeParserTypes';
import {
  compactBuilderResume,
  tailSections,
  type BuilderResume,
} from '../../shared/resumeBuilder/model';
import { redactPdnList, scrubPdnDeep } from '../../shared/pdnRedaction';

/**
 * B919: the builder's document is already in fields, so the profile takes them
 * as they are. Read back from text, a German, Spanish or French resume lost its
 * experience and a Portuguese one turned the name into an employer.
 */
export function parsedFromBuilder(input: BuilderResume, rawText: string): ParsedResume {
  const resume = compactBuilderResume(input);
  const title = resume.title.trim() || undefined;
  return {
    fullName: resume.fullName.trim() || undefined,
    targetRole: title,
    headline: title,
    about: aboutText(resume),
    contact: {
      email: resume.email.trim() || undefined,
      phone: resume.phone.trim() || undefined,
      location: resume.city.trim() || undefined,
      links: resume.link?.trim() ? [resume.link.trim()] : [],
    },
    experience: resume.jobs.map((job) => ({
      title: job.role,
      employer: job.company,
      location: job.city.trim() || undefined,
      startDate: isoMonth(job.start),
      endDate: job.current ? undefined : isoMonth(job.end),
      current: job.current,
      responsibilities: [...job.bullets],
      achievements: [],
    })),
    education: resume.education.map((item) => ({
      institution: item.school || item.degree,
      qualification: item.school ? item.degree || undefined : undefined,
      endDate: item.year.trim() || undefined,
    })),
    skills: listItems(resume.skills),
    languages: listItems(resume.languages ?? '').map(languageOf),
    courses: [],
    tests: [],
    recommendations: [],
    rawText,
  };
}

/** B809: passport and bank details leave every field before the profile, the answer or the journal. */
export function scrubBuilderPdn(input: BuilderResume): BuilderResume {
  return scrubPdnDeep({
    ...input,
    results: redactPdnList(input.results),
    jobs: input.jobs.map((job) => ({ ...job, bullets: redactPdnList(job.bullets) })),
    extra: input.extra?.map((section) => {
      const [title = '', ...lines] = redactPdnList([section.title, ...section.lines]);
      return { title, lines };
    }),
  });
}

/** «03.2021» and «03/2021» → «2021-03»; a bare year stays a year. */
function isoMonth(value: string): string | undefined {
  const month = /^(\d{1,2})[./]((?:19|20)\d{2})$/u.exec(value.trim());
  if (month) return `${month[2]}-${month[1].padStart(2, '0')}`;
  return /^(?:19|20)\d{2}$/u.test(value.trim()) ? value.trim() : undefined;
}

/** «Excel (Power Query, VBA), SAP» is two items, not three. */
function listItems(value: string): string[] {
  return value
    .split(/[,;\n](?![^()]*\))/u)
    .map((item) => item.trim())
    .filter(Boolean);
}

function languageOf(item: string): ParsedResumeLanguage {
  const [name = item, level] = item.split(/\s+[—–-]\s+|:\s*/u);
  if (!level) return { name: item };
  const cefr = /^[ABC][12]$/u.exec(level.trim().toUpperCase())?.[0] as CefrLevel | undefined;
  return cefr ? { name, cefr } : { name, sourceLabel: level.trim() };
}

/**
 * The profile has no separate slot for the key results and the other sections
 * of the file, so they follow «about» and nothing the person typed is lost.
 */
function aboutText(resume: BuilderResume): string | undefined {
  const blocks = [
    resume.about?.trim() ?? '',
    resume.results.map((item) => `- ${item}`).join('\n'),
    ...tailSections({ ...resume, skills: '', languages: undefined }).map((section) =>
      [section.title, ...section.lines].join('\n'),
    ),
  ].filter(Boolean);
  return blocks.length ? blocks.join('\n\n') : undefined;
}
