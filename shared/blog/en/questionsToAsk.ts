import type { LocalizedGuide } from '../../guides/localized';

/** EN, US market. New topic. Case Western page opened on 2026-12-21; the questions are ours. */
export const EN_QUESTIONS_TO_ASK: LocalizedGuide = {
  language: 'en',
  kind: 'blog',
  slug: 'questions-to-ask-in-an-interview',
  title: 'Questions to Ask an Employer That Change Your Decision',
  description:
    'Questions to ask an employer in an interview, sorted by who is across the table, with what a good and a worrying answer sound like, and which to save for later.',
  h1: 'Questions to ask an employer that can change your decision',
  crumb: 'Questions to ask in an interview',
  eyebrow: 'Interviews',
  lead: '“Do you have any questions for us?” comes in the last five minutes, when everyone is tired. Two good ones will tell you more than ten from a list.',
  short: {
    text: 'Prepare four questions and expect to use two. Ask the manager why the role is open and what a good first six months looks like. Ask a future teammate what a normal week is like and what they would change. Ask the recruiter about the next step and the pay range. Pick questions whose answers could make you say no. Leave out anything the company’s website already answers.',
    table: {
      caption: 'Who to ask what',
      head: ['Person', 'Best first question'],
      rows: [
        ['Recruiter', 'What is the pay range, and what are the next steps?'],
        ['Hiring manager', 'Why is this position open?'],
        ['Teammate', 'What did you work on last week?'],
        ['Senior leader', 'What would make you say this hire was a mistake?'],
        ['HR, after the offer', 'When does health coverage start?'],
      ],
    },
  },
  publishedAt: '2026-12-21',
  updatedAt: '2026-12-21',
  primaryAction: {
    label: 'Rehearse the interview first',
    href: '/signup',
    note: 'Mock interviews with AI are on paid plans and are based on your own experience. They do not predict the employer’s decision.',
    signedIn: true,
  },
  sections: [
    {
      id: 'manager',
      title: 'For the hiring manager',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Case Western Reserve’s career center suggests preparing three or four questions. Give the manager at least two of them, since this is the person whose habits you will live with.',
          sourceIds: ['cwru'],
        },
        {
          kind: 'table',
          caption: 'The answer matters more than the question',
          head: ['Ask', 'Reassuring', 'Worrying'],
          rows: [
            [
              'Why is this position open?',
              'Growth, or a promotion they can name',
              'Third person in two years',
            ],
            [
              'What should be different six months after I start?',
              'Two or three concrete things',
              '“Hit the ground running”',
            ],
            [
              'How do you find out that someone is struggling?',
              'Regular one-on-ones',
              '“People here are self-starters”',
            ],
            [
              'What happened the last time a deadline slipped?',
              'A specific story',
              'A joke about weekends',
            ],
          ],
        },
        {
          kind: 'paragraph',
          text: 'One worrying answer is a reason for a follow-up. A new manager may not know the team’s history yet. Three of them in one conversation is a pattern.',
        },
      ],
    },
    {
      id: 'team',
      title: 'For the people you would work with',
      blocks: [
        {
          kind: 'list',
          ordered: false,
          items: [
            'What did you work on last week?',
            'Which part of this job surprised you after you joined?',
            'Who do you go to when you are stuck?',
            'If you could change one thing about how the team works, what would it be?',
            'When do people here usually log off?',
          ],
        },
        {
          kind: 'paragraph',
          text: 'Teammates are less rehearsed than managers. Listen for how long they pause before the fourth question, and whether two people give you the same answer.',
        },
      ],
      action: {
        label: 'Prepare answers and questions together',
        href: '/signup',
        note: 'The coach works from your resume and goals. The free plan includes three conversations.',
        signedIn: true,
      },
    },
    {
      id: 'recruiter',
      title: 'For the recruiter',
      blocks: [
        {
          kind: 'paragraph',
          text: 'The recruiter is the right person for facts: pay range, location rules, number of interviews, when they want someone to start. Get these on the first call, so you do not spend three rounds on a job that pays $20,000 less than you need.',
        },
        {
          kind: 'paragraph',
          text: 'Advice about pay varies. Some career offices tell students not to raise it in a first interview. With a recruiter it is a normal question for an experienced candidate, and in a growing number of states the range has to be in the ad.',
        },
        {
          kind: 'links',
          items: [
            { label: 'States that require a pay range', href: '/en/blog/pay-transparency-laws' },
            { label: 'Naming your own range', href: '/en/blog/salary-expectations-on-application' },
          ],
        },
      ],
    },
    {
      id: 'second',
      title: 'Second interviews and internal ones',
      blocks: [
        {
          kind: 'paragraph',
          text: 'By the second round, ask about things that came up in the first. It shows that you listened, and it gets you past the prepared answers.',
        },
        {
          kind: 'compare',
          weak: 'What is the company culture like?',
          strong:
            'Last time you mentioned that support and product disagree about priorities. Who decides when they do?',
        },
        {
          kind: 'paragraph',
          text: 'If you are interviewing inside your own company, ask what would happen to your present work, when the move would take place and whether the pay would change with the title.',
        },
      ],
    },
    {
      id: 'offer',
      title: 'Save these for the offer',
      blocks: [
        {
          kind: 'checklist',
          title: 'Ask once they want you',
          items: [
            'When does health coverage start, and what does the plan cost me each month?',
            'How are bonuses decided, and what was paid last year?',
            'How much paid time off is there, and do people take it?',
            'Is there a probation period or a noncompete?',
            'What happens to unvested money if I am laid off?',
          ],
        },
        {
          kind: 'paragraph',
          text: 'Most US jobs are at will, which means that either side can end them at nearly any time. So a verbal promise about a raise in six months is worth little. Ask for it in the offer letter.',
        },
        {
          kind: 'example',
          title: 'Turning an answer into a decision',
          text: 'After the last interview, write one line for each: why it is open, what success looks like, who I would work with, what it pays, what worries me. If you cannot fill in a line, email that question today.',
          why: 'You will be asked to decide within days. An empty line is easier to deal with before the offer than after it.',
        },
      ],
    },
  ],
  faq: [
    {
      question: 'How many questions should I ask?',
      answer:
        'Career offices often suggest preparing three or four. Bring more than you need, since the interviewer will answer some before you get to them.',
    },
    {
      question: 'What if they already answered everything?',
      answer:
        'Say so and go deeper into one: “You covered the first six months. Which of those goals worries you most?”',
    },
    {
      question: 'Can I bring written questions?',
      answer:
        'Yes. A notebook with four lines looks prepared. Reading from a phone looks like texting.',
    },
    {
      question: 'What should I not ask?',
      answer:
        'Anything the website answers, and personal questions about the interviewer. Questions about sick leave or accommodations are legitimate; if you can, raise them with HR.',
    },
  ],
  sources: [
    {
      id: 'cwru',
      title: 'Questions to ask an employer',
      publisher: 'Case Western Reserve University, Center for Career Success',
      url: 'https://case.edu/studentlife/careercenter/career-development/career-resources/tips-job-seekers/interviewing/questions-ask-employer',
      date: '2026-12-21',
    },
  ],
  related: [
    'follow-up-email-after-interview',
    'how-to-negotiate-a-job-offer',
    'one-way-video-interview',
  ],
  queries: ['questions to ask employer in interview', 'second interview questions to ask employer'],
};
