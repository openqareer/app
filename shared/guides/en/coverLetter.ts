import type { LocalizedGuide } from '../localized';

/** EN, US and UK market. Sources checked on 2026-12-30. */
export const EN_GUIDE_COVER_LETTER: LocalizedGuide = {
  language: 'en',
  kind: 'guides',
  slug: 'how-to-write-a-cover-letter',
  title: 'How to Write a Cover Letter: Structure and Examples',
  description:
    'Write a short cover letter that answers why you and why this job: an opening, two pieces of proof, a clear close and examples you can adapt today.',
  h1: 'How to write a cover letter',
  crumb: 'Cover letter',
  eyebrow: 'Application guide',
  lead: 'A good cover letter does not retell your resume. It picks the two facts that matter for this job and explains why they matter.',
  short: {
    text: 'Keep it to three to five short paragraphs. Name the job, give two examples that match its main requirements, say why this employer, and close by asking for a conversation. Address a person by name when you can find one.',
    table: {
      caption: 'What each paragraph does',
      head: ['Paragraph', 'Job'],
      rows: [
        ['Opening', 'Which role, and your strongest reason to read on'],
        ['Proof', 'Two examples tied to the requirements'],
        ['Fit', 'Why this employer and this role'],
        ['Close', 'Thanks, availability, next step'],
      ],
    },
  },
  publishedAt: '2026-12-30',
  updatedAt: '2026-12-30',
  primaryAction: {
    label: 'Draft a letter from your experience',
    href: '/signup',
    note: 'The free plan includes two tailored resumes with letters a month. You check them and send them yourself.',
    signedIn: true,
  },
  sections: [
    {
      id: 'structure',
      title: 'Length and structure',
      blocks: [
        {
          kind: 'paragraph',
          text: 'The UK National Careers Service describes a cover letter as a short letter, usually three to five paragraphs long: say which job you are applying for and where you saw it, show why you suit it, and finish by thanking the employer.',
          sourceIds: ['ncs'],
        },
        {
          kind: 'paragraph',
          text: 'Sign-offs differ. In the UK, use “Yours sincerely” after a name and “Yours faithfully” after “Dear Sir or Madam”. In the US, “Sincerely” works in both cases, and “Dear Hiring Manager” is the usual fallback.',
          sourceIds: ['ncs'],
        },
      ],
    },
    {
      id: 'opening',
      title: 'Open with a reason to read on',
      blocks: [
        {
          kind: 'compare',
          weak: 'I am writing to apply for the position advertised on your website. I am a hard-working team player.',
          strong:
            'Your posting for a finance manager asks for someone to shorten the month-end close. I took ours from nine working days to four.',
        },
        {
          kind: 'paragraph',
          text: 'Read the posting and find the problem behind it. The first lines should show that you have met that problem before.',
        },
      ],
    },
    {
      id: 'example',
      title: 'A full example',
      blocks: [
        {
          kind: 'example',
          title: 'Customer success manager',
          text: 'Dear Ms Turner,\n\nYou are hiring a customer success manager to keep mid-market accounts past their first renewal. In my current role I look after 35 such accounts, and last year 33 of them renewed.\n\nTwo things would carry over. I built an onboarding plan that gets new customers to first use within two weeks. I also run quarterly reviews where we agree the next goal in writing.\n\nYour move into healthcare interests me: I spent three years selling to clinics and know how their buying works.\n\nI would welcome a conversation and can start a month after an offer.\n\nSincerely,\nDaniel Reed',
          why: 'Every paragraph answers something the employer needs to know. The numbers are ones the writer can explain.',
        },
      ],
      action: {
        label: 'Compare your resume with a job',
        href: '/signup',
        note: 'Compare your resume with a vacancy to see which requirements you already cover and which are missing.',
        signedIn: true,
      },
    },
    {
      id: 'check',
      title: 'Check before sending',
      blocks: [
        {
          kind: 'checklist',
          title: 'Last pass',
          items: [
            'The company and job title are correct.',
            'Each claim also shows up in your resume.',
            'No sentence could be sent unchanged to another employer.',
            'It fits on one page.',
            'You have read it aloud once.',
          ],
        },
        {
          kind: 'links',
          items: [
            { label: 'Messaging a recruiter', href: '/en/blog/how-to-message-a-recruiter' },
            { label: 'Following up after an interview', href: '/en/blog/follow-up-email-after-interview' },
          ],
        },
      ],
    },
  ],
  faq: [
    {
      question: 'Is a cover letter still worth writing?',
      answer:
        'Write one when the employer asks, when you are changing direction, or when something in your resume needs context. The UK National Careers Service advises sending one with a CV.',
    },
    {
      question: 'How do I find the hiring manager’s name?',
      answer:
        'Check the posting, the company team page and LinkedIn. If you cannot confirm it, use a neutral greeting.',
    },
    {
      question: 'Should I mention salary?',
      answer: 'Only if the posting asks for it. Then give a range you are willing to accept.',
    },
    {
      question: 'Can I use AI to draft it?',
      answer:
        'Yes, as a first draft. Check every fact, cut generic phrases and add the detail only you know.',
    },
  ],
  sources: [
    {
      id: 'ncs',
      title: 'Covering letter',
      publisher: 'National Careers Service',
      url: 'https://nationalcareers.service.gov.uk/careers-advice/covering-letter',
      date: '2026-12-30',
    },
  ],
  related: ['how-to-message-a-recruiter', 'ai-to-write-a-resume', 'salary-expectations-on-application'],
  queries: ['how to write a cover letter', 'cover letter structure', 'cover letter example'],
};
