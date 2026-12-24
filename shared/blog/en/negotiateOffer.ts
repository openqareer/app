import type { LocalizedGuide } from '../../guides/localized';

/** EN, US market. New topic. Pew and IRS pages opened on 2026-12-21. */
export const EN_NEGOTIATE_OFFER: LocalizedGuide = {
  language: 'en',
  kind: 'blog',
  slug: 'how-to-negotiate-a-job-offer',
  title: 'How to Negotiate Salary After a Job Offer',
  description:
    'How to negotiate salary after a job offer: what to do in the first day, an email and a phone script, what to ask for besides base pay and when to stop.',
  h1: 'How to negotiate salary after a job offer',
  crumb: 'Negotiate a job offer',
  eyebrow: 'Offer',
  lead: 'Between the offer and your yes there are a few days when the company has already picked you and you have not picked it yet. That is when to ask.',
  short: {
    text: 'Thank them, ask for the offer in writing and ask for two or three days. Compare the whole package with your own number. Then make one request: a specific figure, one reason tied to the job, and a clear signal that you want to say yes. Do it by phone if you can, and confirm by email. If the base cannot move, ask about a signing bonus, a start date or an early pay review.',
    table: {
      caption: 'What can move besides base pay',
      head: ['Item', 'Ask'],
      rows: [
        ['Signing bonus', 'One payment to cover what you leave behind'],
        ['Bonus', 'Target percent, and what was paid last year'],
        ['Equity', 'Number of shares, vesting, latest valuation'],
        ['Time off', 'Extra days, or a trip already booked'],
        ['401(k) match', 'The match, and when it becomes yours'],
        ['Review date', 'A pay review at six months, in writing'],
      ],
    },
  },
  publishedAt: '2026-12-21',
  updatedAt: '2026-12-24',
  primaryAction: {
    label: 'Keep your offers and dates in one place',
    href: '/signup',
    note: 'The service keeps each application with its status and materials. Help with preparing for an offer negotiation is part of the Pro and Max plans.',
    signedIn: true,
  },
  sections: [
    {
      id: 'does-it-work',
      title: 'Does asking work?',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Often, at least in part. The Pew Research Center asked US workers about the last time they were hired. Most had not asked for more. Of those who did, 28 percent got what they asked for, 38 percent got something in between, and 35 percent got the original offer. Women who asked were more likely than men to be told no, 38 percent against 31.',
          sourceIds: ['pew'],
        },
        {
          kind: 'paragraph',
          text: 'So two out of three people who asked ended up with more. The survey does not say that anyone lost the offer. It can happen, usually after a hostile message or a fourth round of demands, and a polite single request is a different thing.',
          sourceIds: ['pew'],
        },
      ],
    },
    {
      id: 'first-day',
      title: 'The first day: say thank you and nothing else',
      blocks: [
        {
          kind: 'paragraph',
          text: 'The call will be cheerful and there will be a pause after the number. Do not fill it with yes, and do not fill it with a counteroffer either.',
        },
        {
          kind: 'example',
          title: 'On the phone',
          text: 'Thank you, I am really pleased. Could you send me the full offer in writing, including the bonus and benefits? I would like to go through it properly and come back to you by Thursday.',
          why: 'It shows interest, gets the details on paper and sets a date that you chose.',
        },
        {
          kind: 'paragraph',
          text: 'When the letter arrives, add it up. A job at $85,000 with a health plan that costs you $450 a month and no retirement match can be worth less than one at $80,000 with cheap insurance and a 5 percent match. Put both offers, or the offer and your current job, side by side in dollars per year.',
        },
        {
          kind: 'checklist',
          title: 'Look for in the letter',
          items: [
            'base pay and how often you are paid;',
            'bonus: target, conditions, whether the first year is prorated;',
            'health premium for you and your family, and the start date;',
            '401(k) match and vesting schedule;',
            'paid time off, and what happens to it when you leave;',
            'non-compete, repayment clauses and anything contingent on a background check.',
          ],
        },
      ],
    },
    {
      id: 'the-ask',
      title: 'Make one request, with one reason',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Pick a figure you can explain. The posted range, two similar postings or a second offer are all good reasons. Your rent is not, however true it is.',
        },
        {
          kind: 'example',
          title: 'Phone script',
          text: 'I have read the offer and I want to take this job. There is one thing I would like to work on. The posting went up to $92,000, and I bring the Salesforce migration experience you said was hard to find. Could you do $90,000 on the base? If that works, I will sign today.',
          why: 'It has a number, a reason taken from their own posting, and a promise that ends the process. Then you stop talking.',
        },
        {
          kind: 'example',
          title: 'Email version',
          text: 'Subject: Offer for the CRM manager role\n\nHi Jordan,\n\nThank you for the offer. I would like to join the team, and I have one question before I sign. Given the posted range and the migration work we discussed, could the base be $90,000 instead of $84,000? Everything else looks good to me.\n\nI can talk today or tomorrow after 2.\n\nSam',
          why: 'The recruiter can forward it to the person with the budget without rewriting a word.',
        },
        {
          kind: 'compare',
          weak: 'I was expecting more. Is there any flexibility on the salary?',
          strong:
            'Could the base be $90,000? That is inside your posted range, and it reflects the migration work.',
        },
      ],
      action: {
        label: 'Rehearse the call before you make it',
        href: '/signup',
        note: 'Practice conversations with AI are on paid plans. They help you say the number out loud.',
        signedIn: true,
      },
    },
    {
      id: 'answers',
      title: 'What they may answer',
      blocks: [
        {
          kind: 'paragraph',
          text: '“Let me check” is the usual one. Wait. Do not send a softer version the next morning because the silence is uncomfortable.',
        },
        {
          kind: 'paragraph',
          text: '“We can do $87,000.” If that is above your walk-away number, take it. If you need something else, trade once: “I can say yes to $87,000 with a $3,000 signing bonus.”',
        },
        {
          kind: 'paragraph',
          text: '“This is our best offer.” Believe it the first time and move to things outside the salary budget: a signing bonus, extra days off, a later start, a review at six months with the criteria in writing. If the answer is still no, you have the facts you need to decide.',
        },
        {
          kind: 'paragraph',
          text: 'About retirement money: you can put up to $24,500 of your own pay into a 401(k) in 2026 and $25,500 in 2027, more if you are 50 or older, and the employer’s match comes on top of that. A match of 4 percent on $87,000 is $3,480 a year, more than the $3,000 between $84,000 and $87,000 in the example above.',
          sourceIds: ['irs'],
        },
      ],
    },
    {
      id: 'mistakes',
      title: 'Ways to hurt your own case',
      blocks: [
        {
          kind: 'list',
          ordered: false,
          items: [
            'Inventing a second offer. They may ask for the letter, or tell you to take it.',
            'Negotiating by list: base, title, laptop, parking. Choose what matters.',
            'Saying yes and coming back with a request two days later.',
            'Quitting your current job before you have a signed letter and any background check has cleared.',
          ],
        },
        {
          kind: 'links',
          items: [
            {
              label: 'Naming a range before the offer',
              href: '/en/blog/salary-expectations-on-application',
            },
            { label: 'What each OpenQareer plan includes', href: '/en/tariffs' },
          ],
        },
      ],
    },
  ],
  faq: [
    {
      question: 'How much more should I ask for?',
      answer:
        'Enough to matter and still inside the range for the job. If the offer is near the bottom of the posted range, the upper half is a fair target. If it is already at the top, ask for something other than base.',
    },
    {
      question: 'Can a company withdraw an offer because I negotiated?',
      answer:
        'It is legal in most cases, and it is uncommon after one polite request. Repeated demands or a hostile tone raise the risk.',
    },
    {
      question: 'Is it better to negotiate by phone or by email?',
      answer:
        'The phone is faster and friendlier. Email is fine if you freeze on calls. Either way, get the final terms in writing before you sign.',
    },
    {
      question: 'Should I negotiate my first job offer?',
      answer:
        'Yes, with modest expectations. Entry-level pay is often fixed, so a start date, a relocation payment or a six-month review may be easier to get.',
    },
  ],
  sources: [
    {
      id: 'pew',
      title: 'When negotiating starting salaries, most US women and men don’t ask for higher pay',
      publisher: 'Pew Research Center',
      url: 'https://www.pewresearch.org/short-reads/2023/04/05/when-negotiating-starting-salaries-most-us-women-and-men-dont-ask-for-higher-pay/',
      date: '2023-04-05',
    },
    {
      id: 'irs',
      title: '401(k) limit increases to $25,500 for 2027, IRA limit remains $7,500',
      publisher: 'Internal Revenue Service',
      url: 'https://www.irs.gov/newsroom/401k-limit-increases-to-25500-for-2027-ira-limit-remains-7500',
      date: '2026-11-12',
    },
  ],
  related: ['salary-expectations-on-application', 'two-weeks-notice', 'job-offer-rescinded'],
  queries: [
    'how to negotiate salary after job offer',
    'salary negotiation email',
    'salary negotiation script',
  ],
};
