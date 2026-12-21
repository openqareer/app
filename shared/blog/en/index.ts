import type { LocalizedGuide } from '../../guides/localized';
import { EN_ATS_RESUME_CHECK } from './atsResumeCheck';
import { EN_FOLLOW_UP_EMAIL } from './followUpEmail';
import { EN_GAP_IN_RESUME } from './gapInResume';
import { EN_GHOST_JOBS } from './ghostJobs';
import { EN_HOW_MANY_APPLICATIONS } from './howManyApplications';
import { EN_LAID_OFF } from './laidOff';
import { EN_LINKEDIN_JOB_SEARCH } from './linkedinJobSearch';
import { EN_NO_RESPONSE_TO_APPLICATIONS } from './noResponseToApplications';
import { EN_OVERQUALIFIED } from './overqualified';
import { EN_REMOTE_JOB_SCAMS } from './remoteJobScams';
import { EN_TAILOR_RESUME } from './tailorResume';

/** B885: English articles. Served with noindex until the language is open. */
export const EN_POSTS: readonly LocalizedGuide[] = [
  EN_NO_RESPONSE_TO_APPLICATIONS,
  EN_GAP_IN_RESUME,
  EN_ATS_RESUME_CHECK,
  EN_GHOST_JOBS,
  EN_HOW_MANY_APPLICATIONS,
  EN_TAILOR_RESUME,
  EN_LAID_OFF,
  EN_LINKEDIN_JOB_SEARCH,
  EN_REMOTE_JOB_SCAMS,
  EN_FOLLOW_UP_EMAIL,
  EN_OVERQUALIFIED,
];
