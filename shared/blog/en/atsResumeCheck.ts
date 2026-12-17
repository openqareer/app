import type { LocalizedGuide } from '../../guides/localized';

/**
 * EN, US market. Translation of the Russian `resume-for-ats`. The Russian resume
 * checker at /tools/resume is not named: it has no English version.
 */
export const EN_ATS_RESUME_CHECK: LocalizedGuide = {
  language: 'en',
  kind: 'blog',
  translationOf: 'resume-for-ats',
  slug: 'ats-resume-check',
  title: 'ATS Resume Check: Format Rules and a Manual Test',
  description:
    'How to check that an applicant tracking system can read your resume: a plain-text test, layout rules, keywords from the posting and common myths.',
  h1: 'How to check your resume for ATS before you apply',
  crumb: 'ATS resume check',
  eyebrow: 'Resume',
  lead: 'An applicant tracking system stores and sorts applications. Your job is to make sure it can read your resume and that a recruiter searching it finds the words they need. You can test both yourself.',
  short: {
    text: 'Copy all the text from your resume file into a plain text editor. If names, dates, headings and bullets appear in the right order, software can likely read it. Then compare your wording with the posting and use the employer’s terms where they are true for you. Keep one column, standard headings and real text instead of images.',
    table: {
      caption: 'Five checks before you send',
      head: ['Check', 'Pass', 'Fix'],
      rows: [
        ['Plain-text copy', 'Order stays intact', 'Remove columns and text boxes'],
        ['Contacts', 'In the body of the page', 'Move them out of the header'],
        ['Headings', 'Experience, Education, Skills', 'Rename creative headings'],
        ['Keywords', 'Posting terms you truly have', 'Add them where you used them'],
        ['File', 'The format the posting asks for', 'Export again'],
      ],
    },
  },
  publishedAt: '2026-12-17',
  updatedAt: '2026-12-17',
  primaryAction: {
    label: 'Get a resume version tailored to a posting',
    href: '/signup',
    note: 'The service builds it from facts in your own resume. It does not promise that any system or recruiter will pick it.',
    signedIn: true,
  },
  sections: [
    {
      id: 'readable',
      title: 'Test whether the text can be read',
      symptom: 'Your resume looks great and you have no idea what a system sees.',
      blocks: [
        {
          kind: 'list',
          ordered: true,
          items: [
            'Open the exported file, select everything and copy it.',
            'Paste it into a plain text editor.',
            'Check that your name, contacts, job titles and dates are there and in order.',
            'Look for merged words, stray symbols and missing sections.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'Systems differ, so this test cannot guarantee how a particular one will parse your file. It does catch the common failures: text drawn as an image, columns that interleave and contacts that vanish with the page header.',
        },
      ],
    },
    {
      id: 'layout',
      title: 'Layout rules that keep you safe',
      symptom: 'Your template has a sidebar, icons and skill bars.',
      blocks: [
        {
          kind: 'list',
          ordered: false,
          items: [
            'One column, top to bottom.',
            'Standard section headings.',
            'Real text for skills and languages, not icons or rating bars.',
            'Common fonts and simple bullets.',
            'Dates written the same way everywhere.',
          ],
        },
      ],
    },
    {
      id: 'keywords',
      title: 'Match the words of the posting, honestly',
      symptom: 'You describe the right work in your own private language.',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Mark the skills, tools and certifications the posting repeats. Where you have them, use the same words and show them in an achievement, not just a list. Do not add skills you cannot discuss: the interview will find them.',
        },
        {
          kind: 'compare',
          weak: 'Worked with customer data and reports.',
          strong: 'Built weekly Tableau dashboards from SQL queries for the sales team.',
        },
      ],
      action: {
        label: 'Compare your experience with a vacancy',
        href: '/signup',
        note: 'The service scores how well a vacancy matches your resume and shows which skills are missing.',
        signedIn: true,
      },
    },
    {
      id: 'myths',
      title: 'Myths worth ignoring',
      symptom: 'You read that a robot rejects most resumes automatically.',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Be careful with precise rejection percentages from template sellers: they rarely name a study. Employers configure their systems differently. Hiding white text full of keywords does not help, because the text becomes visible once parsed and a recruiter can see it.',
        },
      ],
    },
  ],
  faq: [
    {
      question: 'Is PDF or Word better for an ATS?',
      answer:
        'Follow the posting. If it names no format, a PDF exported from a word processor, with selectable text, is a sensible default.',
    },
    {
      question: 'Do I need a different resume for every job?',
      answer:
        'Keep one full base version and adjust the headline, summary and order of achievements for jobs you care about.',
    },
    {
      question: 'What does an ATS score from a website mean?',
      answer:
        'It is that website’s own estimate. Employers do not see it, and no outside tool knows how a particular employer has set up its system.',
    },
  ],
  sources: [],
  related: ['no-response-to-job-applications', 'how-to-explain-a-gap-in-your-resume'],
  queries: ['ats resume checker', 'ats resume format', 'ats resume template'],
};
