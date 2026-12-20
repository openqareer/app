import type { LocalizedGuide } from '../../guides/localized';

/**
 * EN, US market. Translation of the Russian `no-replies-to-applications`.
 * No figures, so `sources` is empty. Product claims follow shared/aeoSurface.ts.
 */
export const EN_NO_RESPONSE_TO_APPLICATIONS: LocalizedGuide = {
  language: 'en',
  kind: 'blog',
  translationOf: 'no-replies-to-applications',
  slug: 'no-response-to-job-applications',
  title: 'No Response to Job Applications: How to Diagnose It',
  description:
    'Companies not responding to job applications? Find the stage where yours stall, what to fix first and when to target a different role.',
  h1: 'No response to your job applications? Find where they stall',
  crumb: 'No response to applications',
  eyebrow: 'Job search',
  lead: 'A run of silent applications feels like a verdict, but silence has causes, and they sit at different stages. Until you know which stage is failing, every edit is a guess.',
  short: {
    text: 'Applications usually go unanswered for one of five reasons: the resume does not survive the first screen, the job does not match your experience, the message is weak, you applied late, or the company simply did not reply to everyone. Check your resume and your choice of jobs first, because they are the easiest to verify and fix. If that changes nothing, question the target role.',
    table: {
      caption: 'Where an application gets lost',
      head: ['Stage', 'Sign', 'What to change'],
      rows: [
        [
          'Resume screen',
          'Fast rejections or no reply',
          'Job title, key skills, screening answers',
        ],
        [
          'Job choice',
          'Silence on jobs outside your experience',
          'Apply where you meet the main requirement',
        ],
        ['Message', 'Resume fits, but replies are rare', 'One short note with a relevant fact'],
        ['Timing', 'The role is already closed', 'Apply in the first days after posting'],
        ['Company silence', 'Nothing at all', 'Follow up once, then move on'],
      ],
    },
  },
  publishedAt: '2026-12-17',
  updatedAt: '2026-12-17',
  primaryAction: {
    label: 'Build your profile and see which roles you fit',
    href: '/signup',
    note: 'The service reads your resume, shows which roles your experience supports and scores how well vacancies match it. It does not promise interviews.',
    signedIn: true,
  },
  sections: [
    {
      id: 'diagnose',
      title: 'First, find the stage where you drop out',
      symptom: 'You have sent many applications and cannot say what is wrong with them.',
      blocks: [
        {
          kind: 'paragraph',
          text: 'An application passes through several steps: you pick the job, someone opens your resume, reads it, decides to invite you and reaches you. Silence can start at any of them, and each has its own remedy.',
        },
        {
          kind: 'paragraph',
          text: 'The simplest diagnosis is a log of your applications. After ten or so entries you can see whether one type of job stays silent or all of them do.',
        },
        {
          kind: 'checklist',
          title: 'Record for every application',
          items: [
            'date you applied and date the job was posted;',
            'title, company and a link to the posting;',
            'resume version and whether you sent a note;',
            'status: viewed, reply, rejection, silence;',
            'when you followed up and what happened.',
          ],
        },
      ],
    },
    {
      id: 'resume-screen',
      kicker: 'Stage 1',
      title: 'Your resume does not survive the first screen',
      symptom: 'Rejections arrive within hours, or nothing is opened.',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Many employers filter applications in an applicant tracking system, where recruiters search and sort by words from the posting. On a first pass a person reads your headline, your latest job and your skills. If nothing there matches, they move on.',
        },
        {
          kind: 'list',
          ordered: false,
          items: [
            'Your headline uses a different job title than the posting.',
            'Required skills are described in other words than the employer uses.',
            'The layout hides text in tables, text boxes or images.',
            'Your experience lists duties and no results.',
            'Screening answers on work authorization, location or salary rule you out.',
          ],
        },
        {
          kind: 'compare',
          weak: 'Responsible for working with clients, negotiations and paperwork.',
          strong:
            'Managed 40 small business accounts: negotiated renewals and introduced a weekly overdue report that cut late payments.',
        },
      ],
      action: {
        label: 'Turn your resume into a base of facts',
        href: '/signup',
        note: 'The service parses your resume and prepares a tailored version from confirmed facts only, with no invented experience.',
        signedIn: true,
      },
    },
    {
      id: 'wrong-jobs',
      kicker: 'Stage 2',
      title: 'You are applying to the wrong jobs',
      symptom: 'Jobs outside your experience stay silent or reject you.',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Applying to everything that looks like your field is a common trap. If a posting asks for five years in one area and you have three in a neighboring one, you compete with people who sit closer to the requirement.',
        },
        {
          kind: 'paragraph',
          text: 'Sort jobs into three groups. You meet the main requirements: apply soon and add a note. You miss one or two points: apply and say what makes up for them. You miss the core requirement: expect silence and spend your energy elsewhere.',
        },
        {
          kind: 'example',
          title: 'Example: an analyst and an SQL role',
          text: 'The posting requires SQL and dashboard work. The candidate has Excel and pivot tables, with SQL only planned. This job does not belong in the first group, so it makes sense to look for roles where SQL is preferred, and close the gap in parallel.',
          why: 'The decision turns on the main requirement, not the job title. One missing core skill outweighs ten matched details.',
        },
      ],
      action: {
        label: 'See jobs with a match score and the gaps',
        href: '/signup',
        note: 'The service gathers vacancies from company job boards and open feeds, merges duplicates and scores each against your resume.',
        signedIn: true,
      },
    },
    {
      id: 'follow-up',
      kicker: 'Stage 3',
      title: 'Message, timing and the follow-up',
      symptom: 'Your resume fits, the jobs fit, and replies are still rare.',
      blocks: [
        {
          kind: 'paragraph',
          text: 'A note matters when you have something to explain: a change of field, a break or a move. A few lines with one relevant fact beat a long template.',
        },
        {
          kind: 'list',
          ordered: true,
          items: [
            'Wait about a week or two, then ask the recruiter whether the role is still open and what happens next.',
            'Do not send the same application again for the same job.',
            'Mark it as silent in your log and keep applying elsewhere.',
            'If the company has another role that fits, apply to it separately.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'Some companies reply only to people they invite, some postings stay open while nobody reads them, and some roles go to internal candidates. One silent application tells you very little.',
        },
      ],
      action: {
        label: 'Keep all your applications in one list',
        href: '/signup',
        note: 'You prepare the resume and letter for a job, review them and send the application yourself. The service does not send it for you.',
        signedIn: true,
      },
    },
    {
      id: 'change-target',
      kicker: 'When to change the target',
      title: 'When the problem is the role, not the wording',
      symptom: 'You rewrote the resume and narrowed the search, and nothing changed.',
      blocks: [
        {
          kind: 'checklist',
          title: 'Signs that an adjacent role is worth a look',
          items: [
            'almost every posting asks for experience you do not have;',
            'there are few openings in your location or work format;',
            'rejections keep coming at the same stage for the same reason;',
            'your strengths show better in a neighboring profession.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'An adjacent role does not mean starting over. Your experience often fits a nearby job title that may ask for less. Compare two or three of them with your background and note which skills are missing.',
        },
      ],
    },
  ],
  faq: [
    {
      question: 'Why am I not hearing back if my resume is good?',
      answer:
        'A good resume can still miss a particular job: the title, the key terms or the main requirement. Compare your resume with the posting line by line.',
    },
    {
      question: 'How long should I wait before following up?',
      answer:
        'There is no fixed rule. If the posting gives a timeline, follow it. Otherwise a week or two is a reasonable point to send one short, polite question.',
    },
    {
      question: 'Should I apply to the same job twice?',
      answer:
        'Only if you changed something substantial and can say what in one line. Sending the same text again looks like a mistake.',
    },
  ],
  sources: [],
  related: ['how-many-job-applications-does-it-take', 'ats-resume-check', 'ghost-jobs'],
  queries: [
    'no response to job applications',
    'companies not responding to job applications',
    'no one responding to job applications',
  ],
};
