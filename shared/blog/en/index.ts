import type { LocalizedGuide } from '../../guides/localized';
import { EN_ATS_RESUME_CHECK } from './atsResumeCheck';
import { EN_GAP_IN_RESUME } from './gapInResume';
import { EN_GHOST_JOBS } from './ghostJobs';
import { EN_HOW_MANY_APPLICATIONS } from './howManyApplications';
import { EN_NO_RESPONSE_TO_APPLICATIONS } from './noResponseToApplications';

/** B885: English articles. Served with noindex until the language is open. */
export const EN_POSTS: readonly LocalizedGuide[] = [
  EN_NO_RESPONSE_TO_APPLICATIONS,
  EN_GAP_IN_RESUME,
  EN_ATS_RESUME_CHECK,
  EN_GHOST_JOBS,
  EN_HOW_MANY_APPLICATIONS,
];
