import type { LocalizedGuide } from '../../guides/localized';

/** EN, US market. New topic. FTC, FBI, Indeed and LinkedIn pages opened on 2026-12-21. */
export const EN_REMOTE_JOB_SCAMS: LocalizedGuide = {
  language: 'en',
  kind: 'blog',
  slug: 'remote-job-scams',
  title: 'Remote Job Scams: How to Check an Offer Before You Reply',
  description:
    'How remote job scams work, a ten-minute check of the company, the person and the money, and what to do if you already sent your details or paid.',
  h1: 'Remote job scams: how to check an offer before you reply',
  crumb: 'Remote job scams',
  eyebrow: 'Safety',
  lead: 'Fake remote jobs are written for people who are tired of looking. They sound kind, they move fast, and sooner or later they ask for money or your Social Security number.',
  short: {
    text: 'Stop if anyone asks you to pay, to deposit a check and send part of it on, or to buy equipment first. Stop if the offer comes without a video or in-person interview. Otherwise look up the company yourself, find the job on its own careers page, and reply only through a contact you found there. Do not give your Social Security number or bank details until you have verified the employer and accepted an offer.',
    table: {
      caption: 'What the message says and what to do',
      head: ['You see', 'Do this'],
      rows: [
        ['A text or WhatsApp offer you never applied for', 'Do not reply'],
        ['Recruiter with a Gmail address', 'Write to the company’s own domain'],
        ['Pay for training, a kit or a background check', 'Walk away'],
        ['A check to buy a laptop from “our vendor”', 'Do not deposit it'],
        ['Simple online tasks paid in crypto', 'Block and report'],
      ],
    },
  },
  publishedAt: '2026-12-21',
  updatedAt: '2026-12-21',
  primaryAction: {
    label: 'Look at vacancies that name their source',
    href: '/signup',
    note: 'Each vacancy shows the employer, the source and the date it was seen. That helps you check it, but it is no guarantee by itself.',
    signedIn: true,
  },
  sections: [
    {
      id: 'patterns',
      title: 'Four scams that keep coming back',
      blocks: [
        {
          kind: 'paragraph',
          text: 'The fake check. You are “hired”, receive a check for home office equipment, deposit it and send part of the money to a supplier. The check bounces later. The bank wants the full amount back from you, and the money you sent is gone.',
          sourceIds: ['ftc'],
        },
        {
          kind: 'paragraph',
          text: 'The task job. A text offers easy work, such as liking videos or “optimizing” apps. You see earnings on a screen, maybe get a small payout, and then have to deposit your own money to continue. The FTC says reports of these went from zero in 2020 to about 20,000 in the first half of 2024.',
          sourceIds: ['tasks'],
        },
        {
          kind: 'paragraph',
          text: 'The reshipping job. You receive packages at home and forward them. The FTC is blunt about this one: it is never a real job.',
          sourceIds: ['ftc'],
        },
        {
          kind: 'paragraph',
          text: 'The borrowed company. The employer exists, the recruiter does not. The posting copies a real one, the email domain is off by a letter, and the interview happens in a chat window. The aim is usually your identity documents.',
        },
      ],
    },
    {
      id: 'check',
      title: 'A ten-minute check',
      blocks: [
        {
          kind: 'list',
          ordered: true,
          items: [
            'Type the company’s address into your browser yourself. Do not use the link in the message.',
            'Find the job on its careers page. If it is missing, call or email the company through the contact on that site and ask.',
            'Compare the sender’s domain letter by letter. “acme-careers.com” is not “acme.com”.',
            'Look up the recruiter on LinkedIn. A new, nearly empty profile with no colleagues from that company is a warning.',
            'Search the company name together with “scam” and “complaint”.',
            'Ask for a video call. A real employer wants to see you before hiring.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'Indeed’s own safety guide makes the same points about email domains and about never accepting a job without an interview. LinkedIn adds pressure to move to WhatsApp or Telegram, and early requests for ID photos.',
          sourceIds: ['indeed', 'linkedin'],
        },
        {
          kind: 'example',
          title: 'A reply that tests the sender',
          text: 'Thanks for reaching out. Before we go further, could you send me the link to this role on your company’s careers page and an email from your work address? I am free for a video call on Tuesday or Wednesday.',
          why: 'A recruiter can answer this in two minutes. A scammer will get annoyed, invent a hurry or go quiet.',
        },
      ],
    },
    {
      id: 'documents',
      title: 'When it is normal to give your SSN and bank details',
      blocks: [
        {
          kind: 'paragraph',
          text: 'A US employer does need your Social Security number for tax forms, and your bank account for direct deposit. Both come after a written offer you have accepted, usually through an HR system and not in a chat. A background check may ask for the number a little earlier, once you have met the people hiring you and signed a consent form.',
        },
        {
          kind: 'compare',
          weak: 'You are hired! Send a photo of your driver’s license, SSN and online banking login so we can set up payroll today.',
          strong:
            'Attached is your offer letter. Once you sign, you will get an invitation to our HR portal, where you fill in the W-4 and direct deposit form.',
        },
        {
          kind: 'paragraph',
          text: 'Nobody needs your online banking password. Not payroll, not HR, not “the finance team”.',
        },
      ],
    },
    {
      id: 'already',
      title: 'If you already replied, or paid',
      blocks: [
        {
          kind: 'list',
          ordered: true,
          items: [
            'Stop answering. Take screenshots first, including the number or profile.',
            'If you sent money, call the bank, card issuer or payment app now and ask to reverse it.',
            'If you deposited a check, tell your bank it may be fake and do not spend it.',
            'If you shared your SSN, go to IdentityTheft.gov and think about freezing your credit with the three bureaus.',
            'Report it at ReportFraud.ftc.gov. If crypto was involved, also at ic3.gov.',
            'Report the listing on the site where you found it.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'Expect a second wave. The FBI warns against paying anyone who promises to recover lost crypto.',
          sourceIds: ['ic3'],
        },
        {
          kind: 'paragraph',
          text: 'It happens to careful people, so tell someone. In a LinkedIn survey of US professionals from March 2026, 32 percent of Gen Z respondents and 17 percent of Gen X said they had been the victim of a job scam.',
          sourceIds: ['survey'],
        },
      ],
    },
    {
      id: 'safer-search',
      title: 'Search where fakes are easier to see',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Start from employers’ careers pages and work outward. A job you found yourself on a company site has already passed the first check. Offers that find you, by text above all, have passed none.',
        },
        {
          kind: 'links',
          items: [
            { label: 'Ghost jobs: real companies, no hiring', href: '/en/blog/ghost-jobs' },
            {
              label: 'LinkedIn job search without the noise',
              href: '/en/blog/linkedin-job-search',
            },
          ],
        },
      ],
      action: {
        label: 'Search company job boards in one list',
        href: '/signup',
        note: 'Vacancies come from employers’ applicant tracking boards, open feeds and job sites. Duplicates are merged into one card.',
        signedIn: true,
      },
    },
  ],
  faq: [
    {
      question: 'Are job offers by text message always scams?',
      answer:
        'A recruiter you have already spoken to may text you about a time. An offer by text for a job you never applied for should be treated as a scam.',
    },
    {
      question: 'Are there job scams on Indeed and LinkedIn?',
      answer:
        'Yes. Both sites publish warnings and let you report a listing. A posting on a known site still needs the same check of the company and the person.',
    },
    {
      question: 'Is it a scam if they ask me to pay for a background check?',
      answer:
        'Treat it as one. The FTC says honest employers will never ask you to pay to get a job.',
    },
    {
      question: 'Can I get my money back?',
      answer:
        'Sometimes, if you act within hours. Contact the company you used to send the money, report the fraud and ask for a reversal. Crypto is rarely recovered.',
    },
  ],
  sources: [
    {
      id: 'ftc',
      title: 'Job scams',
      publisher: 'Federal Trade Commission',
      url: 'https://consumer.ftc.gov/articles/job-scams',
      date: '2026-12-21',
    },
    {
      id: 'tasks',
      title: 'New FTC data show skyrocketing consumer reports about game-like online job scams',
      publisher: 'Federal Trade Commission',
      url: 'https://www.ftc.gov/news-events/news/press-releases/2024/12/new-ftc-data-show-skyrocketing-consumer-reports-about-game-online-job-scams',
      date: '2024-12-12',
    },
    {
      id: 'ic3',
      title: 'Scammers defraud individuals via work-from-home scams',
      publisher: 'FBI Internet Crime Complaint Center',
      url: 'https://www.ic3.gov/PSA/2024/PSA240604',
      date: '2024-06-04',
    },
    {
      id: 'indeed',
      title: 'Guidelines for a safe job search',
      publisher: 'Indeed Help Center',
      url: 'https://www.indeed.com/help/job-seekers/articles/216354123-guidelines-for-a-safe-job-search?hl=en&co=US',
      date: '2026-12-21',
    },
    {
      id: 'linkedin',
      title: 'Recognize and report scams',
      publisher: 'LinkedIn Help',
      url: 'https://www.linkedin.com/help/linkedin/answer/a1336387',
      date: '2026-12-21',
    },
    {
      id: 'survey',
      title: 'How to stay safe when applying for jobs online: Class of 2026',
      publisher: 'LinkedIn Pressroom',
      url: 'https://news.linkedin.com/2026/how-to-stay-safe-when-applying-to-jobs-online',
      date: '2026-08-04',
    },
  ],
  related: ['ghost-jobs', 'linkedin-job-search', 'laid-off-what-to-do'],
  queries: ['remote jobs scams', 'job scams on indeed', 'job scams on linkedin', 'job scams text'],
};
