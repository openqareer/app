import type { LocalizedGuide } from '../../guides/localized';

/** EN, US market. New topic. DOL and California pages checked on 2026-12-21. */
export const EN_TWO_WEEKS_NOTICE: LocalizedGuide = {
  language: 'en',
  kind: 'blog',
  slug: 'two-weeks-notice',
  title: 'Two Weeks’ Notice Letter: What to Write and When to Skip It',
  description:
    'A two weeks notice letter you can copy, when notice is not required, what happens to vacation pay and your last paycheck, and how to handle a counteroffer.',
  h1: 'Two weeks’ notice letter: what to write and when notice isn’t required',
  crumb: 'Two weeks’ notice',
  eyebrow: 'Leaving a job',
  lead: 'The letter takes three sentences. The order of steps around it matters more: signed offer first, then your manager, then the email.',
  short: {
    text: 'Write that you are resigning, name your job and give your last working day. Add a line about handing over your work. You do not owe a reason. For most US jobs notice is a custom and no law requires it, but check your contract and handbook, since bonuses or unused vacation may depend on it. Tell your manager in person or on a call first and send the letter the same day.',
    table: {
      caption: 'Before you give notice',
      head: ['Check', 'Why'],
      rows: [
        ['New offer signed, checks cleared', 'An offer can still be withdrawn'],
        ['Employment contract or union agreement', 'It may set a notice period'],
        ['Handbook: vacation and bonus rules', 'Timing can change what you are paid'],
        ['Date your health coverage ends', 'A gap may cost more than the notice'],
        ['Personal files on work devices', 'Access may be cut the same day'],
      ],
    },
  },
  publishedAt: '2026-12-21',
  updatedAt: '2026-12-24',
  primaryAction: {
    label: 'Check the next move before you resign',
    href: '/signup',
    note: 'The service shows which roles your resume supports and how vacancies match it. It helps to know that before the letter goes out.',
    signedIn: true,
  },
  sections: [
    {
      id: 'letters',
      title: 'Letters you can copy',
      blocks: [
        {
          kind: 'example',
          title: 'Standard notice',
          text: 'Subject: Resignation, Maria Lopez\n\nHi Karen,\n\nI am resigning from my position as office coordinator. My last working day will be Friday, January 22, 2027.\n\nBefore then I will finish the vendor renewals and write up notes for whoever takes over the front desk schedule.\n\nThank you for the past three years.\n\nMaria',
          why: 'It has the date and a promise she can keep. It gives no reason and no complaint, so there is nothing to argue with.',
        },
        {
          kind: 'example',
          title: 'Effective immediately',
          text: 'Subject: Resignation effective today, Maria Lopez\n\nHi Karen,\n\nI am resigning as office coordinator, effective today, January 8, 2027. I am not able to work a notice period.\n\nMy laptop and keys are at the front desk. Please send my final paycheck and benefits information to my home address and to maria.lopez@example.com.\n\nMaria',
          why: 'It covers property, pay and a contact address, which are the things people chase afterward.',
        },
        {
          kind: 'compare',
          weak: 'After much thought, I have come to the difficult decision to leave, as I feel undervalued and management has not listened.',
          strong: 'I am resigning from my position. My last working day will be January 22.',
        },
        {
          kind: 'paragraph',
          text: 'Anything you write goes into your file. If you have something to say about management, say it in a conversation with someone you trust, or keep it.',
        },
      ],
    },
    {
      id: 'required',
      title: 'When notice is required, and when to skip it',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Most US jobs are at will, so either side can end them without notice. The exceptions are in writing: an employment contract, a union agreement, sometimes a clause about repaying a signing bonus or relocation costs. Read those before you choose a date.',
        },
        {
          kind: 'paragraph',
          text: 'Leaving at once is reasonable if you are unsafe, harassed, asked to do something illegal or not being paid. If any of those apply, write down what happened with dates, and talk to a lawyer or your state labor department, ideally before you go.',
        },
        {
          kind: 'paragraph',
          text: 'You may want to give more than two weeks when you run payroll, a classroom or a big project. Offer three only if you can stand a third week. The final days are long.',
        },
      ],
    },
    {
      id: 'pay',
      title: 'Vacation days and your last paycheck',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Federal law does not make an employer hand over the final paycheck right away, and it does not require paid vacation at all. State law and company policy fill in the rest.',
          sourceIds: ['dolpay', 'dolvac'],
        },
        {
          kind: 'paragraph',
          text: 'California is one of the stricter states. Earned, unused vacation has to be paid at your final rate, whatever the reason you leave, unless a union contract provides otherwise. If you have no written contract for a fixed term and give at least 72 hours’ notice, the final wages are due on your last day; without that notice, within 72 hours of quitting.',
          sourceIds: ['caday', 'cavac'],
        },
        {
          kind: 'paragraph',
          text: 'In other states a written policy may decide, and some policies pay out vacation only to people who gave two weeks. That line in the handbook can be worth a few thousand dollars, so find it before you pick a date.',
        },
        {
          kind: 'checklist',
          title: 'Ask HR in writing',
          items: [
            'when will I get my final paycheck;',
            'how many vacation days will be paid out;',
            'on what date does my health coverage end;',
            'what happens to my bonus and unvested stock or match;',
            'who will confirm my dates and title to future employers.',
          ],
        },
      ],
    },
    {
      id: 'talk',
      title: 'The conversation, and the counteroffer',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Ask for ten minutes, close the door and say it in the first sentence. “I have accepted another job. My last day will be the 22nd.” Then let them react.',
        },
        {
          kind: 'paragraph',
          text: 'Be ready to be sent home the same day. Some companies cut access as soon as someone resigns, especially in sales, finance and IT. Take your personal photos and contacts off the laptop the evening before, and leave the company’s files where they are.',
        },
        {
          kind: 'paragraph',
          text: 'If they offer more money, ask yourself why you started looking. If pay was the whole reason, a written counteroffer may solve it. If it was the manager, the hours or the ceiling above you, the raise changes none of that. You will also have to go back on your word to the new employer.',
        },
        {
          kind: 'example',
          title: 'Declining a counteroffer',
          text: 'Thank you, I know that took some work to arrange. I have given my word to the new company and I am going ahead. I want to use these two weeks to leave things in good order.',
          why: 'It closes the subject politely and moves on to the handover.',
        },
        {
          kind: 'links',
          items: [
            {
              label: 'Compare the offer before you resign',
              href: '/en/blog/how-to-negotiate-a-job-offer',
            },
            { label: 'If the new offer falls through', href: '/en/blog/job-offer-rescinded' },
          ],
        },
      ],
      action: {
        label: 'Plan your first weeks in the new job',
        href: '/signup',
        note: 'A plan for the first weeks at a new job is included in the paid plans.',
        signedIn: true,
      },
    },
  ],
  faq: [
    {
      question: 'Does two weeks’ notice mean ten working days?',
      answer:
        'Usually it means 14 calendar days. If you resign on a Friday, your last day is normally the Friday two weeks later. Put the date in the letter.',
    },
    {
      question: 'Can I give notice by email?',
      answer:
        'Yes, if you work remotely or cannot reach your manager. Try to call first. The email then serves as the record.',
    },
    {
      question: 'Can my employer fire me after I give notice?',
      answer:
        'In an at-will job, generally yes. Some pay you for the two weeks anyway. If you are let go early, you may qualify for unemployment for that time, depending on the state.',
    },
    {
      question: 'Do I have to say where I am going?',
      answer:
        'No. “I will share it once I have settled in” is enough. Check first whether you signed a noncompete.',
    },
  ],
  sources: [
    {
      id: 'dolpay',
      title: 'Last paycheck',
      publisher: 'US Department of Labor',
      url: 'https://www.dol.gov/general/topic/wages/lastpaycheck',
      date: '2026-12-21',
    },
    {
      id: 'dolvac',
      title: 'Vacation leave',
      publisher: 'US Department of Labor',
      url: 'https://www.dol.gov/general/topic/workhours/vacation_leave',
      date: '2026-12-21',
    },
    {
      id: 'caday',
      title: 'Paydays, pay periods, and the final wages',
      publisher: 'California Department of Industrial Relations',
      url: 'https://www.dir.ca.gov/dlse/faq_paydays.htm',
      date: '2026-12-21',
    },
    {
      id: 'cavac',
      title: 'Vacation',
      publisher: 'California Department of Industrial Relations',
      url: 'https://www.dir.ca.gov/dlse/faq_vacation.htm',
      date: '2026-12-21',
    },
  ],
  related: ['job-offer-rescinded', 'how-to-negotiate-a-job-offer', 'job-references'],
  queries: [
    'two weeks notice letter',
    'two weeks notice email',
    'resignation letter effective immediately',
  ],
};
