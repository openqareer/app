import type { ResumeExperienceInput } from './resumeDraft';

function norm(value: string | undefined): string {
  return (value ?? '').trim().toLowerCase().replace(/\s+/gu, ' ');
}

/**
 * Before B845 a «Title — Company, City» line was read back to front, so a place saved then has its
 * title as the employer. Its title holds «Company, City» (the rules alone) or the title once more
 * (the model's employer was refused). It is the same place and keeps its id and answers.
 */
export function savedBackToFront(
  saved: ResumeExperienceInput,
  role: ResumeExperienceInput,
): boolean {
  const title = norm(role.title);
  const employer = norm(role.employer);
  if (!title || !employer || norm(saved.employer) !== title) return false;
  const savedTitle = norm(saved.title);
  if (savedTitle === employer || savedTitle.startsWith(`${employer},`)) return true;
  return savedTitle === title && norm(saved.startDate) === norm(role.startDate);
}
