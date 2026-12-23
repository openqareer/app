import type { LocalizedGuide } from '../../guides/localized';

/** EN, US market. New topic with no Russian pair. Sources opened on 2026-12-17. */
export const EN_GHOST_JOBS: LocalizedGuide = {
  language: 'en',
  kind: 'blog',
  slug: 'ghost-jobs',
  title: 'Ghost Jobs: How to Spot Them Before You Apply',
  description:
    'What ghost jobs are, how to tell if a posting may be one, which warning signs to check and how to stop losing hours on stale listings.',
  h1: 'Ghost jobs: how to spot postings that may lead nowhere',
  crumb: 'Ghost jobs',
  eyebrow: 'Job search',
  lead: 'A ghost job is a posting that is not attached to a real, current hire. You cannot prove it from outside, but you can lower the odds of spending an evening on one.',
  short: {
    text: 'Check the posting date, confirm the role on the employer’s own careers page, look for the same listing reposted for months and notice vague descriptions. None of these proves anything alone. Spend the most effort on roles that pass, and a quick application on the rest.',
    table: {
      caption: 'Signals to weigh together',
      head: ['Signal', 'What to do'],
      rows: [
        ['Old or repeatedly reposted listing', 'Treat as low priority'],
        ['Missing from the employer’s careers page', 'Verify before applying'],
        ['Generic duties, no team or manager', 'Ask the recruiter what the role is for'],
        [
          'Requests for payment, or for bank details or your SSN before an accepted offer',
          'Stop: this is a scam',
        ],
      ],
    },
  },
  publishedAt: '2026-12-17',
  updatedAt: '2026-12-17',
  primaryAction: {
    label: 'See vacancies with their source and observation date',
    href: '/signup',
    note: 'Each vacancy shows the employer, location, source and the date it was observed. This does not confirm that the employer will hire.',
    signedIn: true,
  },
  sections: [
    {
      id: 'how-common',
      title: 'How common are ghost jobs?',
      symptom: 'You have read very different numbers.',
      blocks: [
        {
          kind: 'paragraph',
          text: 'The hiring software company Greenhouse reported in December 2024 that in any given quarter 18–22% of the jobs posted on its platform were classified as ghost jobs. That describes its own customers, not the whole job market, so treat other headline percentages with the same question: whose postings were counted?',
          sourceIds: ['greenhouse'],
        },
      ],
    },
    {
      id: 'why',
      title: 'Why employers leave them up',
      symptom: 'It is hard to imagine why anyone would post a job they will not fill.',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Plausible reasons include collecting candidates for later, a hiring freeze after the post went live, a role already filled internally and simple forgetting. From the outside these look the same.',
        },
      ],
    },
    {
      id: 'checks',
      title: 'A five-minute check before a serious application',
      symptom: 'You tailor your resume and then hear nothing for weeks.',
      blocks: [
        {
          kind: 'checklist',
          title: 'Before you spend time tailoring',
          items: [
            'find the same role on the employer’s own careers page;',
            'note when it was posted and whether it keeps reappearing;',
            'search for recent news about layoffs or a hiring freeze;',
            'check that the description names real tasks and a team;',
            'never pay a fee or buy equipment up front, and do not send bank details or your SSN before you have verified the employer and accepted an offer.',
          ],
        },
      ],
      action: {
        label: 'Find vacancies from company job boards',
        href: '/signup',
        note: 'The service collects vacancies from employers’ applicant tracking boards and open feeds and merges duplicates into one card.',
        signedIn: true,
      },
    },
    {
      id: 'law',
      title: 'Where the law is changing',
      symptom: 'You wonder whether employers must say if a job is real.',
      blocks: [
        {
          kind: 'paragraph',
          text: 'This article covers no US-wide rule. As one example abroad, in Ontario, Canada, employers covered by the rules must state in publicly advertised job postings whether the posting is for an existing vacancy. Other places have different rules or none, so check the official site where the employer hires.',
          sourceIds: ['ontario'],
        },
      ],
    },
    {
      id: 'time',
      title: 'Protect your time',
      symptom: 'Searching has become a second job with no feedback.',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Split your applications: a few carefully tailored ones for roles that pass the check, and quick ones where signals are weak. Log each with its posting date so you notice which sources stay silent.',
        },
      ],
      action: {
        label: 'Track applications in one list',
        href: '/signup',
        note: 'You review and send every application yourself; the service keeps them together with the resume and letter used.',
        signedIn: true,
      },
    },
  ],
  faq: [
    {
      question: 'Are ghost jobs illegal?',
      answer:
        'It depends on where you are and what the posting claims. Some places now require disclosures; many do not regulate this directly. Check the official rules for the employer’s location.',
    },
    {
      question: 'How can I tell if a job is a ghost job?',
      answer:
        'You cannot be certain. Age, reposting, absence from the company site and a vague description together are reason to lower its priority.',
    },
    {
      question: 'Is a ghost job the same as a job scam?',
      answer:
        'No. A ghost job may come from a real company with no current intent to hire. A scam tries to get your money or personal data.',
    },
  ],
  sources: [
    {
      id: 'greenhouse',
      title: 'Ghosting, ghost jobs and bots: Greenhouse 2024 State of Job Hunting report',
      publisher: 'Greenhouse',
      url: 'https://www.greenhouse.com/blog/greenhouse-2024-state-of-job-hunting-report',
      date: '2024-12-10',
    },
    {
      id: 'ontario',
      title: 'Requirements related to publicly advertised job postings',
      publisher: 'Government of Ontario',
      url: 'https://www.ontario.ca/document/your-guide-employment-standards-act-0/requirements-related-publicly-advertised-job',
      date: '2026-12-17',
    },
  ],
  related: ['no-response-to-job-applications', 'how-many-job-applications-does-it-take'],
  queries: ['ghost jobs', 'ghost jobs on linkedin', "how to tell if it's a ghost job"],
};
