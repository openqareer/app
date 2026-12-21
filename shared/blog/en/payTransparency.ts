import type { LocalizedGuide } from '../../guides/localized';

/** EN, US market. New topic. State sources checked on 2026-12-21; recheck the table on every update. */
export const EN_PAY_TRANSPARENCY: LocalizedGuide = {
  language: 'en',
  kind: 'blog',
  slug: 'pay-transparency-laws',
  title: 'Pay Transparency Laws by State: Where Ranges Are Required',
  description:
    'Pay transparency laws by state for job seekers: 14 states we confirmed plus DC where ads must show pay, who is covered and what to do if it is missing.',
  h1: 'Pay transparency laws by state: where salary ranges are required',
  crumb: 'Pay transparency laws',
  eyebrow: 'Pay',
  lead: 'If you live in Ohio and the job is remote, a Colorado law may still put the salary in the ad. Knowing which states require it saves you a few pointless interviews.',
  short: {
    text: 'We confirmed 14 states, plus Washington, DC, that require a pay range in job postings, some only from employers above a certain size: California, Colorado, Connecticut, Hawaii, Illinois, Maine, Maryland, Massachusetts, Minnesota, New Jersey, New York, Vermont, Virginia and Washington. Delaware follows in September 2027. Other lists may count more. There is no federal rule for private employers. If a covered posting has no range, ask the recruiter for it, and you can report it to the state.',
    table: {
      caption: 'Where the posting must show a range, checked December 21, 2026',
      head: ['State or district', 'Which employers', 'Since'],
      rows: [
        ['California', '15 or more employees', 'January 2023'],
        ['Colorado', 'Any employer with staff in Colorado', 'January 2021'],
        ['Connecticut', 'Employers of any size', 'October 2026'],
        ['Hawaii', '50 or more employees', 'January 2024'],
        ['Illinois', '15 or more employees', 'January 2025'],
        ['Maine', '10 or more employees', 'July 2026'],
        ['Maryland', 'Public and private employers', 'October 2024'],
        ['Massachusetts', '25 or more employees', 'October 2025'],
        ['Minnesota', '30 or more employees', 'January 2025'],
        ['New Jersey', 'Most employers', 'June 2025'],
        ['New York', '4 or more employees', 'September 2023'],
        ['Vermont', '5 or more employees', 'July 2025'],
        ['Virginia', 'All job postings', 'July 2026'],
        ['Washington', '15 or more employees', 'January 2023'],
        ['Washington, DC', 'One or more employees in the District', 'June 2024'],
      ],
    },
  },
  publishedAt: '2026-12-21',
  updatedAt: '2026-12-21',
  primaryAction: {
    label: 'See published pay next to the match',
    href: '/signup',
    note: 'Vacancy cards show the pay when the employer has published it, along with how the job matches your resume.',
    signedIn: true,
  },
  sections: [
    {
      id: 'covers',
      title: 'What the laws make employers show',
      blocks: [
        {
          kind: 'paragraph',
          text: 'The core is the same everywhere: a minimum and a maximum that the employer expects, in good faith, to pay. Illinois explains that the range should run from the lowest to the highest pay the employer believes it might offer for that job. Minnesota says a range may not be open-ended, so “$60,000 and up” does not do it there.',
          sourceIds: ['il', 'mn'],
        },
        {
          kind: 'paragraph',
          text: 'The employer sizes and dates in the table come from state pages, statutes and one law firm’s summary, all listed at the end. Virginia’s labor department says the rule covers all job postings in the state; New Jersey’s business portal says most employers. Delaware’s law was signed in September 2025 and starts two years later.',
          sourceIds: ['ct', 'cooley', 'dc', 'dclaw', 'hi', 'me', 'ma', 'nj', 'vt', 'va', 'de'],
        },
        {
          kind: 'paragraph',
          text: 'Some states add more. Colorado, Connecticut, Illinois, Maryland, Minnesota and Washington also want a general description of benefits. Colorado requires the ad to say how and by when to apply.',
          sourceIds: ['co', 'cooley', 'il', 'md', 'mn', 'wa'],
        },
        {
          kind: 'paragraph',
          text: 'Other places have rules of a different kind. In some, the employer has to give the range only when you ask or when it makes an offer. Nevada and Rhode Island are the examples: they have pay disclosure laws, but we could not open the current official text, so they are not in the table. A few cities have rules of their own.',
        },
      ],
    },
    {
      id: 'remote',
      title: 'Remote jobs and the state that counts',
      blocks: [
        {
          kind: 'paragraph',
          text: 'As a rule, what matters is where the work can be done, along with whether the employer has people in the state. Illinois also covers work done elsewhere if you report to a supervisor or office in Illinois. Maryland’s law applies when the job will be performed at least partly in the state.',
          sourceIds: ['il', 'md'],
        },
        {
          kind: 'paragraph',
          text: 'This gives you a trick. When a remote posting has no pay, look for the same job at the same company listed in Denver or New York. The range is often there, sometimes marked “for Colorado applicants”. Pay may vary by location, so treat it as a clue.',
        },
      ],
    },
    {
      id: 'read',
      title: 'How to read a posted range',
      blocks: [
        {
          kind: 'list',
          ordered: false,
          items: [
            'A narrow range, say $72,000 to $80,000, is usually a budget. Expect an offer inside it.',
            'A wide one, $70,000 to $160,000, often covers several levels. Ask which level this opening is.',
            'The top is seldom where new people start. Plan on the middle unless you exceed the requirements.',
            'Check whether it means base pay only. Bonus and stock may come on top.',
          ],
        },
        {
          kind: 'compare',
          weak: 'I saw your range goes to $160,000, so that is what I expect.',
          strong:
            'The posting shows $70,000 to $160,000. Which part of that range is budgeted for this level?',
        },
        {
          kind: 'links',
          items: [
            {
              label: 'Choosing your own figure for the form',
              href: '/en/blog/salary-expectations-on-application',
            },
            {
              label: 'Using the range when you negotiate',
              href: '/en/blog/how-to-negotiate-a-job-offer',
            },
          ],
        },
      ],
      action: {
        label: 'Rank openings by fit before you ask about pay',
        href: '/signup',
        note: 'The match score is our estimate based on your resume and the vacancy. The employer does not see it.',
        signedIn: true,
      },
    },
    {
      id: 'missing',
      title: 'When the range is missing',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Ask first. The posting may have been copied from another site that dropped the pay line.',
        },
        {
          kind: 'example',
          title: 'Two sentences to the recruiter',
          text: 'Hi Nadia, I am interested in the logistics planner role in Albany. The posting I saw did not list a pay range. Could you send it to me before we schedule a call?',
          why: 'It names the job and place and asks for one thing. There is no need to quote the law in the first message.',
        },
        {
          kind: 'paragraph',
          text: 'In California you are entitled to the pay scale for the job when you make a reasonable request. New York takes complaints from anyone who believes a covered posting left the range out, and other states have similar forms at their labor department or attorney general.',
          sourceIds: ['ca', 'ny'],
        },
        {
          kind: 'paragraph',
          text: 'Decide whether you want the job before you decide whether to complain. You can do both, in that order.',
        },
      ],
    },
  ],
  faq: [
    {
      question: 'Is there a federal pay transparency law?',
      answer:
        'Not for private job postings. Bills have been introduced in Congress. For now the rules come from states and some cities.',
    },
    {
      question: 'Does Texas or Florida require salary ranges in job ads?',
      answer:
        'Neither was among the statewide laws we found on December 21, 2026. A national employer may still publish the range there because it does so everywhere.',
    },
    {
      question: 'Can an employer offer less than the posted range?',
      answer:
        'The posted range has to be a good-faith estimate, and the final offer can sometimes differ. If an offer comes in below it, ask what changed.',
    },
    {
      question: 'Can they still ask what I earn now?',
      answer:
        'In some states, no. Many of the same states also restrict questions about pay history. You can always answer with the range you are looking for.',
    },
  ],
  sources: [
    {
      id: 'ca',
      title: 'California Equal Pay Act: frequently asked questions',
      publisher: 'California Department of Industrial Relations',
      url: 'https://www.dir.ca.gov/dlse/california_equal_pay_act.htm',
      date: '2026-12-21',
    },
    {
      id: 'co',
      title: 'Equal Pay for Equal Work Act',
      publisher: 'Colorado Department of Labor and Employment',
      url: 'https://cdle.colorado.gov/dlss/labor-laws-by-topic/equal-pay-for-equal-work-act',
      date: '2026-12-21',
    },
    {
      id: 'ct',
      title: 'Public Act No. 26-12',
      publisher: 'Connecticut General Assembly',
      url: 'https://www.cga.ct.gov/2026/act/Pa/pdf/2026PA-00012-R00HB-05003-PA.PDF',
      date: '2026-05-11',
    },
    {
      id: 'cooley',
      title: 'New state pay transparency laws: Virginia, Maine, Connecticut and Delaware',
      publisher: 'Cooley',
      url: 'https://www.cooley.com/news/insight/2026/2026-07-06-show-me-the-money-or-the-wage-range-new-state-pay-transparency-laws',
      date: '2026-07-06',
    },
    {
      id: 'dc',
      title: 'Section 32-1453.01, employer disclosures',
      publisher: 'Code of the District of Columbia',
      url: 'https://code.dccouncil.gov/us/dc/council/code/sections/32-1453.01',
      date: '2026-12-21',
    },
    {
      id: 'dclaw',
      title: 'D.C. Law 25-138, Wage Transparency Omnibus Amendment Act of 2023',
      publisher: 'Council of the District of Columbia',
      url: 'https://code.dccouncil.gov/us/dc/council/laws/25-138',
      date: '2026-12-21',
    },
    {
      id: 'hi',
      title: 'Act 203 pay transparency FAQs',
      publisher: 'Hawaii Civil Rights Commission',
      url: 'https://labor.hawaii.gov/hcrc/files/2023/11/Act-203-Pay-Transparency-FAQs.pdf',
      date: '2026-12-21',
    },
    {
      id: 'il',
      title: 'Equal Pay Act salary transparency FAQ',
      publisher: 'Illinois Department of Labor',
      url: 'https://labor.illinois.gov/faqs/equal-pay-act-salary-transparency-faq.html',
      date: '2026-12-21',
    },
    {
      id: 'me',
      title: 'Labor standards: legislative changes and enforcement updates',
      publisher: 'Maine Department of Labor',
      url: 'https://www.maine.gov/labor/docs/2026/bls/BLSLaborStandardsLawsWebinar.pdf',
      date: '2026-12-21',
    },
    {
      id: 'md',
      title: 'Understanding Maryland’s new wage laws',
      publisher: 'Maryland Department of Labor',
      url: 'https://www.labor.maryland.gov/labor/wages/esswebinarnewwagelaws.pdf',
      date: '2026-12-21',
    },
    {
      id: 'ma',
      title: 'Pay transparency in Massachusetts',
      publisher: 'Commonwealth of Massachusetts',
      url: 'https://www.mass.gov/info-details/pay-transparency-in-massachusetts',
      date: '2026-12-21',
    },
    {
      id: 'mn',
      title: 'Section 181.173, salary ranges required in job postings',
      publisher: 'Minnesota Revisor of Statutes',
      url: 'https://www.revisor.mn.gov/statutes/cite/181.173',
      date: '2026-12-21',
    },
    {
      id: 'nj',
      title: 'Important update for employers: pay and benefits transparency',
      publisher: 'Business.NJ.gov',
      url: 'https://business.nj.gov/recent/important-update-for-employers',
      date: '2025-06-20',
    },
    {
      id: 'ny',
      title: 'Pay transparency',
      publisher: 'New York State Department of Labor',
      url: 'https://dol.ny.gov/pay-transparency',
      date: '2026-12-21',
    },
    {
      id: 'vt',
      title: 'Pay ranges in job advertisements',
      publisher: 'State of Vermont',
      url: 'https://workplacesforall.vermont.gov/insights/pay-ranges-job-advertisements',
      date: '2026-12-21',
    },
    {
      id: 'va',
      title: 'Employment law updates beginning July 1, 2026',
      publisher: 'Virginia Department of Labor and Industry',
      url: 'https://doli.virginia.gov/2026/07/01/employment-law-updates-new-legislation-protecting-virginia-workers-applies-beginning-july-1-2026/',
      date: '2026-07-01',
    },
    {
      id: 'wa',
      title: 'Equal Pay and Opportunities Act',
      publisher: 'Washington State Department of Labor and Industries',
      url: 'https://www.lni.wa.gov/workers-rights/wages/equal-pay-opportunities-act/',
      date: '2026-12-21',
    },
    {
      id: 'de',
      title: 'House Substitute 2 for House Bill 105',
      publisher: 'Delaware General Assembly',
      url: 'https://legis.delaware.gov/BillDetail/142429',
      date: '2026-12-21',
    },
  ],
  related: [
    'salary-expectations-on-application',
    'how-to-negotiate-a-job-offer',
    'questions-to-ask-in-an-interview',
  ],
  queries: ['pay transparency laws by state', 'pay transparency law', 'pay transparency states'],
};
