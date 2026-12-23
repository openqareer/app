/**
 * B919: a file read only in part never writes over what the person typed. It fills
 * the fields and sections of the draft that are still empty.
 */
import type { BuilderResume } from '../../../../shared/resumeBuilder/model';

const noJobs = (resume: BuilderResume): boolean =>
  resume.jobs.every(
    (job) => !job.company && !job.role && !job.start && !job.bullets.some(Boolean),
  );

/** Whether the draft already has places of work of its own. */
export const hasOwnJobs = (resume: BuilderResume): boolean => !noJobs(resume);

export function fillEmptyFields(draft: BuilderResume, file: BuilderResume): BuilderResume {
  const noStudy = draft.education.every((item) => !item.school && !item.degree);
  return {
    ...draft,
    fullName: draft.fullName || file.fullName,
    title: draft.title || file.title,
    city: draft.city || file.city,
    phone: draft.phone || file.phone,
    email: draft.email || file.email,
    link: draft.link || file.link,
    about: draft.about || file.about,
    skills: draft.skills || file.skills,
    languages: draft.languages || file.languages,
    jobs: noJobs(draft) ? file.jobs : draft.jobs,
    education: noStudy ? file.education : draft.education,
  };
}
