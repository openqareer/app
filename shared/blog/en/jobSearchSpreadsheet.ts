import type { LocalizedGuide } from '../../guides/localized';

/** EN, US market. New topic. Yale page opened on 2026-12-21; the layout and formulas are ours. */
export const EN_JOB_SEARCH_SPREADSHEET: LocalizedGuide = {
  language: 'en',
  kind: 'blog',
  slug: 'job-search-spreadsheet',
  title: 'Job Search Spreadsheet: What to Track and When to Stop',
  description:
    'A job search spreadsheet you can build in ten minutes: nine columns, four formulas for Google Sheets or Excel, a weekly review and signs it is time to drop it.',
  h1: 'Job search spreadsheet: what to track and when to stop using one',
  crumb: 'Job search spreadsheet',
  eyebrow: 'Job search',
  lead: 'A recruiter calls about a job you applied to three weeks ago, and you cannot remember which one it was. That is the moment a spreadsheet pays for itself.',
  short: {
    text: 'Make one row per application and nine columns: company, title, link, source, date applied, resume version, status, next step and next date. Sort by the next date every morning and do what is due. Once a week, count replies by source and by resume version. Skip any column you do not use to make a decision.',
    table: {
      caption: 'The nine columns',
      head: ['Column', 'Example'],
      rows: [
        ['Company', 'Brightline Health'],
        ['Title', 'Billing analyst'],
        ['Link', 'The posting on the company site, plus a saved PDF'],
        ['Source', 'LinkedIn, referral, careers page'],
        ['Date applied', '2027-01-11'],
        ['Resume version', 'billing-v2'],
        ['Status', 'Applied, screen, interview, offer, closed'],
        ['Next step', 'Email Dana about the team'],
        ['Next date', '2027-01-18'],
      ],
    },
  },
  publishedAt: '2026-12-21',
  updatedAt: '2026-12-21',
  primaryAction: {
    label: 'Keep applications without a spreadsheet',
    href: '/signup',
    note: 'The service holds your applications in one list, each with the resume and letter prepared for it. You send the application yourself.',
    signedIn: true,
  },
  sections: [
    {
      id: 'build',
      title: 'Build it in ten minutes',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Open a blank Google Sheet or Excel file and type the nine headings above into row 1. Then do three small things that keep it usable a month from now.',
        },
        {
          kind: 'list',
          ordered: true,
          items: [
            'Freeze the first row.',
            'Turn Status into a dropdown with five values. Free typing gives you “intervew”, “Interview 1” and “phone?”, and none of them can be counted.',
            'Write dates as 2027-01-11 so they sort correctly.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'Save the posting itself as a PDF and link to it. Listings come down, often before the interview. Yale’s career office suggests tracking companies of interest and networking conversations as well as applications, and a second tab is a good place for both.',
          sourceIds: ['yale'],
        },
      ],
    },
    {
      id: 'formulas',
      title: 'Four formulas that tell you something',
      blocks: [
        {
          kind: 'paragraph',
          text: 'These assume the column order above: source in D, date applied in E, resume version in F, status in G, next date in I. They work in Google Sheets and in Excel.',
        },
        {
          kind: 'table',
          caption: 'Paste into a second tab named Review, with your rows in a tab named Log',
          head: ['Question', 'Formula'],
          rows: [
            ['How many have I sent?', '=COUNTA(Log!E2:E500)'],
            ['How many reached an interview?', '=COUNTIF(Log!G2:G500,"interview")'],
            [
              'Interviews from referrals',
              '=COUNTIFS(Log!D2:D500,"referral",Log!G2:G500,"interview")',
            ],
            [
              'What is due today or late?',
              '=COUNTIFS(Log!I2:I500,"<="&TODAY(),Log!G2:G500,"<>closed")',
            ],
          ],
        },
        {
          kind: 'paragraph',
          text: 'The third one is the useful one. Change “referral” to each source in turn, then do the same with resume versions in column F. If eight applications through people brought three interviews and forty through job boards brought one, you know where next week’s hours should go.',
        },
        {
          kind: 'paragraph',
          text: 'One warning about the status column. When an interview ends in a rejection and you change the row to “closed”, it drops out of the interview count. Add a tenth column, “furthest stage”, if you want the numbers to hold up over months.',
        },
      ],
    },
    {
      id: 'review',
      title: 'Use it on Fridays',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Most job search spreadsheets die in week three because entering rows feels like work and nobody reads them. Twenty minutes on a Friday fixes that.',
        },
        {
          kind: 'checklist',
          title: 'Friday review',
          items: [
            'close everything that has been silent for four weeks;',
            'send the follow-ups that are due;',
            'compare sources and resume versions;',
            'decide one change for next week, and only one;',
            'write down five companies to look at on Monday.',
          ],
        },
        {
          kind: 'example',
          title: 'What a review looks like',
          text: 'Week 4. 22 applications, 3 screens, 1 interview. All three screens came from version billing-v2, none from the general resume. Next week: no more general resume. Two hours for people at Brightline and Northgate.',
          why: 'An invented example. It turns the log into a decision, which is the only reason to keep a log.',
        },
        {
          kind: 'links',
          items: [
            {
              label: 'How many applications it takes, and how to read your own numbers',
              href: '/en/blog/how-many-job-applications-does-it-take',
            },
            {
              label: 'Where silent applications stall',
              href: '/en/blog/no-response-to-job-applications',
            },
          ],
        },
      ],
    },
    {
      id: 'stop',
      title: 'When to stop using one',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Below ten applications you can manage with a note on your phone. The other limit is higher up. A sheet cannot tell you that the same job is listed on three sites, it does not keep the letter you sent, and it never fills itself in.',
        },
        {
          kind: 'list',
          ordered: false,
          items: [
            'You have applied to the same job twice by accident.',
            'You spend more time on the sheet than on applications.',
            'You are a week behind on data entry.',
            'You cannot find which resume went where.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'Two of these and it is time for a tool that records the application when you make it. Take your numbers with you: export the sheet as a CSV before you switch.',
        },
      ],
      action: {
        label: 'Gather vacancies without duplicates',
        href: '/signup',
        note: 'Vacancies from company boards, open feeds and job sites are merged into one card each, so one job appears once.',
        signedIn: true,
      },
    },
  ],
  faq: [
    {
      question: 'Is Google Sheets or Excel better for a job search?',
      answer:
        'Whichever opens fastest on your phone. Google Sheets is easier to share with a coach or friend; Excel works offline. The formulas above run in both.',
    },
    {
      question: 'Should I track jobs I have not applied to yet?',
      answer:
        'Yes, on a separate tab, and keep it short. If a saved job sits there for a week, either apply or delete it.',
    },
    {
      question: 'What is a good response rate?',
      answer:
        'It depends on your field, level and how you apply, so compare your own weeks and sources with each other. A stranger’s percentage will not tell you what to change.',
    },
    {
      question: 'Do I need a job search plan as well?',
      answer:
        'A small one: target titles, weekly hours and a number of careful applications. Put it at the top of the Review tab, where you will see it every Friday.',
    },
  ],
  sources: [
    {
      id: 'yale',
      title: 'Job search tracking tool',
      publisher: 'Yale Office of Career Strategy',
      url: 'https://ocs.yale.edu/resources/job-search-tracking-tool/',
      date: '2026-12-21',
    },
  ],
  related: [
    'how-many-job-applications-does-it-take',
    'how-long-does-it-take-to-find-a-job',
    'linkedin-job-search',
  ],
  queries: ['job search spreadsheet', 'job search spreadsheet template', 'job search tracker'],
};
