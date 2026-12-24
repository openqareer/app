import type { LocalizedGuide } from '../../guides/localized';

/** EN, US market. Translation of the Russian `career-gap-in-resume`. No figures, no legal claims. */
export const EN_GAP_IN_RESUME: LocalizedGuide = {
  language: 'en',
  kind: 'blog',
  translationOf: 'career-gap-in-resume',
  slug: 'how-to-explain-a-gap-in-your-resume',
  title: 'How to Explain a Gap in Your Resume, With Examples',
  description:
    'How to show a career break on a resume and talk about it in an interview: honest wording for layoffs, caregiving, health, study and travel.',
  h1: 'How to explain a gap in your resume',
  crumb: 'Gap in resume',
  eyebrow: 'Resume',
  lead: 'A gap in your resume is rarely the problem on its own. An unexplained one is, because the reader fills it with their own guess. Name it briefly and move to what you can do now.',
  short: {
    text: 'Show dates honestly, add one short line that says what the break was, and point to anything relevant you did during it: study, freelance work, volunteering or caregiving. In an interview give a two-sentence answer and return to the job. You do not need to share private details, especially about health.',
    table: {
      caption: 'One line for common reasons',
      head: ['Reason', 'What to write', 'What to add'],
      rows: [
        ['Layoff', 'Position eliminated in a restructuring', 'What you did next'],
        ['Caregiving', 'Career break for family care', 'Availability today'],
        ['Health', 'Career break, now fully available', 'Nothing about the diagnosis'],
        ['Study', 'Full-time study in a named field', 'Project or certificate'],
        ['Travel or rest', 'Planned career break', 'What you returned ready to do'],
      ],
    },
  },
  publishedAt: '2026-12-17',
  updatedAt: '2026-12-24',
  primaryAction: {
    label: 'Build a resume from your confirmed experience',
    href: '/signup',
    note: 'The service turns your resume into a base of facts and prepares versions from them without inventing experience.',
    signedIn: true,
  },
  sections: [
    {
      id: 'dates',
      title: 'Decide whether the gap needs a line',
      symptom: 'You are tempted to stretch dates so the break disappears.',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Do not change the dates. A background check or a reference call can show the real ones, and then the gap is no longer the issue. A short break between jobs usually needs no comment, and a break from many years ago matters less than your recent work.',
        },
        {
          kind: 'paragraph',
          text: 'For a long or recent break, give it its own entry in your experience section, with years and one line. The reader then sees a decision rather than a hole.',
        },
      ],
    },
    {
      id: 'wording',
      title: 'Wording you can adapt',
      symptom: 'You do not know what to call the break.',
      blocks: [
        {
          kind: 'example',
          title: 'Layoff',
          text: 'Career break, 2025 to 2026. Role eliminated during a company restructuring. Completed a data analytics course and two freelance reporting projects.',
          why: 'It states the fact without blaming anyone and ends with recent work.',
        },
        {
          kind: 'example',
          title: 'Caregiving',
          text: 'Career break for family care, 2023 to 2025. Kept current with industry software; available full time.',
          why: 'It answers the reader’s real question: are you ready now?',
        },
        {
          kind: 'compare',
          weak: 'Personal reasons. I had a very hard year and could not work because of several problems.',
          strong: 'Career break, 2025. Now fully available and looking for an operations role.',
        },
      ],
      action: {
        label: 'Prepare a resume version for a specific job',
        href: '/signup',
        note: 'The service tailors your resume and cover letter to a posting using confirmed facts only. You review and send them yourself.',
        signedIn: true,
      },
    },
    {
      id: 'interview',
      title: 'Answering the question in an interview',
      symptom: 'You start explaining and cannot stop.',
      blocks: [
        {
          kind: 'list',
          ordered: true,
          items: [
            'Say what happened in one sentence.',
            'Say what you did during the break that is relevant, if anything.',
            'Connect it to this role and stop.',
          ],
        },
        {
          kind: 'example',
          title: 'Example answer',
          text: 'My role was cut when the team was merged. I used the months to finish a project management course and help a nonprofit plan its annual event. I am ready to bring that back to a full-time role like this one.',
          why: 'Three sentences, no apology, and the last one returns to the job.',
        },
      ],
      action: {
        label: 'Practice the answer with an AI mock interview',
        href: '/signup',
        note: 'Available on paid plans. Mock interviews use the STAR method and your own experience. You can repeat the answer until it sounds natural.',
        signedIn: true,
      },
    },
    {
      id: 'limits',
      title: 'What you do not have to share',
      symptom: 'You feel you owe the full story.',
      blocks: [
        {
          kind: 'paragraph',
          text: 'You can decline details about health, family or conflicts and keep the answer to your readiness for the work. Rules on what employers may ask differ by country and state, so check the EEOC or your state’s fair employment agency if a question feels out of bounds.',
        },
      ],
    },
  ],
  faq: [
    {
      question: 'Should I put a gap on my resume or leave it blank?',
      answer:
        'For a long or recent break, one line is usually better than a blank space, because it replaces guesswork with a fact.',
    },
    {
      question: 'Can I list only years instead of months?',
      answer:
        'Yes, if you do it for every job. Be ready to give exact months when asked, and never change them.',
    },
    {
      question: 'What if I did nothing relevant during the gap?',
      answer:
        'Say what the break was and what you are doing now to get ready, such as a course or a project. Do not invent activities.',
    },
  ],
  sources: [],
  related: ['no-response-to-job-applications', 'ats-resume-check'],
  queries: ['how to explain a gap in resume', 'gap in resume how to explain'],
};
