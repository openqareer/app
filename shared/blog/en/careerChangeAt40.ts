import type { LocalizedGuide } from '../../guides/localized';

/** EN, US market. New topic. BLS, O*NET and EEOC sources checked on 2026-12-21. */
export const EN_CAREER_CHANGE_AT_40: LocalizedGuide = {
  language: 'en',
  kind: 'blog',
  slug: 'career-change-at-40',
  title: 'Career Change at 40: Start From What You Already Do',
  description:
    'How to change careers at 40 without starting from zero: find the tasks you can carry over, test the new job cheaply and write a resume that explains the move.',
  h1: 'Career change at 40: start from what you already do',
  crumb: 'Career change at 40',
  eyebrow: 'Career change',
  lead: 'You have about 25 working years left and nearly 20 behind you. The second number is the useful one, if you can describe it in words the new field understands.',
  short: {
    text: 'Look for a job that shares at least half its tasks with yours, and change one thing at a time: the role or the industry. Break your current job into tasks, search those tasks in O*NET to find occupations that use them, and check pay and entry requirements in the federal Occupational Outlook Handbook. Then test the work for a few weeks before you pay for a degree. Expect to give up some seniority, and decide beforehand how much.',
    table: {
      caption: 'Three sizes of career change',
      head: ['Move', 'Example', 'Usual cost'],
      rows: [
        ['Same role, new industry', 'Hospital finance to school finance', 'Learning the field'],
        ['New role, same industry', 'Nurse to clinical software trainer', 'One or two skills'],
        ['New role and industry', 'Teacher to data analyst', 'Study, lower start, time'],
      ],
    },
  },
  publishedAt: '2026-12-21',
  updatedAt: '2026-12-21',
  primaryAction: {
    label: 'See roles your experience already supports',
    href: '/signup',
    note: 'The service reads your resume and shows which roles your experience supports today and which skills are missing for others.',
    signedIn: true,
  },
  sections: [
    {
      id: 'normal',
      title: 'Is 40 late? Look at how people move',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Changing employers around this age is ordinary. A long-running federal survey of people born from 1957 to 1964 found that they held an average of 2.9 jobs between 35 and 44. A new employer is not the same as a new occupation, so the number does not prove that career changes are easy. It does show that few people sit still.',
          sourceIds: ['nls'],
        },
        {
          kind: 'paragraph',
          text: 'What does change at 40 is the price of a mistake. A mortgage and two kids make a year without pay a different decision than it was at 25. That argues for a smaller first step.',
        },
      ],
    },
    {
      id: 'tasks',
      title: 'Break your job into tasks',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Job titles do not transfer. Tasks do. Spend a week writing down what you do, hour by hour, and mark what you would happily keep.',
        },
        {
          kind: 'example',
          title: 'Example: a restaurant general manager',
          text: 'Weekly schedule for 35 people. Food cost report every Monday. Hiring and training. Vendor calls. Health inspections. Angry guests.\n\nWould keep: schedules, cost reports, training, vendors.\nWould drop: weekend nights, angry guests.',
          why: 'Scheduling, cost control and vendors point toward operations coordinator, facilities or purchasing. None of these requires starting from zero.',
        },
        {
          kind: 'list',
          ordered: true,
          items: [
            'Type two or three of the “keep” tasks into O*NET OnLine, the free Labor Department database of more than 900 occupations.',
            'Open the occupations that come up and read the task lists. Count how many you have already done.',
            'For anything above half, look it up in the Occupational Outlook Handbook for typical education, median pay and the outlook for the next ten years.',
            'Read ten postings for that title in your area. If the same missing item shows up in seven of them, that is what you need to learn.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'If you do not know what you want, O*NET’s sister site My Next Move has a free interest questionnaire. Take it as a list of ideas.',
          sourceIds: ['onet', 'ooh', 'mnm'],
        },
      ],
      action: {
        label: 'Compare a vacancy with what you can do',
        href: '/signup',
        note: 'Each vacancy shows a match score and the gaps against your resume. It is our estimate and the employer does not see it.',
        signedIn: true,
      },
    },
    {
      id: 'test',
      title: 'Test it before you pay for it',
      blocks: [
        {
          kind: 'paragraph',
          text: 'A master’s degree is an expensive way to find out you dislike the work. Cheaper tests come first.',
        },
        {
          kind: 'list',
          ordered: false,
          items: [
            'Talk to three people who do the job. Ask what last Tuesday looked like.',
            'Do one small paid or volunteer project of the real kind.',
            'Take a single course with an assignment at the end, and see whether you finish it.',
            'Ask your current employer for a project next to the new field. An internal move keeps your pay and your health plan.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'Before you sign up for a certificate, search the postings for its name. If employers do not mention it, the school is the only one who needs it.',
        },
      ],
    },
    {
      id: 'resume',
      title: 'Write a resume that explains the move',
      blocks: [
        {
          kind: 'paragraph',
          text: 'The reader has one question: why is a restaurant manager applying for purchasing? Answer it in the first two lines, and put the matching tasks under your last job above the rest.',
        },
        {
          kind: 'compare',
          weak: 'Seasoned hospitality professional seeking to leverage transferable skills in a new and challenging environment.',
          strong:
            'Restaurant GM moving into purchasing. Six years of weekly vendor orders, $1.4M annual food and supply spend, cost reports to ownership every Monday.',
        },
        {
          kind: 'paragraph',
          text: 'Keep the reverse-chronological format. A “functional” resume that lists skills without dates looks like you are hiding something. If your experience goes back 20 years, cover the last 10 to 15 properly and give the rest a line.',
        },
        {
          kind: 'links',
          items: [
            {
              label: 'Tailor the resume to one posting',
              href: '/en/blog/how-to-tailor-your-resume',
            },
            { label: 'When they call you overqualified', href: '/en/blog/overqualified-for-a-job' },
          ],
        },
      ],
    },
    {
      id: 'money-age',
      title: 'Pay, age and the awkward interview questions',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Work out the lowest salary your household can live on for two years, and check the entry pay for the new role against it before you apply. If the gap is too wide, take the change in two moves: new industry first, new role later.',
        },
        {
          kind: 'paragraph',
          text: 'Federal law protects workers who are 40 or older from age discrimination at employers with 20 or more people. It does not stop anyone from preferring direct experience. So prepare a short answer to “why now?” that is about the work.',
          sourceIds: ['eeoc'],
        },
        {
          kind: 'example',
          title: 'Answering “why the change?”',
          text: 'The part of my job I was best at was buying. I cut our produce cost by switching to two suppliers and checking every invoice. I want to do that full time, for a company where it matters more. I took a supply chain course this fall to fill in the contract side.',
          why: 'It is about a result, it says what comes next, and it shows the gap is already being closed.',
        },
      ],
    },
  ],
  faq: [
    {
      question: 'Can I change careers at 40 with no degree?',
      answer:
        'Yes, into jobs that hire on experience or a short credential: operations, sales, trades, logistics, some IT support and health care support roles. Filter the Occupational Outlook Handbook by entry-level education to see which ones.',
    },
    {
      question: 'Is it harder to change careers at 50?',
      answer:
        'The method is the same. There is less time to earn back a long degree, so moves that reuse your experience and need little retraining make more sense.',
    },
    {
      question: 'Will I have to take a pay cut?',
      answer:
        'Often at first, if both role and industry change. If you change only one of them, your experience still counts and the drop is smaller or none.',
    },
    {
      question: 'Do I need a resume objective for a career change?',
      answer:
        'You need two lines that name the job you want and the proof that you can do it. Call it a summary. An objective that only says what you hope for uses up the best spot on the page.',
    },
  ],
  sources: [
    {
      id: 'nls',
      title:
        'Number of jobs, labor market experience, marital status and health for those born 1957–1964',
      publisher: 'US Bureau of Labor Statistics',
      url: 'https://www.bls.gov/news.release/nlsoy.nr0.htm',
      date: '2023-08-22',
    },
    {
      id: 'onet',
      title: 'O*NET OnLine',
      publisher: 'US Department of Labor',
      url: 'https://www.onetonline.org/',
      date: '2026-12-21',
    },
    {
      id: 'ooh',
      title: 'Occupational information included in the Occupational Outlook Handbook',
      publisher: 'US Bureau of Labor Statistics',
      url: 'https://www.bls.gov/ooh/about/occupational-information-included-in-the-ooh.htm',
      date: '2026-12-21',
    },
    {
      id: 'mnm',
      title: 'My Next Move',
      publisher: 'US Department of Labor',
      url: 'https://www.mynextmove.org/',
      date: '2026-12-21',
    },
    {
      id: 'eeoc',
      title: 'Age discrimination',
      publisher: 'US Equal Employment Opportunity Commission',
      url: 'https://www.eeoc.gov/age-discrimination',
      date: '2026-12-21',
    },
  ],
  related: [
    'overqualified-for-a-job',
    'how-to-tailor-your-resume',
    'how-long-does-it-take-to-find-a-job',
  ],
  queries: ['career change at 40', 'career change at 40 with no degree', 'career change at 50'],
};
