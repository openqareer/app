import {
  INTERVIEW_EVIDENCE,
  INTERVIEW_HUB_PATH,
  interviewProfessionIndexable,
  interviewProfessionPath,
  publishedInterviewProfessions,
} from '../../shared/interviewQuestions';
import type { SitemapUrl } from './sitemapXml';

/** B568: the hub and every reviewed profession; noindex professions stay out. Only the build and the site use it. */
export function interviewSitemapUrls(): SitemapUrl[] {
  const lastmod = INTERVIEW_EVIDENCE.measuredAt;
  return [
    { path: INTERVIEW_HUB_PATH, lastmod },
    ...publishedInterviewProfessions()
      .filter(interviewProfessionIndexable)
      .map((profession) => ({ path: interviewProfessionPath(profession.slug), lastmod })),
  ];
}
