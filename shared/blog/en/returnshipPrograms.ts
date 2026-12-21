import type { LocalizedGuide } from '../../guides/localized';

/** EN, US market. New topic. Program pages opened on 2026-12-21; dates expire on 2027-02-28, refresh then. */
export const EN_RETURNSHIP_PROGRAMS: LocalizedGuide = {
  language: 'en',
  kind: 'blog',
  slug: 'returnship-programs',
  title: 'Returnship Programs: How to Come Back After a Break',
  description:
    'What returnship programs are, which big US employers list 2027 dates, who qualifies, how to apply after a career break and what to do if you do not fit.',
  h1: 'Returnship programs: how to come back after a career break',
  crumb: 'Returnship programs',
  eyebrow: 'Career break',
  lead: 'A returnship is a paid trial of three or four months for people who have been away from work. The gap that other employers ask about is the entry requirement here.',
  short: {
    text: 'Returnships are paid programs, usually 12 to 16 weeks, for experienced people who have been out of work for a while, most often two years or more. Some participants are offered a permanent job at the end, and nobody is guaranteed one. As of December 21, 2026, JPMorganChase is taking applications until February 28, Goldman Sachs has 2027 openings you can apply to in New York and Dallas, and Morgan Stanley has closed for this cycle. For more, search Path Forward’s free directory of US programs.',
    table: {
      caption: 'Three programs, checked on company pages on December 21, 2026',
      head: ['Program', 'Length and break', '2027 status'],
      rows: [
        [
          'JPMorganChase ReEntry',
          '15 weeks, paid; two years or more away',
          'Open November 16 to February 28; runs April to July',
        ],
        [
          'Goldman Sachs Returnship, Americas',
          '12 weeks, paid; two years or more away as of November 1, 2026, five years or more of experience',
          'Openings with an Apply button in New York and Dallas; no deadline shown',
        ],
        [
          'Morgan Stanley Return to Work',
          'About 16 weeks; two years or more away',
          'Closed October 9 for most cities; starts January 18',
        ],
      ],
    },
  },
  publishedAt: '2026-12-21',
  updatedAt: '2026-12-21',
  primaryAction: {
    label: 'See what your experience still qualifies you for',
    href: '/signup',
    note: 'The service reads your resume, breaks included, and shows which roles it supports today and which skills are missing. It has no list of returnships.',
    signedIn: true,
  },
  sections: [
    {
      id: 'find',
      title: 'Where to find programs',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Path Forward, a US nonprofit, keeps a directory of returnships that it says is updated weekly. You can filter it by location and by whether the job is technical. iRelaunch is another long-running site in this field.',
          sourceIds: ['pf', 'irl'],
        },
        {
          kind: 'paragraph',
          text: 'Check the job listings as well as the program page, because the two can disagree. On December 21, 2026, the Goldman Sachs program page said that 2027 applications were not open yet and asked for three years of experience. Its job site had 2027 returnship openings with an Apply button, among them Controllers in New York and Compliance and Risk in Dallas, and those ask for at least five years. Go by the listing. None of the three shows a deadline, so apply early.',
          sourceIds: ['gsny', 'gsdc', 'gsdr', 'gs'],
        },
        {
          kind: 'paragraph',
          text: 'Then search on your own: “returnship”, “return to work program” or “relaunch” plus a company name. Read the date on whatever you find. Lists of “top returnships” are often two years old, and programs get paused without notice.',
        },
        {
          kind: 'paragraph',
          text: 'Large banks and technology companies run most of the well-known ones, and most start once or twice a year. If you miss a window, put the next one in your calendar: Morgan Stanley’s opened on September 15 and closed less than four weeks later.',
          sourceIds: ['ms'],
        },
      ],
    },
    {
      id: 'apply',
      title: 'How to apply',
      blocks: [
        {
          kind: 'list',
          ordered: true,
          items: [
            'Check the break requirement and the date it is counted from. Goldman Sachs counts two years as of November 1, 2026; Morgan Stanley counts to the program’s start in January.',
            'Put the break on your resume as an entry with dates. These readers are looking for it.',
            'Bring one skill up to date and show it: a course with a project, a certificate, a volunteer role.',
            'Call two former colleagues before you apply. You will need them as references.',
            'Prepare an answer to “Why now?” in under a minute.',
          ],
        },
        {
          kind: 'example',
          title: 'The break on a resume',
          text: 'Career break, family care, 2022 to 2026\nTreasurer of a 300-family school association: $140,000 budget, moved the books to QuickBooks. Completed an advanced Excel and Power BI course, October 2026.',
          why: 'An invented example. It has dates, one responsibility with a number and one recent skill. Nobody needs the family details.',
        },
        {
          kind: 'compare',
          weak: 'I took some time off but I am a fast learner and eager to get back out there.',
          strong:
            'I ran month-end reporting for six years, took four years for family, and rebuilt my Excel and Power BI skills this fall. I am ready to work full time from April.',
        },
      ],
      action: {
        label: 'Update your resume for the return',
        href: '/signup',
        note: 'The coach asks about your experience and helps you put it into words. The free plan includes three conversations.',
        signedIn: true,
      },
    },
    {
      id: 'ask',
      title: 'What to ask before you accept',
      blocks: [
        {
          kind: 'checklist',
          title: 'Questions for the program team',
          items: [
            'how many people from the last group were hired, and into which jobs;',
            'what is the pay, and what would the permanent salary be;',
            'does health coverage start during the program;',
            'will I have a manager and a project of my own from the first week;',
            'who decides at the end, and when.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'JPMorganChase describes its goal as placing people who do well into full-time positions. That is a goal and not a promise, so keep a second plan going while you are there.',
          sourceIds: ['jpm'],
        },
        {
          kind: 'paragraph',
          text: 'Some programs place people a level below where they left. That can be a fair trade after six years away. It is a poor one after two, if you can get a regular job at your old level.',
        },
      ],
    },
    {
      id: 'without',
      title: 'If you don’t qualify, or don’t get in',
      blocks: [
        {
          kind: 'paragraph',
          text: 'There are far more people coming back than places. Treat a returnship as one application among many. These routes work without a program:',
        },
        {
          kind: 'list',
          ordered: false,
          items: [
            'a former employer, where people already know your work;',
            'contract or part-time work for three months, which puts a current date at the top of your resume;',
            'smaller companies in your old field, which seldom have a policy about gaps;',
            'a role next to your old one that takes less time to catch up on.',
          ],
        },
        {
          kind: 'links',
          items: [
            {
              label: 'Explaining a gap on a resume',
              href: '/en/blog/how-to-explain-a-gap-in-your-resume',
            },
            { label: 'Asking people about their work', href: '/en/blog/informational-interviews' },
            { label: 'Contract-to-hire: what to ask', href: '/en/blog/contract-to-hire' },
          ],
        },
      ],
    },
  ],
  faq: [
    {
      question: 'Are returnships only for women?',
      answer:
        'The three US programs in the table describe their requirements by experience and length of break, and do not limit them to women. Many participants are mothers, since they take longer breaks more often.',
    },
    {
      question: 'Are returnships paid?',
      answer:
        'JPMorganChase and Goldman Sachs say theirs are. Be careful with any program that is unpaid or asks you for a fee.',
    },
    {
      question: 'How long does the career break have to be?',
      answer:
        'Two years or more in all three programs we checked. Others accept one year. Read how each program counts the time.',
    },
    {
      question: 'Does part-time or freelance work disqualify me?',
      answer:
        'It depends on the program. Many accept people who did occasional work during the break. If the page does not say, ask before you spend an evening on the application.',
    },
  ],
  sources: [
    {
      id: 'jpm',
      title: 'ReEntry program',
      publisher: 'JPMorganChase',
      url: 'https://www.jpmorganchase.com/careers/explore-opportunities/programs/reentry-program',
      date: '2026-12-21',
    },
    {
      id: 'gsny',
      title: '2027 Americas Returnship Program: Controllers, New York',
      publisher: 'Goldman Sachs',
      url: 'https://higher.gs.com/roles/191816',
      date: '2026-12-21',
    },
    {
      id: 'gsdc',
      title: '2027 Americas Returnship Program: Compliance, Dallas',
      publisher: 'Goldman Sachs',
      url: 'https://higher.gs.com/roles/191689',
      date: '2026-12-21',
    },
    {
      id: 'gsdr',
      title: '2027 Americas Returnship Program: Risk, Dallas',
      publisher: 'Goldman Sachs',
      url: 'https://higher.gs.com/roles/191820',
      date: '2026-12-21',
    },
    {
      id: 'gs',
      title: 'Goldman Sachs Returnship',
      publisher: 'Goldman Sachs',
      url: 'https://www.goldmansachs.com/careers/programs-for-professionals/returnship',
      date: '2026-12-21',
    },
    {
      id: 'ms',
      title: 'Return to Work',
      publisher: 'Morgan Stanley',
      url: 'https://www.morganstanley.com/people-opportunities/return-to-work',
      date: '2026-12-21',
    },
    {
      id: 'pf',
      title: 'Returnships directory',
      publisher: 'Path Forward',
      url: 'https://pathforward.org/returnships/',
      date: '2026-12-21',
    },
    {
      id: 'irl',
      title: 'iRelaunch',
      publisher: 'iRelaunch',
      url: 'https://www.irelaunch.com/',
      date: '2026-12-21',
    },
  ],
  related: [
    'how-to-explain-a-gap-in-your-resume',
    'career-change-at-40',
    'informational-interviews',
  ],
  queries: ['returnship programs', 'returnship program 2027', 'returnship jobs'],
};
