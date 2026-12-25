import type { LocalizedGuide } from '../../guides/localized';

/** EN, US market. New topic. FTC page opened on 2026-12-21; no legal advice, state law varies. */
export const EN_OFFER_RESCINDED: LocalizedGuide = {
  language: 'en',
  kind: 'blog',
  slug: 'job-offer-rescinded',
  title: 'Job Offer Rescinded: What to Do Next',
  description:
    'Job offer rescinded? What to ask the employer, how to try to get your old job back, your rights after a background check and when a lawyer is worth a call.',
  h1: 'Job offer rescinded: what to do next',
  crumb: 'Job offer rescinded',
  eyebrow: 'Offer',
  lead: 'It usually comes as a two-line email late in the day. You do not have to answer it tonight, though there are two calls worth making tomorrow morning.',
  short: {
    text: 'Reply briefly and ask for the reason in writing. If you have resigned, call your old manager the next morning, since the job may still be open. Write to every employer you turned down or put on hold. If the reason was a background check, you have the right to see the report and dispute mistakes. In most states an employer can withdraw an at-will offer, but if you quit or moved because of it, or suspect discrimination, talk to an employment lawyer.',
    table: {
      caption: 'The first three days',
      head: ['When', 'What to do'],
      rows: [
        ['Same day', 'Save the offer letter, emails and texts'],
        ['Next morning', 'Call your old manager if you resigned'],
        ['Next morning', 'Ask the employer for the reason in writing'],
        ['Day two', 'Write to other employers you were talking to'],
        ['Day three', 'File for unemployment if you are out of work'],
      ],
    },
  },
  publishedAt: '2026-12-21',
  updatedAt: '2026-12-24',
  primaryAction: {
    label: 'Restart the search from your resume',
    href: '/signup',
    note: 'The service scores current vacancies against your resume and keeps your applications in one list, so you can pick up where you stopped.',
    signedIn: true,
  },
  sections: [
    {
      id: 'reply',
      title: 'What to write back',
      blocks: [
        {
          kind: 'example',
          title: 'Reply to the employer',
          text: 'Hi Dana,\n\nThank you for letting me know. I accepted this offer on January 4 and gave notice at my job on January 5, so this affects me directly.\n\nCould you tell me in writing why the offer was withdrawn? If the position is on hold, I would like to know whether it may reopen and when. I would also ask you to consider covering my lost pay for the next two weeks.\n\nI can talk today or tomorrow.\n\nLeah',
          why: 'It sets out the dates calmly, asks for the reason and makes one modest request. Some companies pay something when they know they caused a loss. Many don’t.',
        },
        {
          kind: 'paragraph',
          text: 'Do not threaten a lawsuit in this email. If you may need a lawyer, a factual message with dates helps more.',
        },
        {
          kind: 'paragraph',
          text: 'The reason tells you what comes next. A hiring freeze may lift, and the same manager may hire you in the summer. A failed reference or a background check needs action before your next application.',
        },
      ],
    },
    {
      id: 'old-job',
      title: 'If you already resigned',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Call, don’t email. Your manager has probably not found a replacement, and rehiring you is less work than hiring a stranger. The longer you wait, the harder it gets.',
        },
        {
          kind: 'example',
          title: 'What to say',
          text: 'Hi Sam, the new company has withdrawn its offer. I liked working here and I would come back if the position is still open. Could we talk today?',
          why: 'It is short and true, and it does not apologize. Sam can say yes without a meeting.',
        },
        {
          kind: 'paragraph',
          text: 'If they say no, apply for unemployment. People who quit are often turned down, but the rules can differ for someone who left for a definite job that then fell through. Massachusetts, for one, can pay benefits if you left in good faith for a firm offer of new permanent, full-time work and the employer then withdrew it. Give the agency the offer letter and the withdrawal, and let your state decide.',
          sourceIds: ['ma'],
        },
      ],
      action: {
        label: 'Rebuild your shortlist this week',
        href: '/signup',
        note: 'The free plan includes two tailored resumes with letters each month. You check and send them yourself.',
        signedIn: true,
      },
    },
    {
      id: 'check',
      title: 'If it was the background check',
      blocks: [
        {
          kind: 'paragraph',
          text: 'When an employer uses a report from a background screening company, federal law gives you a chance to respond. Before it turns you down, the employer has to give you a copy of the report and a summary of your rights. You can dispute wrong or incomplete items with the screening company, and you can get another free copy if you ask within 60 days of the decision.',
          sourceIds: ['ftc'],
        },
        {
          kind: 'list',
          ordered: true,
          items: [
            'Ask for the report if you did not get one.',
            'Look for someone else’s record, wrong dates, or a case that was dismissed.',
            'File the dispute with the screening company in writing and attach proof.',
            'Tell the employer the same day that you are disputing it, and ask them to hold the position.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'Mix-ups happen to people with common names. If the record is yours, a short explanation of what happened and what has changed since may still help, since some places require employers to review each case individually.',
        },
      ],
    },
    {
      id: 'law',
      title: 'Is it legal?',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Usually, because most US jobs are at will and that covers the time before you start. There are limits. An employer may not withdraw an offer because of race, sex, pregnancy, religion, national origin or disability, or because of your age if you are 40 or older.',
          sourceIds: ['eeoc'],
        },
        {
          kind: 'paragraph',
          text: 'Some states also let people recover losses if they relied on a clear promise, for example by quitting a job or moving across the country. The legal name is promissory estoppel. Courts disagree on whether it applies to at-will jobs, and these cases are hard to win. An hour with an employment lawyer in your state is worth it if you relocated, turned down another offer or lost more than a few weeks of pay.',
          sourceIds: ['cornell'],
        },
        {
          kind: 'checklist',
          title: 'Bring to the lawyer',
          items: [
            'the offer letter and your acceptance;',
            'the message that withdrew it;',
            'your resignation and its date;',
            'receipts for moving, a lease or a sold house;',
            'any offer you turned down.',
          ],
        },
      ],
    },
    {
      id: 'next-time',
      title: 'Lower the risk next time',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Resign only after the letter is signed and every condition in it has been met: background check, drug test, references. Ask the recruiter to confirm that in one line. Keep other interviews going until your first day.',
        },
        {
          kind: 'paragraph',
          text: 'And if you are the one who changes your mind after accepting, tell the employer by phone the same day. It is usually legal, it will annoy them, and a quick call annoys them least.',
        },
        {
          kind: 'links',
          items: [
            { label: 'When to give two weeks’ notice', href: '/en/blog/two-weeks-notice' },
            { label: 'The first two weeks out of work', href: '/en/blog/laid-off-what-to-do' },
          ],
        },
      ],
    },
  ],
  faq: [
    {
      question: 'Can a job offer be rescinded after I sign it?',
      answer:
        'Yes, in most at-will jobs. A signed letter helps to show what was promised, but it rarely guarantees the job itself. An employment contract with a fixed term is different.',
    },
    {
      question: 'Can I sue for a rescinded job offer?',
      answer:
        'Sometimes: for discrimination, or in some states for losses you suffered by relying on the offer. Ask a local employment lawyer. Many offer a short first consultation.',
    },
    {
      question: 'Should I mention it in my next interviews?',
      answer:
        'If asked why you left your last job, yes, in one sentence: “I left for a role that was cut before I started.” It is common enough to need no more than that.',
    },
    {
      question: 'Can I apply to the same company again?',
      answer:
        'If the reason was a freeze or a reorganization, yes. Stay in touch with the manager, and ask what has changed before you accept.',
    },
  ],
  sources: [
    {
      id: 'ftc',
      title: 'Employer background checks and your rights',
      publisher: 'Federal Trade Commission',
      url: 'https://consumer.ftc.gov/articles/employer-background-checks-and-your-rights',
      date: '2026-12-21',
    },
    {
      id: 'eeoc',
      title: 'Prohibited employment policies and practices',
      publisher: 'US Equal Employment Opportunity Commission',
      url: 'https://www.eeoc.gov/prohibited-employment-policiespractices',
      date: '2026-12-21',
    },
    {
      id: 'ma',
      title: 'Board of Review decision 0081 4536 83 (unemployment benefits)',
      publisher: 'Commonwealth of Massachusetts',
      url: 'https://www.mass.gov/doc/board-of-review-decision-0081-4536-83/download',
      date: '2026-12-21',
    },
    {
      id: 'cornell',
      title: 'The unfulfilled promise of promissory estoppel in the employment setting',
      publisher: 'Cornell Law School, Scholarship@Cornell Law',
      url: 'https://scholarship.law.cornell.edu/facpub/1082',
      date: '1999-01-01',
    },
  ],
  related: ['two-weeks-notice', 'how-to-negotiate-a-job-offer', 'laid-off-what-to-do'],
  queries: ['job offer rescinded', 'job offer rescinded after background check'],
};
