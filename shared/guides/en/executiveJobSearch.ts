import type { LocalizedGuide } from '../localized';

/** EN, US and UK market. */
export const EN_GUIDE_EXECUTIVE: LocalizedGuide = {
  language: 'en',
  kind: 'guides',
  slug: 'executive-job-search',
  title: 'Executive Job Search: A Plan for Senior Leaders',
  description:
    'Run an executive job search with a clear target: position your record, work recruiters and your network, prepare for board-level interviews and terms.',
  h1: 'Executive job search: how senior leaders land the next role',
  crumb: 'Executive search',
  eyebrow: 'For leaders',
  lead: 'At director and executive level, an application form is only one way in. Recruiters, former colleagues and board contacts need to know what you are for before a role opens.',
  short: {
    text: 'Define the role, company stage and problem you want. Rewrite your resume around business results. Then work four channels in parallel: your network, executive recruiters, direct approaches to target companies and published openings. Track every conversation and agree terms in writing.',
    table: {
      caption: 'Four channels',
      head: ['Channel', 'What to do'],
      rows: [
        ['Network', 'Ask for advice and introductions'],
        ['Executive recruiters', 'Send a one-page profile and your target'],
        ['Target companies', 'Write to the person who owns the problem'],
        ['Published openings', 'Apply with a tailored resume'],
      ],
    },
  },
  publishedAt: '2026-12-30',
  updatedAt: '2026-12-30',
  primaryAction: {
    label: 'See roles that match your record',
    href: '/signup',
    note: 'The service collects vacancies from company job boards, open feeds and LinkedIn, merges duplicates and scores each against your resume.',
    signedIn: true,
  },
  sections: [
    {
      id: 'target',
      title: 'Decide what you are for',
      blocks: [
        {
          kind: 'paragraph',
          text: '“Open to leadership roles” gives no one anything to pass on. Name the title, the stage of company, the sector and the problem: scaling a sales team, turning around margins, preparing for a sale, building a platform group.',
        },
        {
          kind: 'compare',
          weak: 'Experienced executive seeking new challenges.',
          strong:
            'COO for a B2B software company of 100 to 500 people that needs delivery to keep up with sales.',
        },
      ],
    },
    {
      id: 'record',
      title: 'Present a record of decisions',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Senior resumes are read for scope and judgement. For each role give the size of the business you ran and two or three decisions with their outcome.',
        },
        {
          kind: 'checklist',
          title: 'For each recent role',
          items: [
            'Revenue, budget or portfolio you were accountable for.',
            'Team size and layers you managed.',
            'Who you reported to, including the board.',
            'The situation you found and what you changed.',
            'Figures you are free to disclose. Round or describe the rest.',
          ],
        },
        {
          kind: 'links',
          items: [
            { label: 'Resume summary examples', href: '/en/blog/resume-summary-examples' },
            { label: 'One page or two?', href: '/en/blog/one-page-or-two-page-resume' },
          ],
        },
      ],
      action: {
        label: 'Work through your results with the coach',
        href: '/signup',
        note: 'The coach asks about your work and helps you find examples with outcomes. The free plan includes three conversations a month.',
        signedIn: true,
      },
    },
    {
      id: 'channels',
      title: 'Reach the people who fill the roles',
      blocks: [
        {
          kind: 'list',
          ordered: true,
          items: [
            'List 20 to 30 former colleagues, investors, advisers and clients. Ask each for a view on your target, then for one introduction.',
            'Pick a few recruiters who place people at your level in your sector. Retained firms work for the employer, so make yourself easy to brief on.',
            'Choose target companies and watch for signals: funding, a new chief executive, expansion, a departure.',
            'Check published openings too. They show what employers are asking for now.',
          ],
        },
        {
          kind: 'links',
          items: [
            { label: 'The hidden job market', href: '/en/blog/hidden-job-market' },
            { label: 'Informational interviews', href: '/en/blog/informational-interviews' },
          ],
        },
      ],
    },
    {
      id: 'interviews',
      title: 'Interviews, references and terms',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Bring a view of the company’s problem and the first questions you would investigate. Prepare accounts of a hard people decision, a disagreement with a board or owner, and a plan that failed.',
        },
        {
          kind: 'paragraph',
          text: 'Before accepting, read the whole package: base, bonus conditions, equity and vesting, notice, severance and any restrictive covenants. Have an employment lawyer read the contract.',
        },
        {
          kind: 'links',
          items: [
            { label: 'Job references', href: '/en/blog/job-references' },
            { label: 'Negotiating an offer', href: '/en/blog/how-to-negotiate-a-job-offer' },
          ],
        },
      ],
    },
  ],
  faq: [
    {
      question: 'How do I search without my employer finding out?',
      answer:
        'Use personal email and devices, tell contacts the search is confidential, and ask recruiters to get your consent before naming you.',
    },
    {
      question: 'Should an executive resume be longer than two pages?',
      answer:
        'Two pages are enough for most leaders. Put board roles and publications in a short closing section.',
    },
    {
      question: 'Do executives need a cover letter?',
      answer:
        'A short note helps: the problem you see, your closest example and a request to talk.',
    },
    {
      question: 'Should I pay a recruiter?',
      answer:
        'Search firms are normally paid by the hiring company. Career coaching is a separate service that you buy yourself.',
    },
  ],
  sources: [],
  related: ['hidden-job-market', 'how-to-negotiate-a-job-offer', 'informational-interviews'],
  queries: ['executive job search', 'job search for senior executives', 'director level job search'],
};
