import type { LocalizedGuide } from '../../guides/localized';

/** EN, US market. New topic. FTC and University of Cincinnati pages opened on 2026-12-21. */
export const EN_JOB_REFERENCES: LocalizedGuide = {
  language: 'en',
  kind: 'blog',
  slug: 'job-references',
  title: 'References for a Job: Who to Ask and What They Are Asked',
  description:
    'References for a job: how many you need, who to choose when your boss is not an option, a request email, a list format and the questions employers ask them.',
  h1: 'References for a job: who to ask and what they are asked',
  crumb: 'Job references',
  eyebrow: 'Offer',
  lead: 'A call to your job references takes ten minutes and usually comes when the company has nearly decided. Your job is to make sure nobody on the list is surprised by it.',
  short: {
    text: 'Line up three to five people who have seen you work, and give them only when an employer asks, normally after the interviews. A former manager is the strongest choice, then a senior colleague, a client or someone you managed. Ask each one first, tell them about the job and send your resume. Keep the list on its own page with name, title, relationship, phone and email. Do not list your current boss unless they know you are leaving.',
    table: {
      caption: 'Who to ask, and what they can say',
      head: ['Person', 'Can speak about'],
      rows: [
        ['Former manager', 'Results, reliability, whether they would rehire you'],
        ['Senior colleague', 'How you work day to day'],
        ['Client or vendor', 'How you treat people outside the company'],
        ['Someone you managed', 'How you lead'],
        ['Professor or volunteer lead', 'Effort and character, if you are starting out'],
      ],
    },
  },
  publishedAt: '2026-12-21',
  updatedAt: '2026-12-24',
  primaryAction: {
    label: 'Keep your job documents together',
    href: '/signup',
    note: 'The service holds each application with its resume and letter, so you can send a reference exactly what the employer saw.',
    signedIn: true,
  },
  sections: [
    {
      id: 'choose',
      title: 'How many, and when to send them',
      blocks: [
        {
          kind: 'paragraph',
          text: 'The University of Cincinnati’s guide recommends three to five, on a single page separate from the resume, sent only when the employer asks. That matches how most US companies work. It also protects your references from calls about jobs you never got close to.',
          sourceIds: ['uc'],
        },
        {
          kind: 'paragraph',
          text: 'Choose people who remember details. A vice president who met you twice will say you were “great”. A team lead who sat next to you for two years will tell the story about the server migration.',
        },
        {
          kind: 'paragraph',
          text: 'If a form demands references at the start, you can write “available after an interview” when the field allows text. If it does not, give the names and warn the people.',
        },
      ],
    },
    {
      id: 'ask',
      title: 'Ask, and make it easy to say no',
      blocks: [
        {
          kind: 'example',
          title: 'Request email',
          text: 'Subject: Would you be a reference for me?\n\nHi Carol,\n\nI am in the last round for an operations manager job at a food distributor. Would you be comfortable acting as a reference? They may call next week and will probably ask about the warehouse move in 2024.\n\nIf you would rather not, or the timing is bad, that is completely fine.\n\nI have attached my resume and the job description. The best number I have for you is the one ending in 88. Is it still right?\n\nThank you,\nBen',
          why: 'It says what the job is, when the call may come and which story would help. It also leaves a way out, and you want a lukewarm reference to take it.',
        },
        {
          kind: 'paragraph',
          text: 'After they agree, send three lines: what the employer cares about, two things you did together, and one weak point you have already mentioned in interviews. People are grateful for this. Nobody remembers dates from 2024.',
        },
        {
          kind: 'paragraph',
          text: 'Then tell them how it ended. If you got the job, thank them by name.',
        },
      ],
    },
    {
      id: 'questions',
      title: 'What employers ask your references',
      blocks: [
        {
          kind: 'list',
          ordered: false,
          items: [
            'How do you know this person, and for how long?',
            'What was their role, and what were they best at?',
            'What would they need help with in a new job?',
            'How did they handle pressure or a disagreement?',
            'Would you hire them again?',
          ],
        },
        {
          kind: 'paragraph',
          text: 'The last one carries the most weight, and hesitation counts as an answer. If you doubt what someone would say to it, leave them off.',
        },
        {
          kind: 'paragraph',
          text: 'Some companies allow former employers to confirm only dates and title. That is a policy, and it says nothing about you. In that case a former manager may agree to speak personally, or you can offer a colleague who has left.',
        },
      ],
      action: {
        label: 'Line up your stories with your resume',
        href: '/signup',
        note: 'Mock interviews on paid plans ask about your experience, so your own version and your reference’s version of the story will match.',
        signedIn: true,
      },
    },
    {
      id: 'format',
      title: 'Format for the list',
      blocks: [
        {
          kind: 'example',
          title: 'One entry',
          text: 'Carol Jensen\nDirector of Operations, Northgate Foods\nMy manager from 2021 to 2025\n(555) 010-0188, best after 3 p.m. Central\ncarol.jensen@example.com',
          why: 'Everything the caller needs, including how you know each other. Use the same font and heading as your resume.',
        },
        {
          kind: 'compare',
          weak: 'References available upon request.',
          strong: 'Leave the line off your resume and keep the list ready to send within an hour.',
        },
      ],
    },
    {
      id: 'hard',
      title: 'Awkward cases',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Your current boss does not know. Tell the employer: “Please don’t contact my present employer until we have an agreement.” This is an ordinary request. Offer a former manager in the meantime.',
        },
        {
          kind: 'paragraph',
          text: 'You left on bad terms. List someone else from the same company, and be ready to explain in one calm sentence if they ask why your manager is not there.',
        },
        {
          kind: 'paragraph',
          text: 'You have been away from work. A volunteer coordinator, a course instructor or a client from freelance work is fine. So is a manager from five years ago, if you remind them who you are.',
        },
        {
          kind: 'paragraph',
          text: 'A reference check is a conversation. A background check by a screening company is a separate step with rules of its own: the employer needs your written permission first. If something in the report may cost you the job, they have to give you a copy before they decide, and you can dispute mistakes with the company that made it.',
          sourceIds: ['ftc'],
        },
        {
          kind: 'links',
          items: [
            {
              label: 'Writing after an interview',
              href: '/en/blog/follow-up-email-after-interview',
            },
            { label: 'Explaining a gap', href: '/en/blog/how-to-explain-a-gap-in-your-resume' },
          ],
        },
      ],
    },
  ],
  faq: [
    {
      question: 'Do employers always call references?',
      answer:
        'No. Some skip them, some use an online form and some call every name. Prepare as if they will.',
    },
    {
      question: 'Does a reference check mean I got the job?',
      answer:
        'It is a good sign, because few companies spend the time on people they do not plan to hire. It is still not an offer, so do not resign yet.',
    },
    {
      question: 'Can I use a friend or a relative as a reference?',
      answer:
        'A relative, no. A friend only if you worked together, and then describe them as a colleague.',
    },
    {
      question: 'Can a former employer give a bad reference?',
      answer:
        'Generally yes, if what they say is true. Many companies limit themselves to dates and title to avoid disputes. State laws differ.',
    },
  ],
  sources: [
    {
      id: 'uc',
      title: 'References on a resume: everything you need to know',
      publisher: 'University of Cincinnati',
      url: 'https://www.uc.edu/blog/references-on-resume.html',
      date: '2026-12-21',
    },
    {
      id: 'ftc',
      title: 'Employer background checks and your rights',
      publisher: 'Federal Trade Commission',
      url: 'https://consumer.ftc.gov/articles/employer-background-checks-and-your-rights',
      date: '2026-12-21',
    },
  ],
  related: [
    'follow-up-email-after-interview',
    'job-offer-rescinded',
    'questions-to-ask-in-an-interview',
  ],
  queries: ['references for a job', 'references for a job format', 'reference check questions'],
};
