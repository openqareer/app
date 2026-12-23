import type { LocalizedGuide } from '../../guides/localized';

/** EN, US market. New topic. We looked for a study behind "80 percent" on 2026-12-21 and found none. */
export const EN_HIDDEN_JOB_MARKET: LocalizedGuide = {
  language: 'en',
  kind: 'blog',
  slug: 'hidden-job-market',
  title: 'The Hidden Job Market: What the Numbers Show',
  description:
    'Are 80 percent of jobs never advertised? Where the hidden job market figure comes from, what hiring data shows, and how to reach jobs before they are posted.',
  h1: 'The hidden job market: what the numbers show',
  crumb: 'Hidden job market',
  eyebrow: 'Job search',
  lead: 'You have probably been told that most jobs are never posted, often by someone selling a course on how to find them. We went looking for the study.',
  short: {
    text: 'We found no study showing that 70 or 80 percent of jobs are never advertised. One person who was quoted with that figure in the press later wrote that it rested on opinion, and now guesses the opposite: 60 to 80 percent of US jobs are advertised. Unposted jobs do exist: internal moves, confidential replacements and roles filled by a referral before anyone writes an ad. Spend most of your time on posted jobs and a fixed part of the week on people at companies you want.',
    table: {
      caption: 'Where an unposted job comes from',
      head: ['Situation', 'How you would hear about it'],
      rows: [
        ['Internal move or promotion', 'You would not, unless you work there'],
        ['Replacing someone who does not know yet', 'A retained recruiter'],
        ['Referral before the ad', 'Someone on the team'],
        ['New budget, no job description yet', 'The manager, if you ask at the right time'],
        ['Posted only on the company site', 'The careers page'],
      ],
    },
  },
  publishedAt: '2026-12-21',
  updatedAt: '2026-12-21',
  primaryAction: {
    label: 'Start with the posted jobs that fit',
    href: '/signup',
    note: 'The service collects vacancies from company job boards, open feeds and job sites into one list and scores each against your resume. It does not have unposted jobs.',
    signedIn: true,
  },
  sections: [
    {
      id: 'origin',
      title: 'Where the 80 percent comes from',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Steven Rothberg, the founder of College Recruiter, was quoted in the Wall Street Journal saying that about 80 percent of openings are not advertised. In 2023 he went back to it. The figure, he wrote, was not based on a scientific study. It was a consensus among people in staffing and job boards. His own guess for today is that at least 60 percent of US jobs, and probably closer to 80, are advertised for at least a few hours.',
          sourceIds: ['cr'],
        },
        {
          kind: 'paragraph',
          text: 'That is a guess as well, and he says so. An article republished by the University of Central Florida’s career center reaches a similar place: the claim has been around for decades, was popularized by career books and is hard to trace to any single source.',
          sourceIds: ['ucf'],
        },
        {
          kind: 'paragraph',
          text: 'There is a reason nobody has a good number. To count jobs that were never advertised you would need a list of them, and by definition there isn’t one.',
        },
      ],
    },
    {
      id: 'data',
      title: 'What hiring data can tell you',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Hiring software records where each hire came from. isolved, a payroll and hiring vendor, went through more than 1.1 million hires made by its customers between 2022 and 2025. Referrals were the second-largest source, at 23.3 percent of hires. The largest was Indeed, an ordinary public job board.',
          sourceIds: ['isolved'],
        },
        {
          kind: 'paragraph',
          text: 'Read that with care. It covers one vendor’s customers, and a system that takes applications will always miss hires made with a phone call. Still, it is hard to square with the idea that four jobs out of five never appear in public.',
        },
        {
          kind: 'paragraph',
          text: 'The same data makes the better argument for talking to people. Referrals brought in a much larger share of hires than of applications. You meet less competition when someone hands your resume to the manager, even for a job that is posted for everyone to see.',
          sourceIds: ['isolved'],
        },
      ],
    },
    {
      id: 'reach',
      title: 'How to hear about a job before the ad',
      blocks: [
        {
          kind: 'paragraph',
          text: 'You cannot search for a job that has not been written down. You can be the person somebody thinks of in the week it comes up.',
        },
        {
          kind: 'list',
          ordered: true,
          items: [
            'List 15 companies where your work exists. Check each careers page every week, because some roles appear only there.',
            'Find one person on the team at each: a former colleague, a classmate, a friend of a friend. A stranger with the same job will do.',
            'Ask about the work, and leave the job out of the first message.',
            'Watch for signs of hiring: a new office, a product launch, a manager who has just joined, three related postings at once.',
            'Write to the manager when you see one, with a line about what you could take off their desk.',
          ],
        },
        {
          kind: 'example',
          title: 'A message to a manager with no posting',
          text: 'Hi Priya, I saw that Northgate is opening a second warehouse in Reno. I ran the opening of a 40-person site for a grocery distributor last year, including hiring and the first inventory count. If you expect to need someone on the operations side this spring, I would be glad to talk for 15 minutes. Marcus',
          why: 'Names are invented. The message ties one fact about the company to one thing the writer has done, and saying no costs Priya nothing.',
        },
        {
          kind: 'links',
          items: [
            { label: 'Writing to recruiters', href: '/en/blog/how-to-message-a-recruiter' },
            {
              label: 'What OpenQareer plans include, including ways to reach people at a company',
              href: '/en/tariffs',
            },
          ],
        },
      ],
    },
    {
      id: 'split',
      title: 'How to split your week',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Suppose you have ten hours. Six go to posted jobs that fit you well, with a resume adjusted for each. Three go to people: two conversations and a few messages. One goes to reading careers pages and company news.',
        },
        {
          kind: 'paragraph',
          text: 'Shift the hours if you are senior, or in a small field where everyone knows each other. There, fewer roles get a public ad and more pass through search firms. If you are in nursing, retail, trucking or anything else that hires all the time, posted jobs deserve nearly all of it.',
        },
        {
          kind: 'paragraph',
          text: 'After a month, look at which hours led to interviews and move time toward them. Your own log will be more accurate than any statistic about the market.',
        },
      ],
      action: {
        label: 'Keep track of both kinds of leads',
        href: '/signup',
        note: 'Your applications stay in one list with their status, resume and letter. You send each one yourself.',
        signedIn: true,
      },
    },
    {
      id: 'sellers',
      title: 'Be careful with anyone selling access',
      blocks: [
        {
          kind: 'paragraph',
          text: 'A paid list of “hidden jobs” is a contradiction. If a job is on a list that thousands of people buy, it is advertised. The Federal Trade Commission warns about placement services that charge job seekers up front, and says that legitimate firms are usually paid by the employer.',
          sourceIds: ['ftc'],
        },
        {
          kind: 'links',
          items: [
            {
              label: 'How to check a job offer for signs of a scam',
              href: '/en/blog/remote-job-scams',
            },
          ],
        },
      ],
    },
  ],
  faq: [
    {
      question: 'What percentage of jobs are in the hidden job market?',
      answer:
        'Nobody knows. The often repeated 70 to 80 percent has no study behind it that we could find.',
    },
    {
      question: 'What are examples of hidden jobs?',
      answer:
        'A promotion from inside, a confidential search for a replacement, a role a manager fills with a former colleague, and work that starts as a short contract.',
    },
    {
      question: 'Do employers have to post every job?',
      answer:
        'Private employers in the US generally do not. Many public agencies and some government contractors have posting rules, and some companies post everything as a matter of policy.',
    },
    {
      question: 'Is networking better than applying online?',
      answer:
        'Per hour it can be, because referred candidates face less competition. It works best together with an application: apply, then ask someone inside to mention your name.',
    },
  ],
  sources: [
    {
      id: 'cr',
      title: 'Are 80% of jobs unadvertised and, therefore, part of a so-called hidden job market?',
      publisher: 'College Recruiter',
      url: 'https://www.collegerecruiter.com/blog/2023/04/13/are-80-of-jobs-unadvertised-and-therefore-part-of-a-so-called-hidden-job-market',
      date: '2023-04-13',
    },
    {
      id: 'ucf',
      title: 'Is it true that 80% of job openings are not advertised?',
      publisher: 'University of Central Florida, Dixon Career Development Center',
      url: 'https://career.ucf.edu/blog/2024/08/12/is-it-true-that-80-of-job-openings-are-not-advertised/',
      date: '2024-08-12',
    },
    {
      id: 'isolved',
      title: 'Where do great hires come from? Source of hire data explained',
      publisher: 'isolved',
      url: 'https://www.isolvedhcm.com/blog/source-of-hire-report',
      date: '2026-12-21',
    },
    {
      id: 'ftc',
      title: 'Job scams',
      publisher: 'Federal Trade Commission',
      url: 'https://consumer.ftc.gov/articles/job-scams',
      date: '2026-12-21',
    },
  ],
  related: ['informational-interviews', 'how-to-message-a-recruiter', 'linkedin-job-search'],
  queries: ['hidden job market', 'hidden job market percentage', 'hidden job market examples'],
};
