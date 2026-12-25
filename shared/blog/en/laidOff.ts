import type { LocalizedGuide } from '../../guides/localized';

/** EN, US market. New topic. Law and benefits: federal pages opened on 2026-12-21. */
export const EN_LAID_OFF: LocalizedGuide = {
  language: 'en',
  kind: 'blog',
  slug: 'laid-off-what-to-do',
  title: 'Laid Off: What to Do in the First Two Weeks',
  description:
    'A day-by-day list for the first two weeks after a layoff in the US: unemployment claim, severance papers, health insurance, final pay and the search.',
  h1: 'Laid off: what to do in the first two weeks',
  crumb: 'Laid off: what to do',
  eyebrow: 'Job loss',
  lead: 'Laid off? A few things have deadlines, and most of them have nothing to do with your resume. Take care of those first and the search can wait a few days.',
  short: {
    text: 'File for unemployment in the first days, in the state where you worked. Do not sign the severance agreement on the spot. Find out the date your health coverage ends, because you have a limited window to replace it. Save your own files and contacts while you still can. Then, in week two, start the search with the people you already know.',
    table: {
      caption: 'Deadlines that matter',
      head: ['What', 'When'],
      rows: [
        ['Unemployment claim', 'As soon as you are out of work'],
        [
          'Severance agreement, if you are 40 or older',
          'At least 21 days to consider, 45 in a group layoff',
        ],
        ['Marketplace health plan', 'Within 60 days of losing job coverage'],
        ['COBRA election', 'At least 60 days, see your notice'],
      ],
    },
  },
  publishedAt: '2026-12-21',
  updatedAt: '2026-12-24',
  primaryAction: {
    label: 'See which roles your experience supports',
    href: '/signup',
    note: 'The service reads your resume and shows roles your experience already supports and the skills that are missing.',
    signedIn: true,
  },
  sections: [
    {
      id: 'day-one',
      title: 'Day one: take the papers, sign nothing',
      blocks: [
        {
          kind: 'paragraph',
          text: 'You will probably be handed a packet and asked if you have questions. You will not, because your head is elsewhere. Ask for everything in writing and for a name you can email next week.',
        },
        {
          kind: 'checklist',
          title: 'Leave the meeting knowing',
          items: [
            'your official last day, and whether it is recorded as a layoff;',
            'the date your health insurance ends;',
            'when the final paycheck arrives and whether unused vacation is in it;',
            'what happens to your 401(k), stock and any bonus already earned;',
            'the deadline for signing the severance agreement;',
            'who confirms your employment when a new employer calls.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'Save what belongs to you: pay stubs, performance reviews, benefits documents, phone numbers of colleagues. Leave company files where they are. A folder of client data on your personal laptop can cost you the severance.',
        },
        {
          kind: 'paragraph',
          text: 'Federal law does not require the final paycheck to come right away, though some states do. Your state labor department has the rule.',
          sourceIds: ['lastpay'],
        },
      ],
    },
    {
      id: 'unemployment',
      title: 'Days one to three: file for unemployment',
      blocks: [
        {
          kind: 'paragraph',
          text: 'File with the program in the state where you worked, which may not be the one you live in. The Department of Labor says to contact it as soon as possible, and that the first payment usually takes two to three weeks. Every week you wait to file pushes that back.',
          sourceIds: ['ui'],
        },
        {
          kind: 'paragraph',
          text: 'The benefit is for people who lost work through no fault of their own, and each state sets its own conditions. Severance can affect the timing in some states. File anyway and report the severance on the form, and the agency will decide what counts.',
          sourceIds: ['ui'],
        },
      ],
    },
    {
      id: 'severance',
      title: 'Week one: read the severance agreement slowly',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Employers do not owe severance under the federal Fair Labor Standards Act. It is an exchange: they pay, and you usually give up the right to sue. That is why the paper deserves a careful read.',
          sourceIds: ['severance'],
        },
        {
          kind: 'paragraph',
          text: 'If you are 40 or older and the agreement waives age claims, federal law gives you at least 21 days to consider it, or 45 if you are part of a group layoff, plus seven days to change your mind after signing. Under 40 there is no such federal clock, but you can still ask for more time in writing.',
          sourceIds: ['eeoc'],
        },
        {
          kind: 'example',
          title: 'Asking for time and for changes',
          text: 'Thank you for sending the agreement. I would like until Friday the 16th to review it with an attorney. I also have two questions: could the company cover my health premium through the end of next month, and could the letter state that my position was eliminated?',
          why: 'It sets a date, asks for two specific things and stays polite. Many people never ask, because they assume the packet is fixed.',
        },
        {
          kind: 'paragraph',
          text: 'Large employers may also owe notice. The federal WARN Act generally covers companies with 100 or more employees and calls for 60 calendar days of written notice before a plant closing that costs 50 or more people their jobs at one site. It also covers a mass layoff at one site of 500 or more people, or of 50 to 499 if they are at least a third of the workforce there. Part-time workers are left out of these counts. There are exceptions, and some states have their own version. If you think it applied to you, ask an employment lawyer or your state labor department.',
          sourceIds: ['warn', 'warnguide'],
        },
      ],
    },
    {
      id: 'health',
      title: 'Week one: choose between COBRA and the Marketplace',
      blocks: [
        {
          kind: 'paragraph',
          text: 'COBRA keeps your current plan. It applies to employers with 20 or more employees, and you can be charged the full premium plus 2 percent. You get at least 60 days to decide, and after a job loss the coverage usually lasts up to 18 months. The Marketplace plan is a new plan, and its price depends on your income this year. You have to apply within 60 days of losing coverage.',
          sourceIds: ['cobra', 'cobraguide', 'marketplace'],
        },
        {
          kind: 'paragraph',
          text: 'Compare them on two numbers: the monthly premium and how much of this year’s deductible you have already paid. If it is November and the deductible is met, the expensive COBRA month may be the cheaper one. In January that argument is gone.',
        },
      ],
    },
    {
      id: 'week-two',
      title: 'Week two: start with people, then postings',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Write to ten people before you write to ten companies. Former managers and colleagues who left before you are the best start: they know your work and they are already somewhere else.',
        },
        {
          kind: 'example',
          title: 'A message to a former colleague',
          text: 'Hi Dana, my team at Acme was cut last week, me included. I am looking for billing or revenue operations roles, remote or in Denver. If your company is hiring, or you know who is, I would be glad of a name. And how is the new job going?',
          why: 'It says what happened in half a sentence and gives a role and a place, so Dana can think of a specific person.',
        },
        {
          kind: 'paragraph',
          text: 'Then fix the top half of your resume, set two or three job alerts and decide how many hours a day the search gets. On the resume, the layoff needs one line at most.',
        },
        {
          kind: 'links',
          items: [
            {
              label: 'How to explain a gap in your resume',
              href: '/en/blog/how-to-explain-a-gap-in-your-resume',
            },
            {
              label: 'Setting up LinkedIn search and alerts',
              href: '/en/blog/linkedin-job-search',
            },
          ],
        },
      ],
      action: {
        label: 'Collect matching vacancies in one place',
        href: '/signup',
        note: 'The service gathers vacancies from company job boards and open feeds, merges duplicates and scores each one against your resume.',
        signedIn: true,
      },
    },
  ],
  faq: [
    {
      question: 'What is the difference between being laid off and being fired?',
      answer:
        'A layoff means the job went away: a budget cut, a merger, a closed office. Being fired is about you, your performance or conduct. It matters for unemployment benefits and for how you answer the question in interviews.',
    },
    {
      question: 'Can I collect unemployment if I received severance?',
      answer:
        'It depends on the state. Some delay or reduce benefits while severance is paid, others do not. File right away and report the full severance amount.',
    },
    {
      question: 'Should I tell recruiters I was laid off?',
      answer:
        'Yes, in one sentence, when they ask why you left. “My position was eliminated when two teams merged” is enough. Then talk about the job in front of you.',
    },
    {
      question: 'Should I take a break before looking?',
      answer:
        'If your savings allow it, a week off costs little. File the unemployment claim and sort out insurance first, since those have dates attached.',
    },
  ],
  sources: [
    {
      id: 'ui',
      title: 'Unemployment insurance',
      publisher: 'US Department of Labor',
      url: 'https://www.dol.gov/general/topic/unemployment-insurance',
      date: '2026-12-21',
    },
    {
      id: 'lastpay',
      title: 'Last paycheck',
      publisher: 'US Department of Labor',
      url: 'https://www.dol.gov/general/topic/wages/lastpaycheck',
      date: '2026-12-21',
    },
    {
      id: 'severance',
      title: 'Severance pay',
      publisher: 'US Department of Labor',
      url: 'https://www.dol.gov/general/topic/wages/severancepay',
      date: '2026-12-21',
    },
    {
      id: 'eeoc',
      title: 'Q&A: Understanding waivers of discrimination claims in employee severance agreements',
      publisher: 'US Equal Employment Opportunity Commission',
      url: 'https://www.eeoc.gov/laws/guidance/qa-understanding-waivers-discrimination-claims-employee-severance-agreements',
      date: '2026-12-21',
    },
    {
      id: 'warn',
      title: 'Plant closings and layoffs',
      publisher: 'US Department of Labor',
      url: 'https://www.dol.gov/general/topic/termination/plantclosings',
      date: '2026-12-21',
    },
    {
      id: 'warnguide',
      title: 'Employment law guide: notices for plant closings and mass layoffs',
      publisher: 'US Department of Labor',
      url: 'https://webapps.dol.gov/elaws/elg/layoffs.htm',
      date: '2026-12-24',
    },
    {
      id: 'cobra',
      title: 'Continuation of health coverage: COBRA',
      publisher: 'US Department of Labor',
      url: 'https://www.dol.gov/general/topic/health-plans/cobra',
      date: '2026-12-21',
    },
    {
      id: 'cobraguide',
      title: 'An employer’s guide to group health continuation coverage under COBRA',
      publisher: 'US Department of Labor',
      url: 'https://www.dol.gov/agencies/ebsa/about-ebsa/our-activities/resource-center/publications/an-employers-guide-to-group-health-continuation-coverage-under-cobra',
      date: '2026-12-21',
    },
    {
      id: 'marketplace',
      title: 'If you lose job-based health insurance',
      publisher: 'HealthCare.gov',
      url: 'https://www.healthcare.gov/have-job-based-coverage/if-you-lose-job-based-coverage/',
      date: '2026-12-21',
    },
  ],
  related: ['how-long-does-it-take-to-find-a-job', 'contract-to-hire', 'job-search-burnout'],
  queries: ['laid off what to do', 'laid off vs fired', 'severance package'],
};
