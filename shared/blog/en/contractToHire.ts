import type { LocalizedGuide } from '../../guides/localized';

/** EN, US market. New topic. BLS supplement of July 2023 read through bls.gov search excerpts on 2026-12-21. */
export const EN_CONTRACT_TO_HIRE: LocalizedGuide = {
  language: 'en',
  kind: 'blog',
  slug: 'contract-to-hire',
  title: 'Contract-to-Hire: What to Ask Before You Say Yes',
  description:
    'What contract to hire means, who employs you, how to compare it with a direct job, and eleven questions about pay, benefits and conversion to ask first.',
  h1: 'Contract-to-hire: what to ask before you say yes',
  crumb: 'Contract-to-hire',
  eyebrow: 'Job offers',
  lead: 'The “to hire” part is a hope with a date attached. Whether it happens depends on a budget you cannot see, so ask about it before you give notice anywhere else.',
  short: {
    text: 'Contract-to-hire means you work for a set period, often three to six months, usually on the payroll of a staffing agency. Then the company decides whether to hire you directly. Nothing obliges it to. Take the offer if the contract would be worth it even without the job at the end. Before you sign, find out the length, who pays you, what benefits start when, the likely permanent salary, and how many past contractors were converted.',
    table: {
      caption: 'Contract-to-hire and direct hire',
      head: ['', 'Contract-to-hire', 'Direct hire'],
      rows: [
        ['Employer at first', 'Usually the agency', 'The company'],
        ['Pay', 'Hourly', 'Salary or hourly'],
        ['Benefits', 'The agency’s, often thinner', 'The company’s'],
        ['End date', 'In the contract', 'None'],
        ['Next step', 'A second decision', 'None'],
      ],
    },
  },
  publishedAt: '2026-12-21',
  updatedAt: '2026-12-21',
  primaryAction: {
    label: 'Compare it with other openings',
    href: '/signup',
    note: 'The service scores vacancies against your resume in one list, so you can see what else fits before you commit.',
    signedIn: true,
  },
  sections: [
    {
      id: 'how',
      title: 'Who employs you and who decides',
      blocks: [
        {
          kind: 'paragraph',
          text: 'There are three parties. The agency signs your paperwork, pays you and handles taxes. The company tells you what to do. You sit in the middle, and when something goes wrong with your pay, the manager you see every day cannot fix it.',
        },
        {
          kind: 'paragraph',
          text: 'The agency bills the company more per hour than it pays you. Its contract with the company often includes a conversion fee if you are hired early, which shrinks as you log hours. That can explain why a manager who likes you says, “Let’s talk in June.”',
        },
        {
          kind: 'paragraph',
          text: 'Some offers use the phrase and mean 1099 work with no agency. That is a different deal with different taxes, so ask which one it is.',
        },
        {
          kind: 'links',
          items: [{ label: 'W-2 and 1099 offers compared', href: '/en/blog/w2-vs-1099' }],
        },
      ],
    },
    {
      id: 'questions',
      title: 'Eleven questions to ask first',
      blocks: [
        {
          kind: 'checklist',
          title: 'Ask the agency',
          items: [
            'Who is my employer, and is it W-2?',
            'What is the hourly rate, and is overtime paid?',
            'How long is the contract, and can either side end it early?',
            'Which benefits do you offer, what do they cost me and when do they start?',
            'Are holidays and sick days paid?',
            'Does the contract limit where I can work afterwards?',
          ],
        },
        {
          kind: 'checklist',
          title: 'Ask the hiring manager',
          items: [
            'Is the permanent position approved in the budget now?',
            'How many contractors on this team were hired in the last two years?',
            'What would I need to show, and by when?',
            'What is the salary range for the permanent role?',
            'Why contract first, and not a direct hire?',
          ],
        },
        {
          kind: 'paragraph',
          text: 'The second question on the manager’s list matters most. “Four of the last five” is an answer. “It really depends on the person” means they either don’t know or don’t want to say.',
        },
      ],
      action: {
        label: 'Prepare for the manager interview',
        href: '/signup',
        note: 'Paid plans include practice interviews with AI, built on your resume. They cannot tell you whether the job will become permanent.',
        signedIn: true,
      },
    },
    {
      id: 'money',
      title: 'Do the math on pay',
      blocks: [
        {
          kind: 'paragraph',
          text: 'An hourly rate looks bigger than it is. Multiply it by the hours you will be paid for, then take away what you will buy yourself.',
        },
        {
          kind: 'example',
          title: 'A worked comparison',
          text: 'Contract: $42 an hour, 40 hours, 26 weeks, no paid holidays (five fall in the period). Paid hours: 1,000. Pay: $42,000. Health plan through the agency: $520 a month, $3,120 in total.\n\nDirect job: $76,000 a year, or $38,000 for the same six months, with paid holidays, ten days off and a health plan at $150 a month, $900 in total.\n\nContract after insurance: $38,880. Direct: $37,100 plus paid time off.',
          why: 'Invented numbers. The contract comes out $1,780 ahead over six months, about a week of pay. Half a year of the direct job’s time off is worth roughly $1,460, so the two are nearly even.',
        },
        {
          kind: 'paragraph',
          text: 'Benefits are where these jobs fall short most often. In a July 2023 survey by the Bureau of Labor Statistics, 16.6 percent of temporary agency workers had health insurance from their employer, against 54.4 percent of workers in traditional arrangements.',
          sourceIds: ['bls'],
        },
        {
          kind: 'paragraph',
          text: 'You can negotiate twice. Ask for a better rate now, and agree on the permanent salary range now too. After six months of proving yourself at $42 an hour, the company will treat that figure as your price.',
        },
      ],
    },
    {
      id: 'decide',
      title: 'When to say yes',
      blocks: [
        {
          kind: 'list',
          ordered: false,
          items: [
            'You are out of work and the contract covers your bills.',
            'You are new to the field, and six months there would give you proof.',
            'The company is one you want and the budget for the job is approved.',
            'You have health insurance from a spouse or a parent.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'Leaving a permanent job for a contract is harder to justify. Do it only if the rate pays for the risk and you would be fine if they said no at the end.',
        },
      ],
    },
    {
      id: 'convert',
      title: 'If you take it, work toward the decision',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Put a note in your calendar for the halfway point. Ask the manager how it is going and whether the position is still approved. Ask again six weeks before the end. Keep a list of what you finished, with dates, since someone who has never met you may have to sign off.',
        },
        {
          kind: 'example',
          title: 'Halfway message',
          text: 'Hi Renee, I am at the midpoint of my contract, so I wanted to check in. The vendor cleanup is done and invoices now go out in two days, down from five. Is the permanent role still planned for July? If there is something you would want to see before then, I would like to start on it now.',
          why: 'It gives a result, asks about the date and invites a specific answer.',
        },
        {
          kind: 'paragraph',
          text: 'Keep applying in the meantime, quietly, from month three on. If they convert you, you have lost a few evenings. If they don’t, you are already moving.',
        },
      ],
    },
  ],
  faq: [
    {
      question: 'Is contract-to-hire a bad sign?',
      answer:
        'Not on its own. Some companies hire everyone that way. It is a bad sign when nobody can tell you whether the permanent job is funded.',
    },
    {
      question: 'Can I collect unemployment if I am not converted?',
      answer:
        'Possibly. W-2 contract work generally counts toward unemployment insurance, and rules differ by state. Some states expect you to contact the agency for a new assignment first. Check with your state agency.',
    },
    {
      question: 'How do I list contract-to-hire on a resume?',
      answer:
        'Name the company where you worked and add the agency: “Data analyst, Brightline Health (contract via Corebridge Staffing)”. Add the dates.',
    },
    {
      question: 'Can I ask to be hired directly?',
      answer:
        'Yes, and it is worth asking if you have another offer. The company may still say that its process requires a contract first.',
    },
  ],
  sources: [
    {
      id: 'bls',
      title: 'Contingent and alternative employment arrangements, July 2023',
      publisher: 'US Bureau of Labor Statistics',
      url: 'https://www.bls.gov/news.release/conemp.nr0.htm',
      date: '2024-11-08',
    },
  ],
  related: ['w2-vs-1099', 'how-to-negotiate-a-job-offer', 'questions-to-ask-in-an-interview'],
  queries: ['contract to hire', 'contract to hire meaning', 'contract to hire vs direct hire'],
};
