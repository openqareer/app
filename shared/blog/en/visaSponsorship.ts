import type { LocalizedGuide } from '../../guides/localized';

/** EN, US market. New topic. USCIS and GOV.UK pages opened on 2026-12-21. The $100,000 payment is in litigation: recheck on every update. */
export const EN_VISA_SPONSORSHIP: LocalizedGuide = {
  language: 'en',
  kind: 'blog',
  slug: 'visa-sponsorship-jobs',
  title: 'Visa Sponsorship Jobs: How to Check an Employer First',
  description:
    'How to find visa sponsorship jobs in the US and UK: official employer records to search, how to read a posting, when to ask and what H-1B timing means.',
  h1: 'Visa sponsorship jobs: how to check an employer first',
  crumb: 'Visa sponsorship jobs',
  eyebrow: 'Work abroad',
  lead: 'Job boards will show you thousands of results for “visa sponsorship”, many of them postings that say it is not available. Government records are a better place to begin.',
  short: {
    text: 'Start with the employer’s record, then look for the job. For the US, search the USCIS H-1B Employer Data Hub to see whether a company has had petitions approved recently. For the UK, download the register of licensed sponsors on GOV.UK. A record shows the employer has done it before, and says nothing about the job in front of you. Read the posting for the sponsorship line and ask the recruiter on the first call.',
    table: {
      caption: 'Official records you can search for free',
      head: ['Record', 'What it shows'],
      rows: [
        ['H-1B Employer Data Hub, USCIS', 'Approvals and denials by employer and year'],
        [
          'LCA disclosure files, US Labor Department',
          'Job titles, wages and work sites filed for H-1B',
        ],
        ['E-Verify employer search', 'Whether an employer is enrolled in E-Verify'],
        ['Register of licensed sponsors, GOV.UK', 'UK employers licensed to sponsor workers'],
      ],
    },
  },
  publishedAt: '2026-12-21',
  updatedAt: '2026-12-21',
  primaryAction: {
    label: 'Find vacancies that match your experience',
    href: '/signup',
    note: 'The service scores vacancies against your resume. It does not confirm visa sponsorship and gives no immigration advice: check that with the employer and official sources.',
    signedIn: true,
  },
  sections: [
    {
      id: 'us-check',
      title: 'Check a US employer in ten minutes',
      blocks: [
        {
          kind: 'list',
          ordered: true,
          items: [
            'Open the H-1B Employer Data Hub and search by employer name. Try the legal name too, since a brand and its payroll company may differ.',
            'Look at the last two fiscal years. “New employment” approvals matter most to you; “continuation” means existing staff were extended.',
            'Compare approvals with the size of the company. Three approvals at a firm of 80 people is a habit. Three at a firm of 50,000 may be one department.',
            'Open the Labor Department’s disclosure files and filter by employer to see which job titles and wages were filed.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'The Data Hub covers fiscal years 2009 to 2026 and counts the first decision on each petition, so later appeals are left out. The ZIP code is the employer’s mailing address, which may be far from the job.',
          sourceIds: ['hub', 'hubinfo'],
        },
        {
          kind: 'paragraph',
          text: 'The Labor Department files are large spreadsheets, updated by quarter. They record an employer’s application at an early stage, before any visa decision, so read them as a sign of intent.',
          sourceIds: ['lca'],
        },
        {
          kind: 'paragraph',
          text: 'If you are a student planning to use the STEM extension of OPT, your employer has to be enrolled in E-Verify. The search tool shows who is.',
          sourceIds: ['stem', 'everify'],
        },
      ],
    },
    {
      id: 'h1b',
      title: 'What H-1B timing means for your search',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Most private employers fall under an annual limit: 65,000 new H-1B places, plus 20,000 for people with a US master’s degree or higher. When more people are registered than there are places, USCIS runs a selection, now weighted toward higher wage levels for the occupation and area. The limit for fiscal year 2027 has already been reached.',
          sourceIds: ['h1b', 'reg'],
        },
        {
          kind: 'paragraph',
          text: 'Registration usually opens in March for jobs that start in October. An employer who meets you in May may like you very much and still have nothing to file until next spring. Universities, and some nonprofit and research organizations connected to them, can be exempt from the limit, which is why they deserve a separate list.',
          sourceIds: ['reg', 'h1b'],
        },
        {
          kind: 'paragraph',
          text: 'You will also read about a $100,000 payment for some H-1B petitions, mainly for people outside the US. In June 2026 a federal court in Massachusetts struck it down, and in July an appeals court let that ruling stand while the case continues. On September 18 the president extended the payment to September 21, 2027. On September 30 a second court, in California, blocked it, extension included. The latest report we found, from October 7, 2026, says the payment is not being collected. Check the USCIS page before you rely on this, because it can change in a day.',
          sourceIds: ['h1b', 'ogletree', 'cu'],
        },
        {
          kind: 'paragraph',
          text: 'This is general information. For your own case, talk to an immigration attorney or, if you are a student, your school’s international office.',
        },
      ],
    },
    {
      id: 'uk',
      title: 'Check a UK employer',
      blocks: [
        {
          kind: 'paragraph',
          text: 'The UK has a simple first test. For a Skilled Worker visa you need a job offer from an employer approved by the Home Office, and all approved employers are in one public register, updated nearly every working day.',
          sourceIds: ['uk', 'ukreg'],
        },
        {
          kind: 'paragraph',
          text: 'If a company is missing from the register, it can apply for a license. GOV.UK says that usually takes about eight weeks and costs from £611 to £1,682, depending on size. A small company that badly wants you might do it. Then check your occupation code and the going rate for it, since the job and the salary have to qualify as well.',
          sourceIds: ['ukjob'],
        },
      ],
    },
    {
      id: 'posting',
      title: 'Read the posting, then ask early',
      blocks: [
        {
          kind: 'table',
          caption: 'What the sponsorship line usually means',
          head: ['The posting says', 'Read it as'],
          rows: [
            ['“Visa sponsorship available”', 'Yes, but ask which visa and when'],
            ['“Unable to sponsor now or in the future”', 'No. Move on'],
            ['“Must be authorized to work in the US”', 'Unclear. Ask'],
            ['“US citizens only”', 'Often defense or government work'],
            ['Nothing', 'Check the records, then ask'],
          ],
        },
        {
          kind: 'paragraph',
          text: 'Application forms often ask, “Will you now or in the future require sponsorship?” If you will, the answer is yes, even if your current permit covers the first two years. A “no” that turns out to be false can cost you the job later.',
        },
        {
          kind: 'example',
          title: 'Asking on the first call',
          text: 'Before we go further, I want to mention that I am on OPT until June 2028 and would need H-1B sponsorship after that. Has your team sponsored for this kind of role before?',
          why: 'It gives the date, names the visa and asks about past practice. A recruiter can answer without calling a lawyer.',
        },
        {
          kind: 'compare',
          weak: 'Do you sponsor visas?? I am ready to relocate anywhere immediately.',
          strong:
            'I saw that you had H-1B approvals last year. Is sponsorship open for the data engineer role in Dallas?',
        },
      ],
      action: {
        label: 'Tailor your resume to the role',
        href: '/signup',
        note: 'An employer weighs sponsorship against how well you fit, so apply where your experience covers the main requirements.',
        signedIn: true,
      },
    },
    {
      id: 'scams',
      title: 'Watch for sold sponsorship',
      blocks: [
        {
          kind: 'paragraph',
          text: 'People who need a visa are a favorite target. Walk away from anyone who sells a job offer, asks you to pay for a “guaranteed” certificate or wants your passport before an interview. Then check the company in the register or Data Hub, and write to an address on its own website.',
        },
        {
          kind: 'links',
          items: [
            { label: 'How to check a job offer for fraud', href: '/en/blog/remote-job-scams' },
            { label: 'How to write to a recruiter', href: '/en/blog/how-to-message-a-recruiter' },
          ],
        },
      ],
    },
  ],
  faq: [
    {
      question: 'Which companies sponsor visas in the US?',
      answer:
        'Search the H-1B Employer Data Hub by city, state or industry code. It lists employers with decisions on their petitions, and you can download the results.',
    },
    {
      question: 'Can I get a sponsored job from outside the US?',
      answer:
        'It is possible and harder. The employer waits longer, may face extra costs and cannot meet you easily. Large employers with offices in your country sometimes hire you there first and transfer you later.',
    },
    {
      question: 'Should I put my visa status on my resume?',
      answer:
        'If you are already authorized to work, one line helps: “Authorized to work in the US through June 2028 (OPT)”. If you need sponsorship from the start, raise it on the form or on the first call.',
    },
    {
      question: 'Does sponsorship lower the salary?',
      answer:
        'For H-1B jobs the employer has to pay at least the required wage for the occupation and area. Compare your offer with the wages in the Labor Department files.',
    },
  ],
  sources: [
    {
      id: 'hub',
      title: 'H-1B Employer Data Hub',
      publisher: 'US Citizenship and Immigration Services',
      url: 'https://www.uscis.gov/tools/reports-and-studies/h-1b-employer-data-hub',
      date: '2026-12-21',
    },
    {
      id: 'hubinfo',
      title: 'Understanding our H-1B Employer Data Hub',
      publisher: 'US Citizenship and Immigration Services',
      url: 'https://www.uscis.gov/tools/reports-and-studies/h-1b-employer-data-hub/understanding-our-h-1b-employer-data-hub',
      date: '2026-12-21',
    },
    {
      id: 'lca',
      title: 'Foreign labor certification: performance data',
      publisher: 'US Department of Labor',
      url: 'https://www.dol.gov/agencies/eta/foreign-labor/performance',
      date: '2026-12-21',
    },
    {
      id: 'everify',
      title: 'E-Verify employer search',
      publisher: 'E-Verify',
      url: 'https://www.e-verify.gov/e-verify-employer-search',
      date: '2026-12-21',
    },
    {
      id: 'stem',
      title: 'Optional practical training extension for STEM students',
      publisher: 'US Citizenship and Immigration Services',
      url: 'https://www.uscis.gov/working-in-the-united-states/students-and-exchange-visitors/optional-practical-training-extension-for-stem-students-stem-opt',
      date: '2026-12-21',
    },
    {
      id: 'h1b',
      title: 'H-1B specialty occupations',
      publisher: 'US Citizenship and Immigration Services',
      url: 'https://www.uscis.gov/working-in-the-united-states/h-1b-specialty-occupations',
      date: '2026-12-21',
    },
    {
      id: 'reg',
      title: 'H-1B electronic registration process',
      publisher: 'US Citizenship and Immigration Services',
      url: 'https://www.uscis.gov/working-in-the-united-states/temporary-workers/h-1b-specialty-occupations/h-1b-electronic-registration-process',
      date: '2026-12-21',
    },
    {
      id: 'ogletree',
      title: 'Federal court issues new order blocking agency implementation of $100,000 H-1B fee',
      publisher: 'Ogletree Deakins',
      url: 'https://ogletree.com/insights-resources/blog-posts/federal-court-issues-new-order-blocking-agency-implementation-of-100000-h-1b-fee/',
      date: '2026-10-02',
    },
    {
      id: 'cu',
      title: '$100,000 H-1B fee: current status',
      publisher: 'University of Colorado Boulder',
      url: 'https://www.colorado.edu/isss/2026/10/07/100000-h-1b-fee-current-status',
      date: '2026-10-07',
    },
    {
      id: 'uk',
      title: 'Skilled Worker visa',
      publisher: 'GOV.UK',
      url: 'https://www.gov.uk/skilled-worker-visa',
      date: '2026-12-21',
    },
    {
      id: 'ukjob',
      title: 'Skilled Worker visa: your job',
      publisher: 'GOV.UK',
      url: 'https://www.gov.uk/skilled-worker-visa/your-job',
      date: '2026-12-21',
    },
    {
      id: 'ukreg',
      title: 'Register of licensed sponsors: workers',
      publisher: 'GOV.UK',
      url: 'https://www.gov.uk/government/publications/register-of-licensed-sponsors-workers',
      date: '2026-12-21',
    },
  ],
  related: ['how-to-message-a-recruiter', 'remote-job-scams', 'how-to-tailor-your-resume'],
  queries: ['visa sponsorship jobs', 'visa sponsorship jobs usa', 'visa sponsorship jobs in uk'],
};
