import type { LocalizedGuide } from '../../guides/localized';

/** EN, US market. New topic. IRS pages opened on 2026-12-21; DOL rule effective 2027-01-22. General information, not tax advice. */
export const EN_W2_VS_1099: LocalizedGuide = {
  language: 'en',
  kind: 'blog',
  slug: 'w2-vs-1099',
  title: 'W-2 vs. 1099: How to Compare Two Job Offers',
  description:
    'W2 vs 1099 for a worker choosing between offers: who pays which taxes, what benefits are worth, a worked rate calculation and signs of a wrong label.',
  h1: 'W-2 vs. 1099: how to compare two job offers',
  crumb: 'W-2 vs. 1099',
  eyebrow: 'Job offers',
  lead: 'Two offers pay “fifty dollars an hour”. One of them is worth about a fifth less, and the letter will not mention it.',
  short: {
    text: 'W-2 means you are an employee: the company withholds taxes and pays half of Social Security and Medicare. A 1099 means you are self-employed: you pay both halves, 15.3 percent on most of your net earnings, make your own estimated payments and buy your own insurance. To match a W-2 salary, a 1099 rate often has to be 20 to 40 percent higher per hour, depending on the benefits you give up. Work it out with your own numbers before you compare.',
    table: {
      caption: 'Who handles what',
      head: ['', 'W-2 employee', '1099 contractor'],
      rows: [
        ['Social Security and Medicare', 'You 7.65%, employer 7.65%', 'You 15.3%'],
        ['Income tax', 'Withheld from each check', 'You pay in four installments'],
        ['Overtime and minimum wage', 'Covered, with exceptions', 'Not covered'],
        ['Unemployment insurance', 'Usually covered', 'Usually not'],
        [
          'Health plan, time off, 401(k) match',
          'If the employer offers them',
          'You pay for your own',
        ],
      ],
    },
  },
  publishedAt: '2026-12-21',
  updatedAt: '2026-12-21',
  primaryAction: {
    label: 'Find more offers to compare',
    href: '/signup',
    note: 'The service scores vacancies against your resume and shows pay when it is published. It gives no tax advice.',
    signedIn: true,
  },
  sections: [
    {
      id: 'taxes',
      title: 'The tax difference in plain numbers',
      blocks: [
        {
          kind: 'paragraph',
          text: 'An employee pays 7.65 percent of wages for Social Security and Medicare, and the employer pays the same again. A self-employed person pays both parts: 12.4 percent for Social Security, up to an annual limit, and 2.9 percent for Medicare. The IRS lets you deduct the employer half when you calculate income tax, which softens it a little.',
          sourceIds: ['se'],
        },
        {
          kind: 'paragraph',
          text: 'Nobody withholds anything from a 1099 payment. If you expect to owe $1,000 or more for the year, you generally have to make estimated payments in four installments, and there can be a penalty for paying late. People who skip this in their first year meet the whole bill in April.',
          sourceIds: ['est'],
        },
        {
          kind: 'paragraph',
          text: 'There is an upside. A contractor pays tax on profit, so ordinary business costs such as software, equipment and part of a home office may reduce it. Keep receipts from the first day.',
        },
      ],
    },
    {
      id: 'math',
      title: 'Turn a salary into a contractor rate',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Add up what the W-2 job gives you. Divide by the hours you could bill in a year, which is fewer than 2,080, because vacations, sick days and gaps between projects are unpaid.',
        },
        {
          kind: 'example',
          title: 'What rate matches a $76,000 job?',
          text: 'Salary: $76,000\nEmployer’s half of payroll tax, 7.65%: $5,814\nHealth plan the employer pays for: $7,200\n401(k) match, 4%: $3,040\nTotal: $92,054\n\nBillable hours: 1,800\nRate needed: about $51 an hour',
          why: 'The salary alone comes to $36.54 an hour over 2,080 hours, so the contractor needs about 40 percent more. The health plan figure is an assumption; put in your own.',
        },
        {
          kind: 'paragraph',
          text: 'With no health plan and no match, the same sum gives about $45, or 24 percent more. That is why rules of thumb disagree: they assume different benefits.',
        },
      ],
      action: {
        label: 'Keep both offers in view',
        href: '/signup',
        note: 'Your applications stay in one list with their status and documents, so dates and terms do not get lost.',
        signedIn: true,
      },
    },
    {
      id: 'which',
      title: 'Which one suits you',
      blocks: [
        {
          kind: 'list',
          ordered: false,
          items: [
            'W-2 if you need health insurance, a mortgage soon, or income you can predict.',
            'W-2 if this would be your only client and they set your hours.',
            '1099 if you have two or more clients, or want them.',
            '1099 if you have insurance through a spouse and a few months of savings.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'Lenders often want to see two years of self-employment before they count that income in full. If you plan to buy a home next year, ask the lender before you switch.',
        },
        {
          kind: 'links',
          items: [
            { label: 'Contract-to-hire: questions to ask', href: '/en/blog/contract-to-hire' },
            {
              label: 'Negotiating the offer you prefer',
              href: '/en/blog/how-to-negotiate-a-job-offer',
            },
          ],
        },
      ],
    },
    {
      id: 'label',
      title: 'When the 1099 label is wrong',
      blocks: [
        {
          kind: 'paragraph',
          text: 'A company cannot make you a contractor by calling you one. The IRS looks at the whole relationship in three areas: whether the company controls how you work, who controls the money side, and what the relationship looks like, including benefits and how long it lasts.',
          sourceIds: ['irs'],
        },
        {
          kind: 'checklist',
          title: 'Signs that you may be an employee',
          items: [
            'they set your hours and you need permission for a day off;',
            'you use their laptop, email address and tools;',
            'you cannot send someone else or work for others;',
            'the work is ongoing with no end date;',
            'they train you in how to do it.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'For minimum wage and overtime, the Department of Labor applies its own test. A new federal rule takes effect on January 22, 2027. It puts most weight on two things: how much control you have over the work, and whether you can make a profit or a loss through your own initiative or investment. State tests can be stricter.',
          sourceIds: ['dol'],
        },
        {
          kind: 'example',
          title: 'Asking before you sign',
          text: 'I noticed this is set up as 1099, with fixed hours and your equipment. Would you consider bringing me on as W-2, either directly or through an agency? If it has to be 1099, I would need $51 an hour to cover taxes and insurance.',
          why: 'It points to the mismatch without accusing anyone, and it offers two ways forward.',
        },
        {
          kind: 'paragraph',
          text: 'If you already work this way and think the label is wrong, you can ask the IRS for a determination or contact your state labor department. This page is general information. For your own taxes, talk to a tax professional.',
        },
      ],
    },
  ],
  faq: [
    {
      question: 'Is W-2 or 1099 better for an employee?',
      answer:
        'W-2 is usually better if the hourly figures are equal, because the employer pays part of the tax and may add benefits. A 1099 can win if the rate is high enough and you have several clients.',
    },
    {
      question: 'How much should I set aside for taxes on 1099 income?',
      answer:
        'Many people start with 25 to 30 percent of each payment and adjust after working through Form 1040-ES. Your state and total income can change that a lot.',
    },
    {
      question: 'Can I have both a W-2 job and 1099 work?',
      answer:
        'Yes. Check your employment agreement for limits on outside work. You can also raise the withholding at your W-2 job to cover tax on the side income.',
    },
    {
      question: 'Do 1099 contractors get unemployment benefits?',
      answer:
        'Regular state unemployment insurance usually does not cover them, because no employer paid into it for their work. If you think you were misclassified, apply and explain.',
    },
  ],
  sources: [
    {
      id: 'se',
      title: 'Self-employment tax (Social Security and Medicare taxes)',
      publisher: 'Internal Revenue Service',
      url: 'https://www.irs.gov/businesses/small-businesses-self-employed/self-employment-tax-social-security-and-medicare-taxes',
      date: '2026-12-21',
    },
    {
      id: 'est',
      title: 'Estimated taxes',
      publisher: 'Internal Revenue Service',
      url: 'https://www.irs.gov/businesses/small-businesses-self-employed/estimated-taxes',
      date: '2026-12-21',
    },
    {
      id: 'irs',
      title: 'Independent contractor (self-employed) or employee?',
      publisher: 'Internal Revenue Service',
      url: 'https://www.irs.gov/businesses/small-businesses-self-employed/independent-contractor-self-employed-or-employee',
      date: '2026-12-21',
    },
    {
      id: 'dol',
      title:
        'Final rule: employee or independent contractor status under the Fair Labor Standards Act',
      publisher: 'US Department of Labor',
      url: 'https://www.dol.gov/agencies/whd/flsa/misclassification/2026rulemaking',
      date: '2026-11-19',
    },
  ],
  related: [
    'contract-to-hire',
    'how-to-negotiate-a-job-offer',
    'salary-expectations-on-application',
  ],
  queries: ['w2 vs 1099', 'w2 vs 1099 which is better for employee', 'w2 vs 1099 taxes'],
};
