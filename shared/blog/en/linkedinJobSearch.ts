import type { LocalizedGuide } from '../../guides/localized';

/** EN, US market. New topic. LinkedIn Help pages opened on 2026-12-21. */
export const EN_LINKEDIN_JOB_SEARCH: LocalizedGuide = {
  language: 'en',
  kind: 'blog',
  slug: 'linkedin-job-search',
  title: 'LinkedIn Job Search: Filters, Alerts and What They Miss',
  description:
    'How to set up a LinkedIn job search that takes 15 minutes a day: which filters to use, how to split alerts, when Easy Apply helps and what never shows up.',
  h1: 'LinkedIn job search: filters, alerts and what they miss',
  crumb: 'LinkedIn job search',
  eyebrow: 'Job search',
  lead: 'LinkedIn will happily show you a thousand jobs a day. The work is in getting it to show you twenty that you would take.',
  short: {
    text: 'Run one narrow search per job title instead of one broad search. Filter by date posted (past 24 hours or past week), location and experience level, sort by most recent, and turn on an alert for each search. Apply on the company’s site when you care about the job, and keep Easy Apply for quick, close matches. Check the careers pages of your target companies too, because not every opening is on LinkedIn.',
    table: {
      caption: 'Filters worth using',
      head: ['Filter', 'What it does for you'],
      rows: [
        ['Date posted', 'Cuts old listings: 24 hours, week or month'],
        ['Experience level', 'Removes roles far above or below you'],
        ['Under 10 applicants', 'Shows jobs few people have applied to yet'],
        ['In your network', 'Finds companies where you know someone'],
        ['Easy Apply', 'Only jobs you can apply to on LinkedIn'],
      ],
    },
  },
  publishedAt: '2026-12-21',
  updatedAt: '2026-12-24',
  primaryAction: {
    label: 'See vacancies scored against your resume',
    href: '/signup',
    note: 'The service collects vacancies from company job boards, open feeds and LinkedIn, merges duplicates and scores each against your resume.',
    signedIn: true,
  },
  sections: [
    {
      id: 'setup',
      title: 'Set up three small searches',
      blocks: [
        {
          kind: 'paragraph',
          text: 'One search for “marketing” returns everything from interns to vice presidents. LinkedIn also stops at 1,000 results per search by default, so a broad query can hide the job you want below the cutoff. Three narrow searches solve both problems.',
          sourceIds: ['filters'],
        },
        {
          kind: 'list',
          ordered: true,
          items: [
            'List the titles employers use for your work. A content person may be a content strategist, an editorial lead or a content marketing manager.',
            'Search each title separately, with a city or “Remote” in the location field.',
            'Set experience level and date posted, then sort by most recent.',
            'Turn on the alert switch on the results page.',
            'After a week, delete the search that brings nothing you would apply to.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'You can keep up to 20 alerts, daily or weekly, by email or in the app. Three daily ones are plenty to read.',
          sourceIds: ['alerts'],
        },
      ],
    },
    {
      id: 'order',
      title: 'Why your results look odd',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Two people typing the same words get different lists. LinkedIn says the order depends on your activity, on the jobs the query returned and on what other members with similar searches did. Click on ten sales jobs out of curiosity and expect more sales jobs.',
          sourceIds: ['filters'],
        },
        {
          kind: 'paragraph',
          text: 'If the feed has drifted, go to Jobs, then Preferences, and rewrite your titles and locations. Switching the sort from most relevant to most recent also takes most of the guessing out.',
          sourceIds: ['search'],
        },
        {
          kind: 'paragraph',
          text: 'Another thing people miss: some openings are written as ordinary posts by a hiring manager. Search for your title, switch from Jobs to Posts and choose job posts under content type. There are fewer of them, but there is a person attached to each.',
          sourceIds: ['filters'],
        },
      ],
    },
    {
      id: 'easy-apply',
      title: 'Easy Apply or the company site?',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Easy Apply sends your profile data and resume without leaving LinkedIn. It is quick for you and for everybody else, so expect company. LinkedIn also caps it: there is a daily limit that resets at the end of the day in UTC, and sending many applications in a short burst triggers a pause.',
          sourceIds: ['limits'],
        },
        {
          kind: 'table',
          caption: 'A simple rule for choosing',
          head: ['Situation', 'Where to apply'],
          rows: [
            ['You match closely and the posting is hours old', 'Easy Apply is fine'],
            [
              'You need to explain something: a move, a gap, a change of field',
              'Company site, with a note',
            ],
            ['It is one of your top ten companies', 'Company site, after writing to someone there'],
            ['The company site does not list the job', 'Wait and check that it is real'],
          ],
        },
        {
          kind: 'paragraph',
          text: 'Before the first Easy Apply, open your application settings and look at which resume is attached. An outdated file from two years ago is a common and painful surprise.',
        },
        {
          kind: 'links',
          items: [
            { label: 'How to spot ghost jobs', href: '/en/blog/ghost-jobs' },
            {
              label: 'How to check a remote job offer for a scam',
              href: '/en/blog/remote-job-scams',
            },
          ],
        },
      ],
      action: {
        label: 'Prepare a resume and letter for one job',
        href: '/signup',
        note: 'Both are drafted from your confirmed facts. You review them and send the application yourself.',
        signedIn: true,
      },
    },
    {
      id: 'open-to-work',
      title: 'Open to Work: who can see it',
      blocks: [
        {
          kind: 'paragraph',
          text: 'You can show the setting to all members, which adds the photo frame, or to recruiters only. If you are employed, choose recruiters only and know its limit. LinkedIn tries to hide it from recruiters at your current company but says it cannot guarantee complete privacy.',
          sourceIds: ['otw'],
        },
        {
          kind: 'paragraph',
          text: 'The titles you list there are used to match you to recruiter searches. Fill all of them with real job titles. A phrase such as “Open to opportunities” is not a job title and will not help.',
        },
      ],
    },
    {
      id: 'misses',
      title: 'What LinkedIn will not show you',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Small employers often post only on their own site or on a local board. Hospitals, schools and government agencies run their own systems; federal jobs are on USAJOBS. And some listings stay up after the role is filled.',
        },
        {
          kind: 'paragraph',
          text: 'Make a list of 15 to 20 employers you would like to work for and open their careers pages once a week. It takes about 20 minutes. If a role is there and not on LinkedIn, you are probably competing with fewer people.',
        },
        {
          kind: 'checklist',
          title: 'A 15-minute daily routine',
          items: [
            'read the alerts and save at most five jobs;',
            'open each one on the company’s site;',
            'pick the one or two you will apply to properly;',
            'check whether you know anyone there;',
            'log what you sent.',
          ],
        },
      ],
    },
  ],
  faq: [
    {
      question: 'Why is my LinkedIn job search not working?',
      answer:
        'Usually the query is too narrow or a filter from last time is still on. Clear all filters, search for one title with one location, then add filters back one at a time.',
    },
    {
      question: 'Do I need LinkedIn Premium to find a job?',
      answer:
        'No. Search, filters, alerts and Easy Apply work on a free account. Premium adds extras such as messages to people outside your network.',
    },
    {
      question: 'How many applications a day does LinkedIn allow?',
      answer:
        'LinkedIn confirms a daily Easy Apply limit but does not publish the number on its help page, and says most members rarely reach it. Applications on company sites are not part of it.',
    },
    {
      question: 'Does the number of applicants on a job mean anything?',
      answer:
        'Treat it as a rough sign of competition. It cannot tell you how many of those people fit the job, so do not skip a close match because of it.',
    },
  ],
  sources: [
    {
      id: 'filters',
      title: 'Filter and sort job search results',
      publisher: 'LinkedIn Help',
      url: 'https://www.linkedin.com/help/linkedin/answer/a507441',
      date: '2026-12-21',
    },
    {
      id: 'alerts',
      title: 'Job alerts on LinkedIn',
      publisher: 'LinkedIn Help',
      url: 'https://www.linkedin.com/help/linkedin/answer/a511279',
      date: '2026-12-21',
    },
    {
      id: 'search',
      title: 'Search for jobs on LinkedIn',
      publisher: 'LinkedIn Help',
      url: 'https://www.linkedin.com/help/linkedin/answer/a511260',
      date: '2026-12-21',
    },
    {
      id: 'limits',
      title: 'Easy Apply limits',
      publisher: 'LinkedIn Help',
      url: 'https://www.linkedin.com/help/linkedin/answer/a8068422',
      date: '2026-12-21',
    },
    {
      id: 'otw',
      title: 'Let recruiters know you’re Open to Work',
      publisher: 'LinkedIn Help',
      url: 'https://www.linkedin.com/help/linkedin/answer/a507508',
      date: '2026-12-21',
    },
  ],
  related: ['indeed-job-search', 'how-to-message-a-recruiter', 'ghost-jobs'],
  queries: ['linkedin job search', 'linkedin job search filters', 'easy apply linkedin'],
};
