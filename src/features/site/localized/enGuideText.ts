import { relatedArticle } from './related';
import { guideSignupHref, type GuideText } from '../guideText';

const MONTH_DAY_YEAR = new Intl.DateTimeFormat('en-US', {
  month: 'long',
  day: 'numeric',
  year: 'numeric',
  timeZone: 'UTC',
});

/** B874: подписи шаблона статьи на английском. */
export const EN_GUIDE_TEXT: GuideText = {
  source: 'Source',
  why: 'Why it works',
  weak: 'Weak',
  strong: 'Stronger',
  whatWeDo: 'What OpenQareer does',
  signedInOnly: 'After sign-in',
  symptomCause: 'How to tell this is the cause',
  symptomWhen: 'When this applies to you',
  breadcrumbs: 'Breadcrumb',
  home: 'Home',
  homeHref: '/en',
  signupHref: guideSignupHref('en'),
  finalTitle: 'Start with a resume that answers the vacancy',
  finalText: 'Free has no time limit: role recommendations, vacancy matching and tailored resumes.',
  finalAction: 'Start free',
  faq: 'Questions and answers',
  sources: 'Sources',
  short: 'In short',
  updated: 'Updated',
  contents: 'Contents',
  contentsLabel: 'Article contents',
  readAlso: 'Read next',
  hubEyebrow: 'Job search',
  authorName: 'Alexey Denisov',
  authorTitle: 'CEO, OpenQareer',
  authorNote: 'Responsible for what OpenQareer writes to candidates.',
  formatDate: (iso) => MONTH_DAY_YEAR.format(new Date(`${iso}T00:00:00Z`)),
  related: relatedArticle('en', 'Article'),
};
