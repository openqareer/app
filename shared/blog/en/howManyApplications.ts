import type { LocalizedGuide } from '../../guides/localized';

/** EN, US market. Translation of the Russian `how-many-applications`. Figures carry sources. */
export const EN_HOW_MANY_APPLICATIONS: LocalizedGuide = {
  language: 'en',
  kind: 'blog',
  translationOf: 'how-many-applications',
  slug: 'how-many-job-applications-does-it-take',
  title: 'How Many Job Applications Does It Take to Get Hired?',
  description:
    'No universal number of applications per day or per offer exists. Set a weekly target, track your own conversion and know what to change.',
  h1: 'How many job applications does it take to get a job?',
  crumb: 'How many applications',
  eyebrow: 'Job search',
  lead: 'No single number of job applications fits everyone, and the averages you see online mix very different jobs and people. Your own log answers the question better than any of them.',
  short: {
    text: 'There is no universal figure. Pick a weekly number you can do well, log every application and count how many turn into replies and interviews. After a few weeks and a few dozen applications, your log may suggest whether to change the resume, the target jobs or the volume.',
    table: {
      caption: 'Read your own numbers',
      head: ['What you see', 'Likely place to look'],
      rows: [
        ['Few replies or quick rejections', 'Resume and job fit'],
        ['Resume views, but few interviews', 'Choice of roles, message'],
        ['Interviews, no offers', 'Interview preparation'],
      ],
    },
  },
  publishedAt: '2026-12-17',
  updatedAt: '2026-12-24',
  primaryAction: {
    label: 'Keep your applications in one list',
    href: '/signup',
    note: 'You prepare each application, and nothing is sent until you press the button.',
    signedIn: true,
  },
  sections: [
    {
      id: 'competition',
      title: 'Why applying alone says little about your odds',
      symptom: 'You compare your count with a stranger’s on a forum.',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Competition is heavy in many places. The recruiting platform Ashby reported in May 2026 that applications per hire had tripled since 2021 and that open roles received more than 300 applications on average. This is data from employers that use Ashby, not from every market or profession.',
          sourceIds: ['ashby'],
        },
        {
          kind: 'paragraph',
          text: 'That average is about one opening, not about how many you must send. A candidate who matches a role closely faces different odds from one who applies to everything.',
        },
      ],
    },
    {
      id: 'target',
      title: 'Set a target you can keep',
      symptom: 'You send twenty in one evening, then nothing for a week.',
      blocks: [
        {
          kind: 'list',
          ordered: true,
          items: [
            'Estimate how long a good application takes you, including checking the posting.',
            'Divide the hours you really have each week by that time.',
            'Reserve part of the week for follow-ups and contacting people.',
            'Review the plan after two weeks.',
          ],
        },
        {
          kind: 'example',
          title: 'Example',
          text: 'You have six hours a week and a tailored application takes forty minutes. Two hours go to follow-ups and contacts, leaving room for about six careful applications.',
          why: 'A number you keep for two months produces more information than one burst.',
        },
      ],
      action: {
        label: 'Prepare a resume and letter from your facts',
        href: '/signup',
        note: 'The service drafts a tailored resume and cover letter from confirmed experience. You check and send them.',
        signedIn: true,
      },
    },
    {
      id: 'measure',
      title: 'Measure your own conversion',
      symptom: 'You cannot tell whether the last change helped.',
      blocks: [
        {
          kind: 'checklist',
          title: 'For each application',
          items: [
            'date sent and date posted;',
            'role, company and source;',
            'resume version;',
            'reply, interview, rejection or silence.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'Change one thing at a time, such as the headline or the type of role, so the next batch can show the effect. Small samples swing widely, so do not judge after three applications.',
        },
      ],
      action: {
        label: 'Track statuses in one place',
        href: '/signup',
        note: 'Applications stay in one list together with the materials you used.',
        signedIn: true,
      },
    },
    {
      id: 'quality',
      title: 'When to send more, and when to stop and fix',
      symptom: 'You keep raising the volume and nothing moves.',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Send more if your applications get replies and you simply have too few. Stop and fix if a sizeable batch brings nothing: recheck the resume, the fit of the roles and how fresh the postings are.',
        },
      ],
    },
  ],
  faq: [
    {
      question: 'How many applications per day should I send?',
      answer:
        'As many as you can do properly. A weekly target usually works better than a daily one, because preparation time varies by job.',
    },
    {
      question: 'Is it bad to apply to many jobs at once?',
      answer:
        'Not by itself. It becomes a problem when you stop reading postings and send the same resume to unrelated roles.',
    },
    {
      question: 'How many applications per interview is normal?',
      answer:
        'It varies too widely by field, level and market to give one figure. Compare your own numbers over time.',
    },
  ],
  sources: [
    {
      id: 'ashby',
      title: 'Recruiters see job applications triple — to more than 300 per role',
      publisher: 'HR Dive, reporting Ashby research',
      url: 'https://www.hrdive.com/news/recruiters-see-job-applications-triple-to-more-than-300-per-role/820096/',
      date: '2026-05-13',
    },
  ],
  related: ['no-response-to-job-applications', 'ghost-jobs', 'ats-resume-check'],
  queries: ['how many job applications to get a job', 'how many job applications per day'],
};
