import {
  compactBuilderResume,
  contactLine,
  jobPeriod,
  resumeHeadings,
  tailSections,
  type BuilderResume,
} from './model';

/**
 * Plain resume text in the section order of the strict template. It is what
 * the profile import reads (source «конструктор») and what the keyword check
 * searches, so both see exactly what the file shows.
 */
export function builderResumeText(input: BuilderResume): string {
  const resume = compactBuilderResume(input);
  const titles = resumeHeadings(resume);
  const blocks: string[] = [];
  const head = [resume.fullName, resume.title, contactLine(resume)].filter(Boolean);
  if (head.length) blocks.push(head.join('\n'));
  if (resume.about?.trim()) blocks.push([titles.about, resume.about.trim()].join('\n'));
  if (resume.results.length) {
    blocks.push([titles.results, ...resume.results.map((item) => `- ${item}`)].join('\n'));
  }
  if (resume.jobs.length) {
    const jobs = resume.jobs.map((job) =>
      [
        [job.role, job.company].filter(Boolean).join(', '),
        [job.city, jobPeriod(job, resume.lang)].filter(Boolean).join(' · '),
        ...job.bullets.map((item) => `- ${item}`),
      ]
        .filter(Boolean)
        .join('\n'),
    );
    blocks.push([titles.jobs, ...jobs].join('\n\n'));
  }
  if (resume.education.length) {
    const rows = resume.education.map((item) =>
      [item.school, item.degree, item.year].filter(Boolean).join(', '),
    );
    blocks.push([titles.education, ...rows].join('\n'));
  }
  for (const item of tailSections(resume)) blocks.push([item.title, ...item.lines].join('\n'));
  return blocks.join('\n\n');
}
