import type { LocalizedGuide } from '../../guides/localized';

/**
 * EN, US market. LinkedIn and Indeed did not load from our network on 2026-12-24, so the
 * article makes no claim about them; our how-to pages for them are linked instead.
 */
export const EN_JOB_BOARDS: LocalizedGuide = {
  language: 'en',
  kind: 'blog',
  slug: 'job-boards-beyond-linkedin-and-indeed',
  title: 'LinkedIn and Indeed Alternatives: 7 Job Boards Compared',
  description:
    'Wellfound, USAJOBS, Idealist, Welcome to the Jungle, Remotive, Remote OK and Hacker News Jobs: who each board suits and what OpenQareer adds on top.',
  h1: 'Job boards beyond LinkedIn and Indeed: which one fits',
  crumb: 'Job boards compared',
  eyebrow: 'Comparison',
  lead: 'If your searches on the big boards keep returning the same postings, add one board built for your kind of work. It takes an hour to find out which.',
  short: {
    text: 'Keep your main board and add one that fits your target: Wellfound or Hacker News Jobs for startups, USAJOBS for US federal work, Idealist for nonprofits, Remotive or Remote OK for remote roles, Welcome to the Jungle for tech company profiles. Then check them in one place. Pages checked on December 24, 2026.',
    table: {
      caption: 'Pick one extra board',
      head: ['Your target', 'Board'],
      rows: [
        ['Startups', 'Wellfound, Hacker News Jobs'],
        ['US federal government', 'USAJOBS'],
        ['Nonprofit work', 'Idealist'],
        ['Remote work', 'Remotive, Remote OK'],
        ['Tech companies, culture first', 'Welcome to the Jungle'],
      ],
    },
  },
  publishedAt: '2026-12-24',
  updatedAt: '2026-12-24',
  primaryAction: {
    label: 'See jobs from many sources in one list',
    href: '/signup',
    note: 'The same job from different sources becomes one card with its source and how it matches your resume.',
    signedIn: true,
  },
  sections: [
    {
      id: 'choose',
      title: 'How to pick the second board',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Search your exact job title on each candidate board and look at three things: how many postings are newer than two weeks, whether pay is shown and whether the employer is named. The board that wins on those three is your second board, however famous the others are.',
        },
        {
          kind: 'list',
          ordered: false,
          items: [
            'fewer than five fresh postings in your role means skip it;',
            'no employer name means check the company site before you apply;',
            'remote can still mean remote from certain countries only.',
          ],
        },
      ],
    },
    {
      id: 'table',
      title: 'Seven boards side by side',
      blocks: [
        {
          kind: 'table',
          caption: 'From each board’s own pages, December 24, 2026',
          head: ['Board', 'Built for', 'Worth knowing'],
          rows: [
            ['Wellfound', 'Startups; apply to founders and hiring managers', 'Free to apply'],
            ['USAJOBS', 'US federal government jobs', 'Official US government site'],
            ['Idealist', 'Social impact jobs, internships, volunteering', 'Nonprofit salary data'],
            [
              'Welcome to the Jungle',
              'Tech jobs, with job matching',
              'Company profiles with video',
            ],
            ['Remotive', 'Curated remote jobs', 'Some listings need a paid unlock'],
            ['Remote OK', 'Remote jobs across programming, design, sales', 'Has a premium option'],
            ['Hacker News Jobs', 'Openings at Y Combinator startups', 'A single-page list'],
          ],
        },
        {
          kind: 'paragraph',
          text: 'Wellfound, formerly AngelList Talent, says it is free for candidates to apply, that one profile reaches founders and hiring managers and that salary and equity are shown before you apply.',
          sourceIds: ['wellfound'],
        },
        {
          kind: 'paragraph',
          text: 'USAJOBS is an official website of the United States government. A signed-in account has sections for your jobs, profile, resumes and documents and notifications.',
          sourceIds: ['usajobs'],
        },
        {
          kind: 'paragraph',
          text: 'Idealist connects people who want to do good with jobs, internships and volunteering, and has a nonprofit salary explorer built from crowdsourced pay data.',
          sourceIds: ['idealist'],
        },
        {
          kind: 'paragraph',
          text: 'Welcome to the Jungle focuses on tech jobs, shows company profiles with photos, videos and numbers, recommends roles from your profile and lets recruiters find you.',
          sourceIds: ['wttj'],
        },
        {
          kind: 'paragraph',
          text: 'Remotive says it curates every remote job it publishes and has filters for title and location; some listings sit behind a paid unlock. Remote OK lists remote jobs for developers, designers, sales and more, with a premium option.',
          sourceIds: ['remotive', 'remoteok'],
        },
        {
          kind: 'paragraph',
          text: 'Hacker News Jobs lists openings at Y Combinator startups, a short page that you can read in a few minutes.',
          sourceIds: ['hn'],
        },
      ],
    },
    {
      id: 'stronger',
      title: 'Where the specialist board beats a general one',
      blocks: [
        {
          kind: 'list',
          ordered: false,
          items: [
            'Wellfound shows salary and equity before you apply.',
            'USAJOBS is the official channel for federal openings.',
            'Idealist gathers mission-driven employers you might not find elsewhere.',
            'Welcome to the Jungle lets you read about a company before you write to it.',
          ],
        },
        {
          kind: 'links',
          items: [
            {
              label: 'How to get more out of LinkedIn search',
              href: '/en/blog/linkedin-job-search',
            },
            { label: 'How to cut reposts on Indeed', href: '/en/blog/indeed-job-search' },
          ],
        },
      ],
    },
    {
      id: 'openqareer',
      title: 'What OpenQareer adds',
      blocks: [
        {
          kind: 'paragraph',
          text: 'OpenQareer is not one more board to post a profile on. Its catalog holds over 2 million job openings from company career systems, open feeds and other sources, with repeats merged into one card that shows the source and the date it was seen.',
        },
        {
          kind: 'paragraph',
          text: 'For the jobs in your shortlist it shows how well they match your resume and what is missing. For a role you choose, it drafts a resume, letter and form answers from your facts; you read them, press once and the Mac or Windows app sends the application.',
        },
        {
          kind: 'paragraph',
          text: 'Free covers one role and two tailored applications a month; paid plans are $19, $39 and $79 a month.',
          sourceIds: ['oq'],
        },
      ],
      action: {
        label: 'Compare plans',
        href: '/en/tariffs',
        note: 'Free has no time limit and no card.',
        signedIn: false,
      },
    },
    {
      id: 'week',
      title: 'A one-week trial',
      blocks: [
        {
          kind: 'list',
          ordered: true,
          items: [
            'Keep your main board and add one specialist board.',
            'Save the same search on both and set alerts.',
            'Log where each posting came from before you apply.',
            'After seven days, drop the board that gave you nothing worth applying to.',
          ],
        },
      ],
    },
  ],
  faq: [
    {
      question: 'What are good alternatives to LinkedIn and Indeed?',
      answer:
        'It depends on the work: Wellfound for startups, USAJOBS for federal jobs, Idealist for nonprofits, Remotive or Remote OK for remote roles.',
    },
    {
      question: 'Should I use more than one job board?',
      answer:
        'Use one main board and one specialist board. More than that usually means seeing the same openings twice.',
    },
    {
      question: 'Are job boards free for job seekers?',
      answer:
        'It depends on the board. Wellfound says applying is free for candidates. Remotive and Remote OK offer paid extras, so check what you get before you pay.',
    },
  ],
  sources: [
    {
      id: 'wellfound',
      title: 'About Wellfound',
      publisher: 'Wellfound',
      url: 'https://wellfound.com/about',
      date: '2026-12-24',
    },
    {
      id: 'usajobs',
      title: 'USAJOBS Help Center',
      publisher: 'USAJOBS',
      url: 'https://www.usajobs.gov/help/',
      date: '2026-12-24',
    },
    {
      id: 'idealist',
      title: 'About Idealist',
      publisher: 'Idealist',
      url: 'https://www.idealist.org/en/about',
      date: '2026-12-24',
    },
    {
      id: 'wttj',
      title: 'Welcome to the Jungle',
      publisher: 'Welcome to the Jungle',
      url: 'https://www.welcometothejungle.com/en',
      date: '2026-12-24',
    },
    {
      id: 'remotive',
      title: 'How Remotive works',
      publisher: 'Remotive',
      url: 'https://remotive.com/about',
      date: '2026-12-24',
    },
    {
      id: 'remoteok',
      title: 'Remote OK',
      publisher: 'Remote OK',
      url: 'https://remoteok.com/',
      date: '2026-12-24',
    },
    {
      id: 'hn',
      title: 'Jobs at YC startups',
      publisher: 'Hacker News',
      url: 'https://news.ycombinator.com/jobs',
      date: '2026-12-24',
    },
    {
      id: 'oq',
      title: 'OpenQareer pricing',
      publisher: 'OpenQareer',
      url: 'https://openqareer.com/en/tariffs',
      date: '2026-12-24',
    },
  ],
  related: ['ai-job-search-tools', 'indeed-job-search', 'linkedin-job-search'],
  queries: ['job boards', 'linkedin alternatives job search', 'indeed alternatives'],
};
