import type { LocalizedGuide } from '../../guides/localized';

/** EN, US market. New topic. CMU, EEOC and eCFR pages opened on 2026-12-21. */
export const EN_OVERQUALIFIED: LocalizedGuide = {
  language: 'en',
  kind: 'blog',
  slug: 'overqualified-for-a-job',
  title: 'Overqualified for a Job? Apply Without Hiding Experience',
  description:
    'What employers mean by overqualified, how to answer the worry on your resume and in the interview, and when the word may be covering an age problem.',
  h1: 'Overqualified for a job? How to apply without hiding your experience',
  crumb: 'Overqualified for a job',
  eyebrow: 'Applications',
  lead: 'Nobody turns you down for knowing too much. They turn you down because they think you will be bored, expensive or gone by summer. You can answer each of those.',
  short: {
    text: '“Overqualified” usually means one of three worries: you will leave, you will want more money, or you will not enjoy taking direction. Say early why you want this job at this level, in the first lines of your resume and again in the interview. Trim old senior detail that has nothing to do with the role, but keep titles and dates true. And name a salary range that fits the posting before they have to ask.',
    table: {
      caption: 'The worry and the answer',
      head: ['What they think', 'What helps'],
      rows: [
        ['You will leave in six months', 'A reason that will still be true in two years'],
        ['You cost too much', 'A range inside theirs, stated early'],
        ['You will not take direction', 'An example of working for someone junior to you'],
        ['You will be bored', 'The part of the daily work you like'],
      ],
    },
  },
  publishedAt: '2026-12-21',
  updatedAt: '2026-12-21',
  primaryAction: {
    label: 'See which roles fit your experience now',
    href: '/signup',
    note: 'The service reads your resume and shows the roles your experience supports, so you can compare a step down with a step sideways.',
    signedIn: true,
  },
  sections: [
    {
      id: 'why',
      title: 'What the research found',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Researchers led by Carnegie Mellon University tested this with hiring managers. The managers accepted that strong candidates could do the job. What they doubted was commitment, and so they leaned toward someone with less experience.',
          sourceIds: ['cmu'],
        },
        {
          kind: 'paragraph',
          text: 'One of the authors, Oliver Hahl, had practical advice: talk about commitment directly, in the cover letter and in the interview, with a reason that is yours. A person inside the company who can vouch that you want this particular job helps as well.',
          sourceIds: ['cmu'],
        },
        {
          kind: 'paragraph',
          text: 'So more proof of skill is the wrong response. They already believe you can do it.',
        },
      ],
    },
    {
      id: 'reason',
      title: 'Find your true reason first',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Write down why you want a job below your last one. If the honest answer is “I need income and this was open”, it is a fair reason, and you will still need a second one that keeps you there. Look at the duties and find the part you would do gladly every week.',
        },
        {
          kind: 'list',
          ordered: false,
          items: [
            'You managed people and want to go back to doing the work.',
            'You are moving to a new field and expect to start lower.',
            'You want a shorter commute, fixed hours or no travel.',
            'You know this product or these customers and care about them.',
          ],
        },
        {
          kind: 'compare',
          weak: 'I am flexible and willing to consider any position, including at a lower level.',
          strong:
            'I ran a team of twelve for six years and missed doing the analysis myself. This job is the analysis, which is why I applied for it and not for the manager role next to it.',
        },
      ],
    },
    {
      id: 'resume',
      title: 'Edit the resume without hiding anything',
      blocks: [
        {
          kind: 'paragraph',
          text: 'You choose what to give space to. That is editing. Changing “Director” to “Analyst” is not editing, and it falls apart in a reference call.',
        },
        {
          kind: 'checklist',
          title: 'Fair changes',
          items: [
            'open with a summary that names this role and why you want it;',
            'lead with hands-on work, and give budget and headcount one line;',
            'cover roughly the last 10 to 15 years, with earlier jobs in one line or not at all;',
            'leave off graduation years if they are not asked for;',
            'drop the second degree or certificate if it has nothing to do with the job.',
          ],
        },
        {
          kind: 'example',
          title: 'Summary for a step down',
          text: 'Payroll specialist with 15 years in payroll and HR, the last five leading a team. Returning to hands-on payroll by choice: multi-state filings, ADP, year-end W-2s. Based in Columbus and looking for a long-term role with regular hours.',
          why: 'It shows the seniority, says “by choice” and answers how long the person plans to stay.',
        },
        {
          kind: 'links',
          items: [
            {
              label: 'How to tailor a resume step by step',
              href: '/en/blog/how-to-tailor-your-resume',
            },
          ],
        },
      ],
      action: {
        label: 'Prepare a resume for this level of role',
        href: '/signup',
        note: 'The tailored version is built from your confirmed facts. Titles and dates stay as they are.',
        signedIn: true,
      },
    },
    {
      id: 'interview',
      title: 'When they say it to your face',
      blocks: [
        {
          kind: 'paragraph',
          text: 'It is a good sign. An interviewer who says “you seem overqualified” is still deciding, and has just told you the objection.',
        },
        {
          kind: 'example',
          title: 'A 30-second answer',
          text: 'I can see why you would ask. I have done bigger jobs, and I know what I am giving up. I want this one because it is close to the customers, and that was the part I liked most. I have seen the range in the posting and it works for me. In my last role I reported to someone ten years younger, and we got on well. What would worry you most about having me here?',
          why: 'It covers money, motive and hierarchy, and then hands the question back so you hear the real concern.',
        },
        {
          kind: 'paragraph',
          text: 'Do not promise to stay for five years. Nobody believes it. “I am not looking for a stopgap” is enough when the rest of the answer supports it.',
        },
      ],
    },
    {
      id: 'age',
      title: 'When “overqualified” may mean “too old”',
      blocks: [
        {
          kind: 'paragraph',
          text: 'The federal Age Discrimination in Employment Act protects applicants who are 40 or older, at employers with 20 or more employees. Many states go further. Being told you are overqualified does not prove discrimination, but remarks about “digital natives” or your retirement plans are worth writing down.',
          sourceIds: ['eeoc'],
        },
        {
          kind: 'paragraph',
          text: 'Employers may ask your date of birth: under federal rules the question alone is not a violation, although it gets close scrutiny. If you think age decided it, note the date and the exact words. The basic time limit to file a charge with the EEOC is 180 days, and longer in many states.',
          sourceIds: ['ecfr', 'eeoc'],
        },
      ],
    },
  ],
  faq: [
    {
      question: 'What does overqualified mean?',
      answer:
        'That your experience or education is above what the job needs. As a reason for rejection, it usually stands for a worry about how long you will stay or what you will cost.',
    },
    {
      question: 'Should I leave a degree off my resume?',
      answer:
        'You can leave out a degree that has nothing to do with the job, since a resume is a selection. If an application form asks for all your education, answer it fully.',
    },
    {
      question: 'Should I accept a lower salary to get the job?',
      answer:
        'Only if you can live on it for a couple of years. Look at the posted range, decide before the interview and do not count on a quick raise.',
    },
    {
      question: 'Is it legal to reject someone for being overqualified?',
      answer:
        'Generally it can be, when the reason has nothing to do with a protected characteristic such as age. If you suspect age was behind it, ask the EEOC or an employment lawyer.',
    },
  ],
  sources: [
    {
      id: 'cmu',
      title: 'Study shows hiring managers view overqualified job seekers as lacking commitment',
      publisher: 'Carnegie Mellon University',
      url: 'https://www.cmu.edu/news/stories/archives/2019/july/overqualified-job-seekers.html',
      date: '2019-07-11',
    },
    {
      id: 'eeoc',
      title: 'Age discrimination',
      publisher: 'US Equal Employment Opportunity Commission',
      url: 'https://www.eeoc.gov/age-discrimination',
      date: '2026-12-21',
    },
    {
      id: 'ecfr',
      title: '29 CFR 1625.5, Employment applications',
      publisher: 'Electronic Code of Federal Regulations',
      url: 'https://www.ecfr.gov/current/title-29/subtitle-B/chapter-XIV/part-1625/subpart-A/section-1625.5',
      date: '2026-12-21',
    },
  ],
  related: [
    'how-to-tailor-your-resume',
    'follow-up-email-after-interview',
    'how-to-explain-a-gap-in-your-resume',
  ],
  queries: ['overqualified for a job', 'overqualified meaning'],
};
