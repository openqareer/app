import type { LocalizedGuide } from '../../guides/localized';

/** EN, US market. New topic. WHO page opened on 2026-12-21. No medical advice; the 988 Lifeline is given for reference. */
export const EN_SEARCH_BURNOUT: LocalizedGuide = {
  language: 'en',
  kind: 'blog',
  slug: 'job-search-burnout',
  title: 'Job Search Burnout: How to Cut the Load and Keep Going',
  description:
    'Job search burnout: how to tell it from a bad week, what to drop first, a lighter weekly plan, what to say to family and where to get support in the US.',
  h1: 'Job search burnout: how to cut the load and keep going',
  crumb: 'Job search burnout',
  eyebrow: 'Job search',
  lead: 'By month three you can recite your resume, you flinch at email, and rejection has started to feel like information about you. Most of it is information about volume.',
  short: {
    text: 'Stop for two or three days, with a date to start again. Then cut the search by half: fewer applications, chosen better, inside fixed hours. Drop scrolling job boards first, because it takes the most time and returns the least. Set goals you control, such as five good applications a week, and do one thing a week with another person. If you feel hopeless or cannot sleep or eat properly, talk to a doctor. In the US you can call or text 988 at any hour.',
    table: {
      caption: 'What to cut and what to keep',
      head: ['Cut', 'Keep'],
      rows: [
        ['Scrolling job boards in the evening', 'Two saved alerts, read once a day'],
        ['Applications with a match you doubt', 'Three to five a week that fit'],
        ['Checking email all day', 'Two set times'],
        ['Rewriting your resume from scratch', 'One base version, small changes'],
        ['Searching on weekends', 'One day a week with no search at all'],
      ],
    },
  },
  publishedAt: '2026-12-21',
  updatedAt: '2026-12-21',
  primaryAction: {
    label: 'Let one list replace the scrolling',
    href: '/signup',
    note: 'The service gathers vacancies from many sources, removes repeats and puts the closest matches first. You still choose and apply yourself.',
    signedIn: true,
  },
  sections: [
    {
      id: 'signs',
      title: 'A bad week or something more',
      blocks: [
        {
          kind: 'paragraph',
          text: 'The World Health Organization uses “burn-out” only for problems at work, and describes it as exhaustion, growing distance or cynicism about the job, and feeling less effective. A job search is not covered by that definition. People who have been searching for months often recognize all three anyway.',
          sourceIds: ['who'],
        },
        {
          kind: 'checklist',
          title: 'Signs that the search needs to change',
          items: [
            'you apply to jobs you do not want, just to have applied;',
            'you put off replying to a recruiter who wrote to you;',
            'you cannot say what you did with the last four hours;',
            'an interview invitation feels like bad news;',
            'you have stopped seeing people because they will ask.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'One of these after a rejection is a bad week. Three of them for two weeks means the plan is wearing you out, and more effort on the same plan will make it worse.',
        },
      ],
    },
    {
      id: 'stop',
      title: 'Take a break that has an end',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Pick two or three days and write down the hour you will start again. Turn off job alerts, tell one person, and answer only messages about interviews already booked. If you are collecting unemployment, check your state’s weekly work search rules first so that a pause does not cost you a payment.',
        },
        {
          kind: 'paragraph',
          text: 'A break with no end date tends to turn into avoidance. By Thursday it feels worse than searching did.',
        },
      ],
    },
    {
      id: 'week',
      title: 'A lighter week',
      blocks: [
        {
          kind: 'table',
          caption: 'About 12 hours if you are out of work, 5 if you have a job',
          head: ['Day', 'Out of work', 'Working'],
          rows: [
            ['Monday', 'Read alerts, choose 4 jobs (2 h)', 'Choose 2 jobs (30 min)'],
            ['Tuesday', '2 applications (3 h)', '1 application (1.5 h)'],
            ['Wednesday', '1 call with a person (1 h)', 'Off'],
            ['Thursday', '2 applications (3 h)', '1 application (1.5 h)'],
            ['Friday', 'Follow-ups, notes, close old rows (1 h)', '1 message to a person (30 min)'],
            ['Weekend', 'One skill or interview practice (2 h)', 'Practice or rest (1 h)'],
          ],
        },
        {
          kind: 'paragraph',
          text: 'It looks thin. Compare it with what you did last week, counting only the hours that produced an application or a conversation.',
        },
        {
          kind: 'paragraph',
          text: 'There is research behind doing this with structure and company. A review of 47 studies of job search programs found that the odds of getting a job were 2.67 times higher for people who took part than for those who did not. The programs that worked combined skills with motivation, such as goal setting and support from others. A calendar and a friend are not a program, though they borrow two of its parts.',
          sourceIds: ['meta'],
        },
      ],
      action: {
        label: 'Make each application lighter to prepare',
        href: '/signup',
        note: 'Tailored resumes and letters are drafted from facts in your resume, and you check them. The free plan includes two a month.',
        signedIn: true,
      },
    },
    {
      id: 'goals',
      title: 'Count what you control',
      blocks: [
        {
          kind: 'compare',
          weak: 'Goal: get a job by February.',
          strong:
            'Goal: four applications I would be glad to hear back from, and one conversation, by Friday.',
        },
        {
          kind: 'paragraph',
          text: 'The first one fails every day until it succeeds. The second can be finished on a Friday afternoon, and then you are allowed to close the laptop.',
        },
        {
          kind: 'paragraph',
          text: 'If the numbers have not moved after four weeks, change one thing: the target role, the resume or the way you reach people. Ask someone in your field to look over three recent applications. It is hard to see your own search clearly when you are this tired.',
        },
        {
          kind: 'links',
          items: [
            {
              label: 'Find where your applications stall',
              href: '/en/blog/no-response-to-job-applications',
            },
            {
              label: 'How long searches take',
              href: '/en/blog/how-long-does-it-take-to-find-a-job',
            },
          ],
        },
      ],
    },
    {
      id: 'people',
      title: 'Tell people what helps',
      blocks: [
        {
          kind: 'paragraph',
          text: '“Any news?” is meant kindly and lands like a bill. Give people something better to ask.',
        },
        {
          kind: 'example',
          title: 'Message to family',
          text: 'I am sending out a few applications a week and I will tell you when there is news. Until then, please don’t ask how it is going. What would help is lunch on Wednesdays.',
          why: 'It sets the rule, promises to share news and gives them something to do.',
        },
        {
          kind: 'paragraph',
          text: 'Look for people in the same position too. Public libraries, American Job Centers and alumni groups run free job search groups. An hour with people who understand can do more than an hour of applications.',
        },
      ],
    },
    {
      id: 'help',
      title: 'When to get help',
      blocks: [
        {
          kind: 'paragraph',
          text: 'If you feel low most of the day for two weeks, have stopped sleeping or eating normally, or are drinking more to get through it, see a doctor or a counselor. Community health centers often charge on a sliding scale if you have lost your insurance.',
        },
        {
          kind: 'paragraph',
          text: 'If you are thinking about suicide, or just need to talk to someone tonight, call or text 988, the Suicide and Crisis Lifeline. It is free, confidential and open around the clock in the US. If you are in immediate danger, call 911.',
          sourceIds: ['988'],
        },
      ],
    },
  ],
  faq: [
    {
      question: 'Is it normal to be exhausted by a job search?',
      answer:
        'Yes. It is repetitive work with little feedback and frequent rejection. Being tired of it does not mean that you are bad at it.',
    },
    {
      question: 'How long a break should I take from job searching?',
      answer:
        'Two or three days is enough for most people, a week if you can afford it. Decide on the restart date before you begin, and keep any interviews already booked.',
    },
    {
      question: 'How many hours a day should I spend looking for a job?',
      answer:
        'Two or three focused hours are plenty for most people. We found no study that sets an ideal number. Stop when you catch yourself scrolling.',
    },
    {
      question: 'Should I take any job to end it?',
      answer:
        'A temporary or part-time job can ease the pressure on money and give the week a shape. Take it as a bridge if you need one, and keep a few hours a week for the search.',
    },
  ],
  sources: [
    {
      id: 'who',
      title: 'Burn-out an “occupational phenomenon”',
      publisher: 'World Health Organization',
      url: 'https://www.who.int/standards/classifications/frequently-asked-questions/burn-out-an-occupational-phenomenon',
      date: '2026-12-21',
    },
    {
      id: 'meta',
      title: 'Effectiveness of job search interventions: a meta-analytic review',
      publisher: 'Psychological Bulletin, via Monash University',
      url: 'https://research.monash.edu/en/publications/effectiveness-of-job-search-interventions-a-meta-analytic-review/',
      date: '2014-07-01',
    },
    {
      id: '988',
      title: '988 Suicide and Crisis Lifeline',
      publisher: '988 Lifeline',
      url: 'https://988lifeline.org/get-help/',
      date: '2026-12-21',
    },
  ],
  related: [
    'how-many-job-applications-does-it-take',
    'how-long-does-it-take-to-find-a-job',
    'laid-off-what-to-do',
  ],
  queries: ['job search burnout', 'how to avoid job search burnout', 'job search exhaustion'],
};
