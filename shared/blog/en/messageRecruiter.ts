import type { LocalizedGuide } from '../../guides/localized';

/** EN, US market. New topic. LinkedIn Help, Yale and FTC pages checked on 2026-12-21. */
export const EN_MESSAGE_RECRUITER: LocalizedGuide = {
  language: 'en',
  kind: 'blog',
  slug: 'how-to-message-a-recruiter',
  title: 'How to Find and Message a Recruiter as a Job Seeker',
  description:
    'How to find a recruiter who fills jobs like yours, what each type of recruiter can do for you, and short messages that give them a reason to answer.',
  h1: 'How to find and message a recruiter as a job seeker',
  crumb: 'Message a recruiter',
  eyebrow: 'Networking',
  lead: 'A recruiter is paid to fill a seat for a company. Once you accept that they do not work for you, it gets much easier to be useful to them.',
  short: {
    text: 'Look for recruiters who already fill your kind of job. On LinkedIn, search your job title plus “recruiter” and filter by location or industry, or open a company page and look through its people for “talent acquisition”. Agency names also show up in postings that say “our client”. Then send three or four sentences: the role you want, two facts that qualify you, your location and timing, one question. You should not have to pay for any of it.',
    table: {
      caption: 'Who you are writing to',
      head: ['Type', 'Who pays', 'Best reason to write'],
      rows: [
        ['In-house', 'Their employer, as salary', 'A specific opening at that company'],
        ['Agency, contingency', 'The employer, if you are hired', 'You fit roles they fill often'],
        ['Retained search', 'The employer, in advance', 'You are a senior leader; think long term'],
        ['Staffing firm', 'The employer, by the hour', 'You are open to contract or temp work'],
      ],
    },
  },
  publishedAt: '2026-12-21',
  updatedAt: '2026-12-21',
  primaryAction: {
    label: 'Get your target role clear first',
    href: '/signup',
    note: 'The service reads your resume and shows which roles it supports today. A recruiter’s first question is what you are looking for.',
    signedIn: true,
  },
  sections: [
    {
      id: 'types',
      title: 'What each kind of recruiter can do for you',
      blocks: [
        {
          kind: 'paragraph',
          text: 'In-house recruiters hire for one company. They know which openings are active and they can move your application from the pile to the manager. They cannot help you anywhere else.',
        },
        {
          kind: 'paragraph',
          text: 'Contingency recruiters at agencies are paid only when their candidate is hired, usually a share of the first year’s salary. An overview from the Yale School of Management puts them at 20 to 30 open roles at a time. So they move fast, and they go quiet the minute you stop fitting something on their desk.',
          sourceIds: ['yale'],
        },
        {
          kind: 'paragraph',
          text: 'Retained firms get paid up front for senior searches and handle only a few. If you are a director or above, introduce yourself long before you need a job. Below that level they are rarely the right door.',
          sourceIds: ['yale'],
        },
      ],
    },
    {
      id: 'find',
      title: 'Five ways to find the right one',
      blocks: [
        {
          kind: 'list',
          ordered: true,
          items: [
            'Search LinkedIn for people with “recruiter” or “talent acquisition” plus your field: “recruiter civil engineering Denver”.',
            'Open the company’s LinkedIn page, go to People and type “recruiter”.',
            'Read postings in your field that say “our client is looking for”. The agency’s name is at the top, and it clearly fills your type of role.',
            'Ask two former colleagues who placed them. This gives you a name and an introduction.',
            'Look at who has viewed or messaged you over the past year. Old messages from recruiters can be answered today.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'You can also let them find you. LinkedIn’s Open to Work setting has a recruiters-only option that adds no frame to your photo. LinkedIn tries to hide it from recruiters at your current employer and says it cannot guarantee complete privacy, so keep your present company listed correctly on your profile.',
          sourceIds: ['otw'],
        },
      ],
    },
    {
      id: 'messages',
      title: 'Messages that get an answer',
      blocks: [
        {
          kind: 'paragraph',
          text: 'LinkedIn limits free accounts to a few personalized invitations a month, up to 200 characters each. Its help pages gave three on one page and five on another when we checked. Save them for people you want to reach most.',
          sourceIds: ['notes', 'limit'],
        },
        {
          kind: 'example',
          title: 'Invitation note under 200 characters',
          text: 'Hi Dana, I see you hire estimators in Denver. I have 6 years in commercial concrete and am looking for a senior estimator role from March. Could we connect?',
          why: 'It has a role, a number, a place and a date, and it can be read on a phone lock screen.',
        },
        {
          kind: 'example',
          title: 'To an in-house recruiter about a posted job',
          text: 'Hi Luis,\n\nI applied today for the payroll manager role (R-2291). I run payroll for 900 people in four states and moved us to Workday last year, which I noticed is the system you use.\n\nIs the role still open, and are you the right person for it?\n\nThanks,\nErin',
          why: 'The job number saves Luis a search. The question can be answered in one line.',
        },
        {
          kind: 'example',
          title: 'To an agency recruiter',
          text: 'Hi Tom,\n\nYou placed a former colleague of mine, Ana Ruiz, at Corebridge. I am a QA lead in Austin, eight years, mostly medical devices. I am looking for a lead or manager role, $125,000 and up, on-site or hybrid, and could start in four weeks.\n\nDo you handle searches like that? Resume attached.\n\nKen',
          why: 'Tom can decide in ten seconds whether Ken fits something. Pay and timing are included because he would have to ask anyway.',
        },
        {
          kind: 'compare',
          weak: 'Hi, I am looking for new opportunities. Please let me know if you have anything suitable. Resume attached.',
          strong:
            'Hi Dana, I am a senior estimator in Denver looking for commercial work from March. Do you handle roles like that?',
        },
      ],
    },
    {
      id: 'after',
      title: 'After they answer, and when they don’t',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Reply the same day if you can. Ask which company it is before you agree to be submitted, and keep a list of who has sent you where. When two agencies submit the same person to one employer, it can turn into an argument about the fee, and the simplest way out is to skip the candidate.',
        },
        {
          kind: 'paragraph',
          text: 'Silence usually means nothing on the desk fits. Write once more after a week. After that, try again in two months with something new to say.',
        },
        {
          kind: 'checklist',
          title: 'Ask an agency recruiter',
          items: [
            'which company is it, and is the role approved;',
            'what is the pay range, and is it W-2 or 1099;',
            'how many people have you placed with this manager;',
            'will you ask me before sending my resume anywhere.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'One thing should end the conversation: a fee. The Federal Trade Commission says honest placement firms do not typically charge candidates, because the hiring company pays them.',
          sourceIds: ['ftc'],
        },
      ],
      action: {
        label: 'Have a resume ready for the role you name',
        href: '/signup',
        note: 'The free plan includes two tailored resumes with letters a month. You check them and send them yourself.',
        signedIn: true,
      },
    },
    {
      id: 'expect',
      title: 'What a recruiter will not do',
      blocks: [
        {
          kind: 'paragraph',
          text: 'They will not look for a job on your behalf, and most will not help with a change of career, because the client asked for someone who has done it before. Treat recruiters as one channel of several.',
        },
        {
          kind: 'links',
          items: [
            { label: 'Plans that show ways to reach people at a company', href: '/en/tariffs' },
            { label: 'Is there a hidden job market?', href: '/en/blog/hidden-job-market' },
          ],
        },
      ],
    },
  ],
  faq: [
    {
      question: 'Can a recruiter find me a job?',
      answer:
        'A recruiter can put you forward for a job they are already filling. They search for people to fit jobs, so a clear target role makes you easier to place.',
    },
    {
      question: 'Do I have to pay a recruiter?',
      answer:
        'Normally no. The employer pays. If someone asks you for money before you have a job, walk away.',
    },
    {
      question: 'Should I message the recruiter or the hiring manager?',
      answer:
        'The recruiter about the process, the manager about the work. If you can find only one of them, write to that one.',
    },
    {
      question: 'How many recruiters should I work with?',
      answer:
        'Two or three agencies in your field are enough. Tell each one where you have already been submitted.',
    },
  ],
  sources: [
    {
      id: 'yale',
      title: 'Not all recruiters are created equal (and why that matters more than you think)',
      publisher: 'Yale School of Management, Career Development Office',
      url: 'https://cdo.som.yale.edu/blog/2025/09/11/not-all-recruiters-are-created-equal-and-why-that-matters-more-than-you-think/',
      date: '2025-09-11',
    },
    {
      id: 'otw',
      title: 'Let recruiters know you’re Open to Work',
      publisher: 'LinkedIn Help',
      url: 'https://www.linkedin.com/help/linkedin/answer/a507508',
      date: '2026-12-21',
    },
    {
      id: 'notes',
      title: 'Personalize invitations to connect',
      publisher: 'LinkedIn Help',
      url: 'https://www.linkedin.com/help/linkedin/answer/a563153',
      date: '2026-12-21',
    },
    {
      id: 'limit',
      title: 'Invitation limit reached',
      publisher: 'LinkedIn Help',
      url: 'https://www.linkedin.com/help/billing/answer/a550555',
      date: '2026-12-21',
    },
    {
      id: 'ftc',
      title: 'Job scams',
      publisher: 'Federal Trade Commission',
      url: 'https://consumer.ftc.gov/articles/job-scams',
      date: '2026-12-21',
    },
  ],
  related: ['linkedin-job-search', 'hidden-job-market', 'follow-up-email-after-interview'],
  queries: [
    'how to find a recruiter',
    'how to find a recruiter on linkedin',
    'how to message a recruiter',
  ],
};
