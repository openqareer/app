import type { LocalizedGuide } from '../localized';

/** EN, US and UK market. Sources checked on 2026-12-30. */
export const EN_GUIDE_RESUME: LocalizedGuide = {
  language: 'en',
  kind: 'guides',
  slug: 'how-to-write-a-resume',
  title: 'How to Write a Resume: Structure, Bullets and Examples',
  description:
    'Write a resume that shows results: the section order, bullet points with numbers, a summary that says something, and US and UK differences to get right.',
  h1: 'How to write a resume that gets read',
  crumb: 'Writing a resume',
  eyebrow: 'Resume guide',
  lead: 'A recruiter opens your resume looking for one thing: proof that you have done work like the job on offer. Build the page so that proof is in the top third.',
  short: {
    text: 'Put your name and contact details first, then a three-line summary, work history with the latest job first, skills and education. Write each bullet as an action with its result. In the US, keep it to one or two pages and leave off photo, age and marital status. In the UK it is called a CV and should run to two pages or fewer.',
    table: {
      caption: 'US resume and UK CV',
      head: ['Point', 'US', 'UK'],
      rows: [
        ['Name of the document', 'Resume', 'CV'],
        ['Length', 'One or two pages', 'Two pages or fewer'],
        ['Photo and date of birth', 'Leave off', 'Leave off'],
        ['References', 'Provide when asked', 'Optional, or “available on request”'],
      ],
    },
  },
  publishedAt: '2026-12-30',
  updatedAt: '2026-12-30',
  primaryAction: {
    label: 'Check your resume online',
    href: '/en/tools/resume',
    note: 'No account needed. The online builder checks structure, dates and format for ATS and compares your resume with a posting.',
    signedIn: false,
  },
  sections: [
    {
      id: 'structure',
      title: 'The section order that works',
      blocks: [
        {
          kind: 'list',
          ordered: true,
          items: [
            'Contact details: name, phone, email, city, LinkedIn link.',
            'Summary: your role, years of experience, strongest result, the job you want.',
            'Work history: employer, title, dates, then three to five bullets. Latest first.',
            'Skills: the tools and methods the posting names, if you really use them.',
            'Education and certifications. Move them up if you have just graduated.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'The UK National Careers Service advises two pages or fewer, no age, date of birth, marital status or nationality, and no tables, text boxes or images, which applicant tracking systems can struggle to read.',
          sourceIds: ['ncs-cv'],
        },
        {
          kind: 'paragraph',
          text: 'In the United States, the Equal Employment Opportunity Commission says employers should not ask applicants for a photograph. Leave it off.',
          sourceIds: ['eeoc'],
        },
      ],
    },
    {
      id: 'bullets',
      title: 'Turn duties into results',
      blocks: [
        {
          kind: 'paragraph',
          text: 'A duty tells the reader what the job was. A result tells them what changed because you held it. Start with a verb, say what you did, then say what came of it. Use a number when you have one you can explain in an interview.',
        },
        {
          kind: 'compare',
          weak: 'Responsible for the monthly reporting process.',
          strong:
            'Rebuilt monthly reporting in Power BI, cutting the close from nine working days to four.',
        },
        {
          kind: 'compare',
          weak: 'Worked with customers to resolve issues.',
          strong:
            'Handled escalations for 40 business accounts and wrote the playbook the support team now uses.',
        },
        {
          kind: 'paragraph',
          text: 'No number? Name the size of the thing: team, budget, region, number of users, deadline.',
        },
      ],
    },
    {
      id: 'summary',
      title: 'Write a summary that says something',
      blocks: [
        {
          kind: 'example',
          title: 'Summary for an operations manager',
          text: 'Operations manager with eight years in e-commerce fulfilment. Ran two warehouses with 120 staff and brought same-day dispatch from 71% to 94%. Looking for a head of operations role in a growing retailer.',
          why: 'It names the role, the scale, one result and the next step. Adjectives such as “dynamic” would add nothing.',
        },
        {
          kind: 'links',
          items: [
            { label: 'Resume summary examples', href: '/en/blog/resume-summary-examples' },
            { label: 'One page or two?', href: '/en/blog/one-page-or-two-page-resume' },
          ],
        },
      ],
    },
    {
      id: 'tailor',
      title: 'Tailor it to each job',
      blocks: [
        {
          kind: 'checklist',
          title: 'Before you send',
          items: [
            'The job title you target appears in your summary.',
            'The main requirements from the posting are visible on page one.',
            'Bullets that do not help this application are shortened.',
            'Every skill listed is one you can talk about.',
            'The file is a PDF or the format the employer asked for, and you are its first proofreader.',
          ],
        },
        {
          kind: 'links',
          items: [
            { label: 'How to tailor your resume', href: '/en/blog/how-to-tailor-your-resume' },
            { label: 'Run a manual ATS check', href: '/en/blog/ats-resume-check' },
          ],
        },
      ],
      action: {
        label: 'Tailor your resume to a job',
        href: '/signup',
        note: 'Tailored drafts are built from facts in your resume. You decide what stays and send the application yourself.',
        signedIn: true,
      },
    },
  ],
  faq: [
    {
      question: 'How long should a resume be?',
      answer:
        'One page suits early careers. Two pages are normal once you have several relevant roles. In the UK, stay at two pages or fewer.',
    },
    {
      question: 'How far back should my work history go?',
      answer:
        'Give detail to the last ten to fifteen years. List older roles in one line each if they still help your case.',
    },
    {
      question: 'What if I have a gap in my work history?',
      answer:
        'Keep the dates accurate and add a short line on what you did: caring for family, study, freelance work or a job search.',
    },
    {
      question: 'Is a resume the same as a CV?',
      answer:
        'In the UK, CV is the everyday word for the two-page document. In the US, CV usually means the long academic record.',
    },
  ],
  sources: [
    {
      id: 'ncs-cv',
      title: 'CV sections',
      publisher: 'National Careers Service',
      url: 'https://nationalcareers.service.gov.uk/careers-advice/cv-sections',
      date: '2026-12-30',
    },
    {
      id: 'eeoc',
      title: 'Prohibited Employment Policies/Practices',
      publisher: 'U.S. Equal Employment Opportunity Commission',
      url: 'https://www.eeoc.gov/prohibited-employment-policiespractices',
      date: '2026-12-30',
    },
  ],
  related: ['how-to-tailor-your-resume', 'ats-resume-check', 'how-to-explain-a-gap-in-your-resume'],
  queries: ['how to write a resume', 'resume structure', 'how to write a cv'],
};
