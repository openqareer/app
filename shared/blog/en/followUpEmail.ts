import type { LocalizedGuide } from '../../guides/localized';

/** EN, US market. New topic. University career pages opened on 2026-12-21. */
export const EN_FOLLOW_UP_EMAIL: LocalizedGuide = {
  language: 'en',
  kind: 'blog',
  slug: 'follow-up-email-after-interview',
  title: 'Follow-Up Email After an Interview: When and What to Write',
  description:
    'When to send a follow-up email after an interview and what to put in it: a same-day thank-you, a check-in after silence and a last note, with samples.',
  h1: 'Follow-up email after an interview: when and what to write',
  crumb: 'Follow-up email',
  eyebrow: 'Interview',
  lead: 'There are three emails you might send after an interview, and they do different jobs. Most people send the first one too long and the second one too early.',
  short: {
    text: 'Send a short thank-you within 24 hours. If the date they gave you passes in silence, wait one or two working days and ask for an update. If they gave no date, a week is a fair wait. Send one last note a week or so after that, then stop. Keep each email under 120 words and reply in the same thread so nobody has to look you up.',
    table: {
      caption: 'Three emails, three jobs',
      head: ['Email', 'When', 'Purpose'],
      rows: [
        ['Thank-you', 'Within 24 hours', 'Add one useful thing'],
        ['Check-in', 'After the promised date, or in a week', 'Get a status'],
        ['Closing note', 'About a week later', 'Leave politely'],
      ],
    },
  },
  publishedAt: '2026-12-21',
  updatedAt: '2026-12-21',
  primaryAction: {
    label: 'Keep track of who owes you a reply',
    href: '/signup',
    note: 'Your applications sit in one list with the resume and letter you used for each. You write and send your emails yourself.',
    signedIn: true,
  },
  sections: [
    {
      id: 'thank-you',
      title: 'The thank-you email: same day or next morning',
      blocks: [
        {
          kind: 'paragraph',
          text: 'UC Berkeley’s career center recommends a note within 24 hours that refers to a moment in the interview and, if you need it, adds the point you forgot to make. That last part is why the email is worth writing. You have one more chance to answer the question you fumbled.',
          sourceIds: ['berkeley'],
        },
        {
          kind: 'example',
          title: 'Thank-you email with something in it',
          text: 'Subject: Thank you, and the forecast question\n\nHi Marcus,\n\nThank you for the conversation this morning. I kept thinking about your question on forecasting returns, and my answer was thinner than it should have been. At Brightline I built the monthly returns forecast from two years of order data. It was off by about 4 percent, and the warehouse used it to plan shifts.\n\nI would like to do that work with your team. Happy to send a sample with the numbers removed.\n\nPriya',
          why: 'The subject line is specific, the second paragraph adds evidence, and it ends with an offer. It would still work if you deleted the words “thank you”.',
        },
        {
          kind: 'paragraph',
          text: 'Met four people? Write to each one if you have their addresses, and change the middle sentence. If you only have the recruiter’s address, write to the recruiter and ask them to pass on your thanks.',
        },
        {
          kind: 'compare',
          weak: 'Thank you for the opportunity to interview. I am very excited about this amazing company and believe I would be a perfect fit.',
          strong:
            'Thank you for walking me through the migration plan. The part about moving clinics one at a time matches how we did it at my last job, including the painful second week.',
        },
      ],
    },
    {
      id: 'silence',
      title: 'No response after the interview',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Before you leave any interview, ask when they expect to decide. It is a normal question, and the answer sets your calendar. Penn State’s advice is the same: get the timeline from the recruiter, and follow up once it has passed.',
          sourceIds: ['psu'],
        },
        {
          kind: 'paragraph',
          text: 'Then give them a day or two of slack. Someone is on vacation, a budget is waiting for a signature, another finalist rescheduled. Silence at day six says very little.',
        },
        {
          kind: 'example',
          title: 'Check-in after a week',
          text: 'Hi Marcus,\n\nWhen we spoke on the 8th, you mentioned a decision by the end of last week, so I am checking in. Is the analyst role still open, and is there anything else you need from me?\n\nI am still very interested.\n\nPriya',
          why: 'Two questions, both quick to answer. It reminds them of their own date without complaining about it.',
        },
        {
          kind: 'paragraph',
          text: 'If you have another offer, say so and give the date. “I have an offer I need to answer by Thursday, and I would rather work with you” is the one message that reliably speeds things up. Only send it when it is true.',
        },
      ],
    },
    {
      id: 'last-note',
      title: 'The last note, and when to stop',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Two follow-ups after the thank-you is a good limit. Past that you are not learning anything, and you are using up goodwill you may want next year.',
        },
        {
          kind: 'example',
          title: 'Closing note',
          text: 'Hi Marcus,\n\nI have not heard back, so I am guessing you went another way. No hard feelings. I enjoyed our talk, and if a similar role opens up I would be glad to hear from you.\n\nPriya',
          why: 'It lets a busy person off the hook. Sometimes it also gets the reply that the earlier emails did not.',
        },
        {
          kind: 'paragraph',
          text: 'Then mark the application closed in your own list and go back to the open ones. Waiting on one company is expensive when it stops you from applying to five others.',
        },
        {
          kind: 'links',
          items: [
            {
              label: 'What silence after an application means',
              href: '/en/blog/no-response-to-job-applications',
            },
          ],
        },
      ],
      action: {
        label: 'Practice before the next interview',
        href: '/signup',
        note: 'Mock interviews with AI are on paid plans. They use your experience and the STAR method and do not predict the result.',
        signedIn: true,
      },
    },
    {
      id: 'mistakes',
      title: 'Small things that go wrong',
      blocks: [
        {
          kind: 'list',
          ordered: false,
          items: [
            'The wrong name or the wrong company, copied from the last thank-you. Read the first line out loud.',
            'Asking about salary or vacation in the thank-you. Wait for the offer.',
            'A new thread for each email, so nobody remembers who you are.',
            'Calling the front desk because the recruiter did not answer an email.',
            'Four paragraphs. The reader is on a phone between two meetings.',
          ],
        },
      ],
    },
  ],
  faq: [
    {
      question: 'Is it too late to send a thank-you after two days?',
      answer:
        'No. Send it without apologizing for the delay, and make sure it has something useful in it. After a week, fold the thanks into your check-in.',
    },
    {
      question: 'Should I follow up by phone or email?',
      answer:
        'Email, unless the person has been calling you. It lets them answer between meetings, and it leaves a record of the dates.',
    },
    {
      question: 'What should the subject line say?',
      answer:
        'Reply in the existing thread and you do not need one. For a new email, use the job title and your name: “Data analyst interview, Priya Shah”.',
    },
    {
      question: 'Does a thank-you email change the decision?',
      answer:
        'It will not save an interview that went badly. When two people are close, a note that adds evidence can help, and it takes ten minutes.',
    },
  ],
  sources: [
    {
      id: 'berkeley',
      title: 'Interviewing',
      publisher: 'UC Berkeley Career Engagement',
      url: 'https://career.berkeley.edu/prepare-for-success/interviewing/',
      date: '2026-12-21',
    },
    {
      id: 'psu',
      title: 'Interview follow up',
      publisher: 'Penn State College of Information Sciences and Technology',
      url: 'https://ist.psu.edu/current-students/career-solutions/career-development-resources/interviews-and-offers/following-up',
      date: '2026-12-21',
    },
  ],
  related: [
    'no-response-to-job-applications',
    'overqualified-for-a-job',
    'how-to-tailor-your-resume',
  ],
  queries: [
    'follow up email after interview',
    'follow up email after interview no response',
    'thank you email after interview',
  ],
};
