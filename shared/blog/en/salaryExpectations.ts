import type { LocalizedGuide } from '../../guides/localized';

/** EN, US market. New topic. State pages opened on 2026-12-21. */
export const EN_SALARY_EXPECTATIONS: LocalizedGuide = {
  language: 'en',
  kind: 'blog',
  slug: 'salary-expectations-on-application',
  title: 'Salary Expectations: What to Put on a Job Application',
  description:
    'What to write in the salary expectations box, how to work out a range in half an hour, what to say on the phone and where employers cannot ask past pay.',
  h1: 'Salary expectations: what to put on a job application',
  crumb: 'Salary expectations',
  eyebrow: 'Pay',
  lead: 'The salary expectations box is small and it will not take an essay. Decide on your range before you open the form, because a number made up at 11 p.m. tends to stick.',
  short: {
    text: 'If the posting shows a range, name a figure inside it, usually in the upper half if you meet the main requirements. If it shows none and the field is optional, leave it blank or write “negotiable”. If the field demands a number, enter the bottom of the range you would accept and explain in the notes. Never put your current pay there: the question is about this job, and in several states employers may not ask what you earned before.',
    table: {
      caption: 'What the form asks and what to enter',
      head: ['The field', 'Your answer'],
      rows: [
        ['Optional text', 'Blank or “negotiable”'],
        ['Required text', '“$72,000 to $80,000, depending on benefits”'],
        ['Required number', 'Your lowest acceptable figure, never $0'],
        ['Range already posted', 'A figure inside the range'],
        ['Current or past salary', 'Leave blank or write “prefer not to say”'],
      ],
    },
  },
  publishedAt: '2026-12-21',
  updatedAt: '2026-12-24',
  primaryAction: {
    label: 'See the pay on vacancies that match you',
    href: '/signup',
    note: 'The service gathers matching vacancies in one list and shows the pay where the employer has published it.',
    signedIn: true,
  },
  sections: [
    {
      id: 'find-range',
      title: 'Work out your range in half an hour',
      blocks: [
        {
          kind: 'paragraph',
          text: 'You need two numbers. One is what the market pays for this job in this place. The other is the figure below which you would say no. The range you give out sits between them.',
        },
        {
          kind: 'list',
          ordered: true,
          items: [
            'Collect ten current postings for the same title in the same city or remote region, and write down the pay ranges. In states with pay transparency laws most postings have one.',
            'Look up the occupation in the federal wage survey, the Occupational Employment and Wage Statistics from the Bureau of Labor Statistics. It gives percentiles by metro area, so you can see the middle and the top quarter.',
            'Mark where you belong. New to the title: the lower half. Several years in with the main tools: the upper half.',
            'Write your walk-away number separately and show it to no one.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'The survey is older than the postings and covers the whole occupation, so use it to check that your ten postings are not all from one generous employer.',
          sourceIds: ['oews'],
        },
        {
          kind: 'example',
          title: 'From postings to a range',
          text: 'Ten postings for a payroll specialist in Phoenix run from $52,000 to $74,000, and most sit between $58,000 and $68,000. The candidate has four years and the same software. Range to give: $63,000 to $70,000. Walk-away number: $60,000.',
          why: 'These figures are invented to show the steps. The bottom of the stated range is already a number the candidate would be happy with, because employers often hear only the bottom.',
        },
      ],
    },
    {
      id: 'form',
      title: 'What to type when the form insists',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Some systems accept digits only. Zero or 999,999 gets you past the form and may also get you past the recruiter, since people do filter by that field. Enter a real figure and use any free-text box to add: “Flexible for the right package; happy to discuss base and bonus.”',
        },
        {
          kind: 'compare',
          weak: 'Salary expectations: open / whatever is fair.',
          strong:
            'Salary expectations: $63,000 to $70,000 base, depending on bonus and health premiums.',
        },
        {
          kind: 'paragraph',
          text: 'If your number sits far above the posted range, do not apply and hope. Skip the job, or write to the recruiter first and ask whether the range moves for someone with your background.',
        },
      ],
    },
    {
      id: 'phone',
      title: 'What to say when a recruiter asks',
      blocks: [
        {
          kind: 'paragraph',
          text: 'The first call often has this question in minute three. The recruiter wants to know whether to go on, so you can ask for the range right back. In California an applicant who asks is entitled to the pay scale for the position.',
          sourceIds: ['ca'],
        },
        {
          kind: 'example',
          title: 'Asking first',
          text: 'I would like to hear more about the scope before I name a figure. What range have you budgeted for this role?',
          why: 'It is one polite sentence and a direct question. Most recruiters have the number in front of them.',
        },
        {
          kind: 'example',
          title: 'If they ask again',
          text: 'From what I see for similar roles in Phoenix, I am looking at $63,000 to $70,000 base. If the rest of the package is strong, there is room to talk.',
          why: 'It rests on the market and leaves your last salary out of it.',
        },
        {
          kind: 'paragraph',
          text: 'Dodging a third time starts to look odd. Give the range and move on.',
        },
        {
          kind: 'links',
          items: [
            {
              label: 'What to do once you have an offer',
              href: '/en/blog/how-to-negotiate-a-job-offer',
            },
          ],
        },
      ],
      action: {
        label: 'Practice the money question',
        href: '/signup',
        note: 'Mock interviews with AI are on paid plans. You can rehearse your answer out loud before the call.',
        signedIn: true,
      },
    },
    {
      id: 'history',
      title: 'When they ask what you make now',
      blocks: [
        {
          kind: 'paragraph',
          text: 'There is no nationwide ban on this question. Several states have one. California, New York and Illinois all bar employers from asking applicants for their pay history, and in all three you can still be asked what you expect.',
          sourceIds: ['ca', 'ny', 'il'],
        },
        {
          kind: 'paragraph',
          text: 'What happens if you volunteer the number differs. In New York an employer may take it into account once you bring it up yourself. In Illinois the employer may not rely on it even then. The simplest habit works everywhere: do not mention it.',
          sourceIds: ['ny', 'il'],
        },
        {
          kind: 'example',
          title: 'A calm way to decline',
          text: 'I would rather talk about this role. For the responsibilities you described, I am looking for $63,000 to $70,000.',
          why: 'You answered a question about money, just not that one. Nobody has to quote a statute at a recruiter.',
        },
        {
          kind: 'paragraph',
          text: 'If you do choose to give a past salary, give the true one. A wrong figure can surface in a background check and cost you the offer.',
        },
      ],
    },
  ],
  faq: [
    {
      question: 'Should I put a number or a range?',
      answer:
        'A range when the field allows text, no wider than about 15 percent. Make sure you would accept the bottom of it, since that is the figure many employers will remember.',
    },
    {
      question: 'Will a high number get me rejected automatically?',
      answer:
        'It can. Some employers filter by that field. That is why a figure inside the posted range is safest, and why a range far above it is a sign to pick another job.',
    },
    {
      question: 'Is it OK to write “negotiable”?',
      answer:
        'Yes, when the field is optional or accepts text and the posting gives no range. If the employer asks again on the phone, have your range ready.',
    },
    {
      question: 'Can I change my number later?',
      answer:
        'Yes, if you learned something new about the job: more responsibility, travel, a weaker health plan. Say what changed when you give the new figure.',
    },
  ],
  sources: [
    {
      id: 'oews',
      title: 'Occupational Employment and Wage Statistics',
      publisher: 'US Bureau of Labor Statistics',
      url: 'https://www.bls.gov/oes/',
      date: '2026-12-21',
    },
    {
      id: 'ca',
      title: 'California Equal Pay Act: frequently asked questions',
      publisher: 'California Department of Industrial Relations',
      url: 'https://www.dir.ca.gov/dlse/california_equal_pay_act.htm',
      date: '2026-12-21',
    },
    {
      id: 'ny',
      title: 'Salary history ban: what you need to know',
      publisher: 'New York State',
      url: 'https://www.ny.gov/salary-history-ban/salary-history-ban-what-you-need-know',
      date: '2026-12-21',
    },
    {
      id: 'il',
      title: 'Equal Pay Act salary history ban FAQ',
      publisher: 'Illinois Department of Labor',
      url: 'https://labor.illinois.gov/faqs/equal-pay-act-salary-history-ban-faq.html',
      date: '2026-12-21',
    },
  ],
  related: [
    'pay-transparency-laws',
    'how-to-negotiate-a-job-offer',
    'internal-promotion-interview',
  ],
  queries: [
    'salary expectations on job application',
    'salary expectations answer',
    'salary expectations what to say',
  ],
};
