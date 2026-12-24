import type { LocalizedGuide } from '../../guides/localized';

/** EN, US market. Vendor pages opened on 2026-12-24. Jobscan was behind a bot check: omitted. */
export const EN_AI_JOB_SEARCH_TOOLS: LocalizedGuide = {
  language: 'en',
  kind: 'blog',
  slug: 'ai-job-search-tools',
  title: 'AI Job Search Tools Compared: What Each One Does',
  description:
    'Teal, Huntr, Rezi, Simplify, LazyApply and OpenQareer side by side: what each does, what you can use free, listed prices and when another tool is stronger.',
  h1: 'AI job search tools compared: which one for which job',
  crumb: 'AI job search tools',
  eyebrow: 'Comparison',
  lead: 'Every tool says it uses AI to get you hired, and they do very different things. Pick by the step where your search stalls, not by the longest feature list.',
  short: {
    text: 'For a resume builder, Rezi is free to build and download. For tracking applications, look at Huntr or Teal. For filling forms faster, Simplify Copilot is a free browser extension. To have applications sent for you, LazyApply advertises that. To find vacancies from many sources, see how well each matches your resume and apply after review, use OpenQareer. Checked on December 24, 2026.',
    table: {
      caption: 'Which tool for which step',
      head: ['If you need', 'Start with'],
      rows: [
        ['A resume builder', 'Rezi'],
        ['A tracker for applications', 'Huntr or Teal'],
        ['Autofill on application forms', 'Simplify Copilot'],
        ['Automatic applying', 'LazyApply'],
        ['Matching across sources and reviewed one-click apply', 'OpenQareer'],
      ],
    },
  },
  publishedAt: '2026-12-24',
  updatedAt: '2026-12-24',
  primaryAction: {
    label: 'See how vacancies match your resume',
    href: '/signup',
    note: 'Free: matching for one role with a fit percentage and two tailored resumes with cover letters a month.',
    signedIn: true,
  },
  sections: [
    {
      id: 'choose',
      title: 'Start from the step that fails',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Count your last 20 applications. If few got a reply, the resume or your choice of openings is the problem, and a tool that sends more will multiply it. If you cannot remember where you applied, you need a tracker. If you run out of evenings, you need faster forms or automation.',
        },
        {
          kind: 'checklist',
          title: 'Before you pay for any tool',
          items: [
            'can you use the free part on a real vacancy first;',
            'do you see the resume and letter before they are sent;',
            'does the price renew by itself;',
            'does it invent skills you do not have.',
          ],
        },
      ],
    },
    {
      id: 'table',
      title: 'Features and prices side by side',
      blocks: [
        {
          kind: 'table',
          caption: 'From each vendor’s own pages, December 24, 2026',
          head: ['Tool', 'Main job', 'Price'],
          rows: [
            ['Teal', 'Resume builder, job tracker, match score', 'See Teal’s pricing page'],
            ['Huntr', 'Tracker, tailored resumes, form filling', 'Free plan; $40 a month'],
            ['Rezi', 'AI resume builder', 'Free build; $29 a month or $149 once'],
            ['Simplify', 'Autofill extension and tracker', 'Copilot is free'],
            ['LazyApply', 'Automatic applying, US and Canada', 'See LazyApply’s site'],
            [
              'OpenQareer',
              'Matching, tailored letter, one-click apply',
              'Free: 2 applications a month; from $19',
            ],
          ],
        },
        {
          kind: 'paragraph',
          text: 'Teal describes tools for resume building, a job tracker, a resume and job description match score, an ATS resume checker, cover letters, interview practice, salary negotiation and a tech job board.',
          sourceIds: ['teal'],
        },
        {
          kind: 'paragraph',
          text: 'Huntr says it organizes your search, creates tailored resumes and cover letters with AI and fills out applications in one click. It lists a free plan and Huntr Pro at $40 a month billed monthly or $30 a month billed quarterly.',
          sourceIds: ['huntr', 'huntr-price'],
        },
        {
          kind: 'paragraph',
          text: 'Rezi says you can build, edit, save and download a resume free with no watermark and no card. Pro is $29 a month and Lifetime is $149 once.',
          sourceIds: ['rezi'],
        },
        {
          kind: 'paragraph',
          text: 'Simplify calls Copilot a free browser extension: autofill on more than 100 job boards and application portals, including Workday, Greenhouse and Lever, plus a tracker and basic resume builder. Submitting for you is part of a separate product, Autopilot.',
          sourceIds: ['simplify'],
        },
        {
          kind: 'paragraph',
          text: 'LazyApply says it automatically applies to suitable jobs on platforms such as LinkedIn and Indeed, for the US and Canada.',
          sourceIds: ['lazyapply'],
        },
      ],
    },
    {
      id: 'stronger',
      title: 'Where the others are stronger',
      blocks: [
        {
          kind: 'list',
          ordered: false,
          items: [
            'Rezi gives a full free resume download. If a resume is all you need, start there.',
            'Huntr and Teal are built around tracking: a board of where you applied and what happens next.',
            'Simplify fills forms inside your own browser across many application systems, at no cost.',
            'LazyApply sends applications without a click for each one. With OpenQareer you read the materials first, then send with one press.',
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
          text: 'OpenQareer starts before the resume. It keeps over 2 million vacancies from company career systems, open feeds and other sources, merges repeats into one card and shows how well the vacancies in your shortlist match your resume and what is missing.',
        },
        {
          kind: 'paragraph',
          text: 'It drafts a tailored resume, a cover letter and form answers only from facts in your experience. You review them, press once and the Mac or Windows app sends the application. It also maps a route to people inside a company and runs interview practice using the STAR method.',
        },
        {
          kind: 'paragraph',
          text: 'Free covers one role and two tailored applications a month. Standard is $19 a month with 30 resumes and letters for up to three roles, Pro is $39 with 150 and all roles, Max is $79 without a limit.',
          sourceIds: ['oq'],
        },
      ],
      action: {
        label: 'Compare plans',
        href: '/en/tariffs',
        note: 'Free has no time limit and no card. Paid plans are monthly.',
        signedIn: false,
      },
    },
    {
      id: 'routine',
      title: 'A way to test two tools in a week',
      blocks: [
        {
          kind: 'list',
          ordered: true,
          items: [
            'Choose one target role and one resume.',
            'Pick five real vacancies and run them through both tools.',
            'Read every generated line and delete what is not true.',
            'Count the minutes it took and keep the tool that cost you fewer.',
          ],
        },
      ],
    },
  ],
  faq: [
    {
      question: 'Which AI job search tool is free?',
      answer:
        'Several have free parts: Rezi lets you build and download a resume, Simplify Copilot is a free extension, Huntr has a free plan and OpenQareer gives two tailored applications a month.',
    },
    {
      question: 'Can AI apply to jobs for me?',
      answer:
        'Some tools advertise it, LazyApply among them. Check what gets sent under your name, because employers read the answers.',
    },
    {
      question: 'Will an AI resume pass applicant tracking systems?',
      answer:
        'No tool can promise that. Use a plain layout, the words the posting uses where they are true for you, and read the result yourself.',
    },
  ],
  sources: [
    {
      id: 'teal',
      title: 'Teal+ Pricing',
      publisher: 'Teal',
      url: 'https://www.tealhq.com/pricing',
      date: '2026-12-24',
    },
    {
      id: 'huntr',
      title: 'Huntr: job application tracker and AI resume builder',
      publisher: 'Huntr',
      url: 'https://huntr.co/',
      date: '2026-12-24',
    },
    {
      id: 'huntr-price',
      title: 'Huntr pricing',
      publisher: 'Huntr',
      url: 'https://huntr.co/pricing',
      date: '2026-12-24',
    },
    {
      id: 'rezi',
      title: 'Rezi pricing',
      publisher: 'Rezi',
      url: 'https://www.rezi.ai/pricing',
      date: '2026-12-24',
    },
    {
      id: 'simplify',
      title: 'Simplify Copilot',
      publisher: 'Simplify',
      url: 'https://simplify.jobs/copilot',
      date: '2026-12-24',
    },
    {
      id: 'lazyapply',
      title: 'LazyApply',
      publisher: 'LazyApply',
      url: 'https://lazyapply.com/pricing',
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
  related: [
    'ai-to-write-a-resume',
    'job-search-spreadsheet',
    'job-boards-beyond-linkedin-and-indeed',
  ],
  queries: ['ai job search tools', 'best ai tools for job search', 'ai job application tool'],
};
