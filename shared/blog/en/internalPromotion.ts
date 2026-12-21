import type { LocalizedGuide } from '../../guides/localized';

/** EN, US market. New topic. WorldatWork articles opened on 2026-12-21. */
export const EN_INTERNAL_PROMOTION: LocalizedGuide = {
  language: 'en',
  kind: 'blog',
  slug: 'internal-promotion-interview',
  title: 'Internal Promotion Interview: Questions and How to Prepare',
  description:
    'Internal promotion interview questions with sample answers, what to do before you apply, how to talk about pay and what to say if a colleague gets the job.',
  h1: 'Internal promotion interview: questions and how to prepare',
  crumb: 'Internal promotion interview',
  eyebrow: 'Interviews',
  lead: 'They know you already, which is the problem. They know the version of you that does the current job, and they need to picture the next one.',
  short: {
    text: 'Prepare as thoroughly as an outsider would. Tell your manager before you apply. Expect questions about why you want the role, what you would change, how you would manage people who are now your peers, and what happens to your present work. Answer with results from inside the company and describe them fully, because the panel may not know them. Ask about pay before you accept, since raises for internal moves are often set by a formula.',
    table: {
      caption: 'How it differs from an outside interview',
      head: ['Outside', 'Inside'],
      rows: [
        [
          'They check whether you are telling the truth',
          'They have seen your work, or heard about it',
        ],
        ['You can start fresh', 'Old mistakes may come up'],
        ['You negotiate from the market', 'You negotiate from your current pay'],
        ['A no ends it', 'You see everyone again on Monday'],
      ],
    },
  },
  publishedAt: '2026-12-21',
  updatedAt: '2026-12-21',
  primaryAction: {
    label: 'Practice the interview out loud',
    href: '/signup',
    note: 'Mock interviews with AI are on paid plans and draw on your own experience. They cannot tell you how your company will decide.',
    signedIn: true,
  },
  sections: [
    {
      id: 'before',
      title: 'Before you apply',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Tell your manager first. In many companies HR will ask them anyway, and hearing it from HR makes a supporter into a skeptic. If you do not trust your manager, talk to HR about when they will be told.',
        },
        {
          kind: 'example',
          title: 'Telling your manager',
          text: 'I want to let you know that I am applying for the team lead opening in billing. I have liked working for you and I am not unhappy here. Would you support it? And is there anything you think I should work on before the interview?',
          why: 'It gives the reason, asks for help and lets the manager say what is on their mind early, while you can still do something about it.',
        },
        {
          kind: 'paragraph',
          text: 'Then have coffee with two people: someone who does the job now or did it recently, and someone who depends on that team. Ask what goes wrong. An outsider cannot do this, so it is your main advantage.',
        },
      ],
    },
    {
      id: 'questions',
      title: 'Questions to expect, with answers',
      blocks: [
        {
          kind: 'example',
          title: 'Why do you want this role?',
          text: 'For the past year I have trained our new billing staff, on top of my own accounts. I noticed that I plan my week around that part. Error rates for the last three people I trained dropped to the team average within a month. I want to do that as my job.',
          why: 'It points to work already being done at the next level and shows a result.',
        },
        {
          kind: 'example',
          title: 'How would you manage people who are your peers today?',
          text: 'I would talk to each of them in the first week and say plainly that things will change. Two of them are friends. I would not be in the group chat anymore, and I would tell them why. If someone’s work slipped, I would raise it in private in the same week, the way I would with anyone.',
          why: 'The panel wants to hear that you have thought about the awkward part. One concrete change, such as the group chat, is more convincing than “I would be fair”.',
        },
        {
          kind: 'example',
          title: 'What would you change?',
          text: 'I would start with the handoff from sales. About one invoice in ten comes back because a field is missing. I would sit with two salespeople for an hour, then change the form. The rest I would leave alone for 60 days.',
          why: 'It is a specific problem with a small first step, and it does not criticize the person who holds the job now.',
        },
        {
          kind: 'list',
          ordered: false,
          items: [
            'What has been your biggest mistake here? Choose one they know about, and explain what is different now.',
            'Who would take over your current work? Come with a name or a plan.',
            'What will you do if you don’t get it? Say that you will stay and keep working on it, if that is true.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'The figures in these answers are invented. Use your own, and say them in full even if the panel “must know” already. Half of them don’t.',
        },
      ],
      action: {
        label: 'Collect your results before the interview',
        href: '/signup',
        note: 'The coach asks about your work and helps you find examples with outcomes. The free plan includes three conversations.',
        signedIn: true,
      },
    },
    {
      id: 'resume',
      title: 'Your resume and your evidence',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Yes, you need a current resume. List each title at the company with its own dates, and give the present one the most space. Bring lines from your last two performance reviews: a manager’s written praise is evidence that no outsider has.',
        },
        {
          kind: 'compare',
          weak: 'As you all know, I have been here for six years and always go the extra mile.',
          strong:
            'Since March I have covered the Ohio accounts as well as my own. Late payments there fell from 40 to 12.',
        },
      ],
    },
    {
      id: 'pay',
      title: 'Pay for an internal move',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Surveys do not agree on the typical raise, partly because they count different things. A 2026 Mercer survey of US employers put the expected increase for a one-level promotion at about 8.5 percent. A Gallagher survey looked at budgets: across organizations, the average budget for promotion increases is planned at 3.4 percent for 2027, after an actual 3.2 percent in 2026. That is what companies set aside, and it should not be read as the raise one promoted person gets. Neither survey tells you what your company does, so ask HR whether there is a standard percentage and what the pay range for the new job is.',
          sourceIds: ['mercer', 'gallagher'],
        },
        {
          kind: 'paragraph',
          text: 'Compare the offer with the range for the job, and leave your current salary out of it. If the range is $78,000 to $95,000 and the formula puts you at $74,000, you have a clear case.',
        },
        {
          kind: 'example',
          title: 'Asking for more',
          text: 'Thank you, I want to do this. The new salary is below the range posted for the position. Since I would be doing the full job from the first day, could we start at $80,000?',
          why: 'It uses the company’s own number. If the answer is no, ask for a review in six months, in writing.',
        },
        {
          kind: 'links',
          items: [
            {
              label: 'More on negotiating an offer',
              href: '/en/blog/how-to-negotiate-a-job-offer',
            },
            {
              label: 'Questions to ask the panel',
              href: '/en/blog/questions-to-ask-in-an-interview',
            },
          ],
        },
      ],
    },
    {
      id: 'no',
      title: 'If someone else gets it',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Congratulate the person the same day, and wait a week before you ask for feedback. Then ask one question: “What would have made me the obvious choice?” Write down the answer and agree on a date to check progress.',
        },
        {
          kind: 'paragraph',
          text: 'If the answer is vague twice in a row, or the date keeps moving, start looking outside as well. A new employer will be interested in the same preparation.',
        },
      ],
    },
  ],
  faq: [
    {
      question: 'Do internal candidates have an advantage?',
      answer:
        'You know the company, and people can vouch for you. The risk is that everyone assumes the rest and prepares less, including you.',
    },
    {
      question: 'Should I write a thank you note after an internal interview?',
      answer:
        'Yes, short and by email. Mention one point from the conversation that you have thought about since.',
    },
    {
      question: 'What should I wear to an internal interview?',
      answer: 'One step more formal than your usual day. It signals that you take it seriously.',
    },
    {
      question: 'Can I apply if I have been in my job for less than a year?',
      answer:
        'Check the policy: many companies ask for 12 months in a position. Your manager can often agree to an exception.',
    },
  ],
  sources: [
    {
      id: 'mercer',
      title: 'Mercer says actual pay increases trailed predictions',
      publisher: 'WorldatWork',
      url: 'https://worldatwork.org/publications/workspan-daily/shrinkage-sign-mercer-says-actual-pay-increases-trailed-predictions',
      date: '2026-12-21',
    },
    {
      id: 'gallagher',
      title: 'Gallagher: employers taking measured approach to 2027 pay budgets',
      publisher: 'WorldatWork',
      url: 'https://worldatwork.org/publications/workspan-daily/gallagher-employers-taking-measured-approach-to-2027-pay-budgets',
      date: '2026-12-21',
    },
  ],
  related: [
    'questions-to-ask-in-an-interview',
    'how-to-negotiate-a-job-offer',
    'overqualified-for-a-job',
  ],
  queries: [
    'internal promotion interview questions',
    'internal promotion salary increase',
    'internal promotion resume',
  ],
};
