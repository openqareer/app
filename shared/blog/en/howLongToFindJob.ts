import type { LocalizedGuide } from '../../guides/localized';

/** EN, US market. New topic. November 2026 figures: table A-12 of the release PDF. Completed searches: only 2019 to 2021 are confirmed in the 2024 Spotlight. Refresh monthly figures on update. */
export const EN_HOW_LONG_TO_FIND_JOB: LocalizedGuide = {
  language: 'en',
  kind: 'blog',
  slug: 'how-long-does-it-take-to-find-a-job',
  title: 'How Long Does It Take to Find a Job in 2027?',
  description:
    'What US data says about how long it takes to find a job, why the headline averages mislead, and how to estimate your own timeline and savings.',
  h1: 'How long does it take to find a job in 2027?',
  crumb: 'How long to find a job',
  eyebrow: 'Job search',
  lead: 'You will see “five months” quoted a lot. That figure is about people who are still looking, and it says less about you than it seems to.',
  short: {
    text: 'Half of unemployed people in the US in November 2026 had been looking for 12 weeks or less, and the average was 27 weeks. Neither number is the time it takes to find a job. When the Bureau of Labor Statistics looked at searches that ended in a job, the median was 5.6 weeks in 2019, before the pandemic, and 8.2 weeks in 2021, during it. Plan for three to six months of savings if you are out of work, longer for senior or narrow roles, and track your own pace after the first month.',
    table: {
      caption: 'Three official numbers that people mix up',
      head: ['Number', 'What it measures'],
      rows: [
        [
          '12.2 weeks, median, November 2026',
          'How long people who are still unemployed have been looking',
        ],
        ['27.4 weeks, average, November 2026', 'The same, pulled up by very long searches'],
        ['5.6 weeks, median, 2019 (8.2 in 2021)', 'Searches that ended with a job'],
      ],
    },
  },
  publishedAt: '2026-12-21',
  updatedAt: '2026-12-21',
  primaryAction: {
    label: 'See which roles you could apply to this week',
    href: '/signup',
    note: 'The service reads your resume, shows roles your experience supports and scores vacancies against it. It cannot tell you how long the search will take.',
    signedIn: true,
  },
  sections: [
    {
      id: 'numbers',
      title: 'What the official numbers say',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Every month the government asks unemployed people how long they have been looking. In November 2026 the median was 12.2 weeks and the average 27.4 weeks, with an unemployment rate of 4.0 percent. The gap between median and average comes from the long searches: more than a quarter of the unemployed had been looking for 27 weeks or more.',
          sourceIds: ['empsit'],
        },
        {
          kind: 'paragraph',
          text: 'The Bureau of Labor Statistics itself warns against reading these as the time it takes to find a job. The survey catches people in the middle of a search. Someone who finds work in two weeks may never be counted, while someone who looks for a year is counted every month.',
          sourceIds: ['spotlight'],
        },
        {
          kind: 'paragraph',
          text: 'To get closer to the real question, its researchers followed people from one month to the next. For those who moved from unemployment into a job, the median search was 5.6 weeks in 2019, 8.5 in 2020 and 8.2 in 2021. The first figure is from before the pandemic and the other two are from the middle of it, so read them as a range and not as a forecast for 2027.',
          sourceIds: ['spotlight'],
        },
        {
          kind: 'paragraph',
          text: 'Two things are missing from that figure. It includes every kind of job, from warehouse shifts to law. And it leaves out people who gave up.',
        },
      ],
    },
    {
      id: 'your-case',
      title: 'What makes your search longer or shorter',
      blocks: [
        {
          kind: 'table',
          caption: 'Directions, not percentages: we found no reliable US figure for each of these',
          head: ['Tends to be shorter', 'Tends to be longer'],
          rows: [
            ['Many openings with your exact title', 'One or two employers in your area'],
            ['Same field, same level', 'New field or a step up'],
            ['Any location, or remote and local both', 'Remote only'],
            ['A warm introduction', 'Job boards alone'],
            ['Hourly and shift roles', 'Director level and above'],
          ],
        },
        {
          kind: 'paragraph',
          text: 'The hiring process has its own length. Say an employer needs two weeks to read applications, two for interviews and one for the offer and background check. That is five weeks after you apply, even when everything goes well. So the applications you send this week are aimed at late next month.',
        },
      ],
    },
    {
      id: 'estimate',
      title: 'Estimate your own timeline after a month',
      blocks: [
        {
          kind: 'paragraph',
          text: 'General averages stop being useful once you have your own numbers. After four weeks, work backwards.',
        },
        {
          kind: 'example',
          title: 'A worked estimate',
          text: 'In four weeks: 24 applications, 3 first calls, 1 full interview. You are getting one interview a month. If you guess that it takes four full interviews to get an offer, the current pace means about four months. Doubling the first calls would cut it to about two.',
          why: 'Invented numbers and a rough guess in the middle. The value is in seeing which step to work on: here, getting more first calls.',
        },
        {
          kind: 'list',
          ordered: false,
          items: [
            'Few calls: the resume or the choice of jobs.',
            'Calls but no interviews: how you talk about pay, location or the last job.',
            'Interviews but no offers: preparation, and which jobs you agree to interview for.',
          ],
        },
        {
          kind: 'links',
          items: [
            {
              label: 'A spreadsheet that counts this for you',
              href: '/en/blog/job-search-spreadsheet',
            },
            {
              label: 'Why applications go unanswered',
              href: '/en/blog/no-response-to-job-applications',
            },
          ],
        },
      ],
      action: {
        label: 'Prepare for the interviews you get',
        href: '/signup',
        note: 'Mock interviews with AI are on paid plans and use your own experience. They do not predict the outcome.',
        signedIn: true,
      },
    },
    {
      id: 'money',
      title: 'What it means for your savings',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Plan for the long case and hope for the short one. If you are laid off, add up rent, food, insurance and debt for one month, subtract unemployment benefits, and divide your savings by the result. That is how many months you have before the choices get worse.',
        },
        {
          kind: 'paragraph',
          text: 'Decide in advance what you will do at the halfway point. Widen the area, take contract work, accept a step down in title: any of these is easier to choose calmly in month two than in a panic in month five.',
        },
        {
          kind: 'paragraph',
          text: 'If you still have a job, the math changes. You can afford to be slow and picky. Five focused hours a week will usually do more than two frantic weekends.',
        },
      ],
    },
  ],
  faq: [
    {
      question: 'How long does it take to find a job after being laid off?',
      answer:
        'There is no separate official figure for laid-off workers that we could verify. Use the general numbers with care, keep three to six months of expenses if you can, and check your own pace after four weeks.',
    },
    {
      question: 'Is six months a long time to look for a job?',
      answer:
        'It is longer than most, and far from rare. In November 2026 more than one in four unemployed people had been looking for 27 weeks or more. At that point, change something: the target role, the area or the way you apply.',
    },
    {
      question: 'What time of year is best for finding a job?',
      answer:
        'Many offices hire less in late December and pick up in January when budgets open. It is a tendency, not a rule. If a suitable job is posted on December 20, apply on December 20.',
    },
    {
      question: 'How long after applying will I hear back?',
      answer:
        'If you hear at all, often within one to three weeks. After two weeks, one short follow-up is reasonable, and after a month you can treat it as closed.',
    },
  ],
  sources: [
    {
      id: 'empsit',
      title: 'The Employment Situation, November 2026, table A-12 (PDF)',
      publisher: 'US Bureau of Labor Statistics',
      url: 'https://www.dol.gov/newsroom/economicdata/empsit_12042026.pdf',
      date: '2026-12-04',
    },
    {
      id: 'spotlight',
      title: 'Unemployment duration in the pandemic: a look at jobseeker demographics',
      publisher: 'US Bureau of Labor Statistics',
      url: 'https://www.bls.gov/spotlight/2024/unemployment-duration-in-the-pandemic-a-look-at-jobseeker-demographics/',
      date: '2026-12-21',
    },
  ],
  related: [
    'job-search-spreadsheet',
    'laid-off-what-to-do',
    'how-many-job-applications-does-it-take',
  ],
  queries: [
    'how long does it take to find a job',
    'how long does it take to find a job after being laid off',
  ],
};
