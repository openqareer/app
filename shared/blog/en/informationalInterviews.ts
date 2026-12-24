import type { LocalizedGuide } from '../../guides/localized';

/** EN, US market. New topic. University pages opened on 2026-12-21. */
export const EN_INFORMATIONAL_INTERVIEWS: LocalizedGuide = {
  language: 'en',
  kind: 'blog',
  slug: 'informational-interviews',
  title: 'Informational Interviews: How to Ask and What to Ask',
  description:
    'How to get an informational interview with someone you do not know: request emails, 12 questions sorted by goal, a 20-minute plan and a thank you email.',
  h1: 'Informational interviews: how to ask and what to ask',
  crumb: 'Informational interviews',
  eyebrow: 'Networking',
  lead: 'In an informational interview, you ask someone about their work for 20 minutes. Most people like the question. What they do not like is finding out halfway through that you wanted a job.',
  short: {
    text: 'An informational interview is a short talk with someone who does work you are curious about. You ask the questions and you do not ask for a job. Write four sentences: who you are, why this person, what you want to know, and a request for 15 or 20 minutes. Prepare six questions, finish on time, and send a thank you the same day that mentions one thing you will do with the advice.',
    table: {
      caption: 'A 20-minute plan',
      head: ['Minutes', 'What happens'],
      rows: [
        ['0 to 2', 'Thank them, say who you are in two sentences'],
        ['2 to 12', 'Their work: a normal week, the hard parts'],
        ['12 to 17', 'Your question: how your background looks to them'],
        ['17 to 19', '“Who else should I talk to?”'],
        ['19 to 20', 'Thank them and stop'],
      ],
    },
  },
  publishedAt: '2026-12-21',
  updatedAt: '2026-12-24',
  primaryAction: {
    label: 'Pick the roles worth asking about',
    href: '/signup',
    note: 'The service shows which roles your experience supports and where the gaps are, which gives you better questions to ask.',
    signedIn: true,
  },
  sections: [
    {
      id: 'who',
      title: 'Who to ask',
      blocks: [
        {
          kind: 'list',
          ordered: true,
          items: [
            'People you know who know someone. Ask three friends, “Who do you know in hospital administration?”',
            'Alumni of your school. On the school’s LinkedIn page, open Alumni and filter by employer or job.',
            'Former colleagues who changed fields.',
            'Strangers with the job you want who write or speak about it in public.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'Aim one or two levels above where you would start. A person two years into the job remembers how they got in. A vice president can tell you where the field is going, but got in under rules that no longer apply.',
        },
      ],
    },
    {
      id: 'request',
      title: 'The request',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Career offices give similar advice about the request. The University of Illinois suggests asking for a specific amount of time, such as 20 minutes, and naming the person who referred you. Reed College warns against writing to a stranger out of the blue to ask for a job or for connections.',
          sourceIds: ['uiuc', 'reed'],
        },
        {
          kind: 'example',
          title: 'To an alum',
          text: 'Subject: Fellow Ohio State grad, question about supply chain work\n\nHi Marcus,\n\nI found you through the Ohio State alumni page. I manage a restaurant and am thinking about moving into purchasing, and I saw that you went from hospitality to supply chain at Corebridge.\n\nCould I ask you a few questions about how you made that move? Fifteen minutes by phone would be plenty. I am free most weekday mornings and can work around your schedule.\n\nThank you,\nAlisha',
          why: 'It shows she read his profile, and the question is one that he in particular can answer.',
        },
        {
          kind: 'example',
          title: 'Follow-up after a week',
          text: 'Hi Marcus, just bringing this back up in case it got buried. If a call is hard to fit in, I would be glad to send two questions by email instead. Alisha',
          why: 'One follow-up is fine and offers an easier option. After that, write to someone else.',
        },
        {
          kind: 'compare',
          weak: 'I would love to pick your brain about opportunities at your company.',
          strong:
            'Could I ask you how you moved from hospitality to supply chain? Fifteen minutes would be plenty.',
        },
      ],
    },
    {
      id: 'questions',
      title: 'Twelve questions, sorted by what you need',
      blocks: [
        {
          kind: 'table',
          caption: 'Choose six; you will get to four or five',
          head: ['You want to know', 'Ask'],
          rows: [
            [
              'What the work is like',
              'What did you do yesterday? What takes more time than people think? What makes a bad week?',
            ],
            [
              'Whether you can get in',
              'What did your last new colleague do before? What would worry you about my background? What would you learn first?',
            ],
            [
              'Whether it is worth it',
              'What do people leave for? What does the next level look like? What has changed in the last two years?',
            ],
            [
              'Where to go next',
              'Who else should I talk to? What do people in this field read? Is there an event worth attending?',
            ],
          ],
        },
        {
          kind: 'paragraph',
          text: 'Ask about pay in terms of the market: “What range is normal for someone starting out here?” Never ask what the person earns.',
        },
        {
          kind: 'paragraph',
          text: 'If the talk goes well, they may ask for your resume or mention an opening. Then you can talk about it, because they brought it up.',
        },
      ],
      action: {
        label: 'Keep a resume ready in case they ask',
        href: '/signup',
        note: 'Tailored drafts are based on facts in your resume. You review each one before it goes anywhere.',
        signedIn: true,
      },
    },
    {
      id: 'after',
      title: 'Afterward',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Georgetown’s career center tells students to send a thank you right away, and to keep a record of names, dates and topics. Both habits pay off a month later, when you cannot remember who told you about the certificate.',
          sourceIds: ['gtown'],
        },
        {
          kind: 'example',
          title: 'Thank you email',
          text: 'Hi Marcus,\n\nThank you for your time this morning. I had not known that buyers spend so much of the week on invoices, and that makes my restaurant work look more relevant than I thought.\n\nI signed up for the Excel course you mentioned and will write to Tina this week. I will let you know how it goes.\n\nAlisha',
          why: 'It repeats something he said and tells him what she did about it. That makes the second message, in two months, easy to write.',
        },
        {
          kind: 'paragraph',
          text: 'After three or four of these talks, look at your notes. If the same missing skill came up in most of them, work on that first. If the job sounded dull every time, you have saved yourself a degree.',
        },
        {
          kind: 'links',
          items: [
            { label: 'Changing careers at 40', href: '/en/blog/career-change-at-40' },
            { label: 'Plans that show ways to reach people at a company', href: '/en/tariffs' },
          ],
        },
      ],
    },
  ],
  faq: [
    {
      question: 'How long should an informational interview be?',
      answer:
        'Fifteen to twenty minutes by phone or video, thirty in person. Keep to the time you asked for, and let the other person be the one to extend it.',
    },
    {
      question: 'Can an informational interview lead to a job?',
      answer:
        'It can, usually later and indirectly: someone remembers you when a position opens. Asking for a job during the talk makes that less likely.',
    },
    {
      question: 'What should I wear or bring?',
      answer:
        'Dress as people in that workplace do. Bring a notebook, and pay for the coffee if you meet in person.',
    },
    {
      question: 'What if nobody replies?',
      answer:
        'Write to more people, and make the reason for choosing each one more specific. A mutual contact or a shared school helps more than a better subject line.',
    },
  ],
  sources: [
    {
      id: 'uiuc',
      title: 'Informational interviews',
      publisher: 'The Career Center, University of Illinois Urbana-Champaign',
      url: 'https://careercenter.illinois.edu/informational_interviews',
      date: '2026-12-21',
    },
    {
      id: 'reed',
      title: 'Informational interviews',
      publisher: 'Reed College, Center for Life Beyond Reed',
      url: 'https://www.reed.edu/beyond-reed/career-exploration/informational-interviews.html',
      date: '2026-12-21',
    },
    {
      id: 'gtown',
      title: 'Informational interviews',
      publisher: 'Georgetown University Career Center',
      url: 'https://careercenter.georgetown.edu/major-career-guides/networking/informational-interviews/',
      date: '2026-12-21',
    },
  ],
  related: ['how-to-message-a-recruiter', 'hidden-job-market', 'career-change-at-40'],
  queries: [
    'informational interview',
    'informational interview questions',
    'informational interview request email',
  ],
};
