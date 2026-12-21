import type { LocalizedGuide } from '../../guides/localized';

/** EN, US market. New topic. Sources opened on 2026-12-21. */
export const EN_TAILOR_RESUME: LocalizedGuide = {
  language: 'en',
  kind: 'blog',
  slug: 'how-to-tailor-your-resume',
  title: 'How to Tailor Your Resume to a Job Description',
  description:
    'A 25-minute method to tailor a resume to a job description: what to change, what to leave alone, and one posting worked through line by line.',
  h1: 'How to tailor your resume to a job description',
  crumb: 'Tailor your resume',
  eyebrow: 'Resume',
  lead: 'Tailoring means choosing and reordering facts you already have. You are not writing a new resume each time, and you are not copying the posting back to the employer.',
  short: {
    text: 'Find the three or four things the posting cannot do without. Put your proof of each one in the top third of page one, in the employer’s own terms. That usually means editing the headline, the summary, the skills line and the bullets under your last job or two. Leave titles, dates and older jobs alone. If you have no proof for the main requirement, skip the edit and pick another posting.',
    table: {
      caption: 'What to touch and what to leave',
      head: ['Part of the resume', 'For each application'],
      rows: [
        ['Headline and summary', 'Rewrite'],
        ['Skills', 'Reorder, drop what is irrelevant'],
        ['Last one or two jobs', 'Move the matching bullets up, reword'],
        ['Older jobs, education', 'Leave'],
        ['Job titles, dates, numbers', 'Never change'],
      ],
    },
  },
  publishedAt: '2026-12-21',
  updatedAt: '2026-12-21',
  primaryAction: {
    label: 'Get a resume version for a specific job',
    href: '/signup',
    note: 'The service prepares a tailored resume from facts you have confirmed and adds no experience of its own. You check it and send it yourself.',
    signedIn: true,
  },
  sections: [
    {
      id: 'read-the-posting',
      title: 'Read the posting for the job behind it',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Most postings are a wish list stuck to a template. The useful part is small. Look at the first three duties, anything that appears twice, and the items marked “required” rather than “preferred”. Those tell you what the manager will ask about.',
        },
        {
          kind: 'paragraph',
          text: 'Save the posting as a PDF before you start. Listings disappear, and you will want the text in front of you when someone calls three weeks later. Duke University’s career center gives the same advice.',
          sourceIds: ['duke'],
        },
        {
          kind: 'list',
          ordered: true,
          items: [
            'Copy the posting into a blank document and delete the company boilerplate.',
            'Mark the must-haves. Four is plenty.',
            'Next to each, write one thing you did that proves it. A number helps, and a named tool or client type helps too.',
            'Look at the blanks. One blank among the extras is fine. A blank next to the core skill means this is the wrong posting for you today.',
          ],
        },
      ],
    },
    {
      id: 'worked-example',
      title: 'One posting, worked through',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Say the posting is for an operations coordinator at a medical supplies distributor. It asks for vendor scheduling, NetSuite, weekly inventory reporting and “comfort with changing priorities”. The candidate ran a store’s back office for four years. This is an invented candidate, used to show the edit.',
        },
        {
          kind: 'compare',
          weak: 'Responsible for back office operations. Handled suppliers, ordering and reports. Team player with strong communication skills.',
          strong:
            'Scheduled deliveries from 14 vendors a week and rebooked late ones the same day. Built the Friday inventory report in NetSuite that the owner used to place orders.',
        },
        {
          kind: 'paragraph',
          text: 'Nothing was added. The vendors, the report and NetSuite were always part of the job; the first version hid them behind the word “operations”. “Changing priorities” never gets its own line, because rebooking late deliveries already shows it.',
        },
        {
          kind: 'example',
          title: 'The headline and summary for the same posting',
          text: 'Operations coordinator, vendor scheduling and inventory\n\nFour years running purchasing and deliveries for a two-location retailer. Daily NetSuite user. Looking for a distribution role with more volume.',
          why: 'The target title is stated as what the person is applying for, and the job title in the work history stays exactly as it was.',
        },
      ],
    },
    {
      id: 'keywords',
      title: 'Use the employer’s words, once each',
      blocks: [
        {
          kind: 'paragraph',
          text: 'If the posting says “accounts payable” and your resume says “paying invoices”, change yours. Recruiters search their database by the terms they wrote, and a synonym can miss. The University of North Carolina at Charlotte suggests using the exact phrase from the listing for skills and tools, and showing the skill in use instead of stacking terms in a list.',
          sourceIds: ['charlotte'],
        },
        {
          kind: 'paragraph',
          text: 'One mention inside a bullet beats five in a skills cloud. A person reads this page after the software does, and the person can tell.',
        },
        {
          kind: 'links',
          items: [
            {
              label: 'How to test whether an ATS can read your file',
              href: '/en/blog/ats-resume-check',
            },
          ],
        },
      ],
      action: {
        label: 'Compare a vacancy with your experience',
        href: '/signup',
        note: 'Each vacancy gets a match score against your resume. The score is our estimate, not the employer’s.',
        signedIn: true,
      },
    },
    {
      id: 'forms',
      title: 'Workday, Greenhouse and the second copy of your resume',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Many US employers take applications through Workday, Greenhouse or a similar system, which reads your file and fills in a form. Check the form. Greenhouse says that tables, headers, graphics and photos can leave a resume only partly read, that it cannot read files over 2.5 MB, and that shortened titles such as “Sr. Account Exec” cause trouble.',
          sourceIds: ['greenhouse'],
        },
        {
          kind: 'paragraph',
          text: 'So the tailored resume and the tailored form are two separate jobs. If you improved a bullet in the file, make sure the same bullet is in the work history box.',
        },
        {
          kind: 'paragraph',
          text: 'Leave out your photo, your date of birth and any ID number. Indeed’s guidelines for job seekers list the date of birth and government ID numbers among the things that do not belong on a resume.',
          sourceIds: ['indeed'],
        },
      ],
    },
    {
      id: 'time',
      title: 'How long it should take',
      blocks: [
        {
          kind: 'paragraph',
          text: 'The first one is slow. After that, about 25 minutes is a sensible cap: ten to read and match, ten to edit, five to check the form and the file name. If you regularly need an hour, the base resume is too thin. Spend one evening writing down everything you have done in full, with numbers, and cut from that document from then on.',
        },
        {
          kind: 'checklist',
          title: 'Before you send it',
          items: [
            'every claim is something you can talk about for two minutes;',
            'the main requirement is proven above the fold of page one;',
            'titles and dates match your LinkedIn profile;',
            'the company name in the summary is the right one;',
            'the file name has your name in it, not “resume_final_v7”.',
          ],
        },
      ],
    },
  ],
  faq: [
    {
      question: 'Do I have to tailor my resume for every job?',
      answer:
        'No. Tailor for the jobs you would accept and mostly qualify for. For the rest, one good base version per type of role is enough.',
    },
    {
      question: 'Can I change my job title to match the posting?',
      answer:
        'Not in the work history, because an employer can check it. You can put the target title in the headline, or add a plain explanation in brackets after an unusual internal title.',
    },
    {
      question: 'Is it cheating to use AI for tailoring?',
      answer:
        'Using a tool to reorder and reword your facts is editing. The trouble starts when the tool adds a skill or a number you cannot back up, so read every line it changed.',
    },
    {
      question: 'What if I do not meet all the requirements?',
      answer:
        'Apply if you can prove the core of the job and are missing extras. If the missing piece is the first thing the posting mentions, look for a closer match.',
    },
  ],
  sources: [
    {
      id: 'duke',
      title: 'Tailor your resume',
      publisher: 'Duke University Career Hub',
      url: 'https://careerhub.students.duke.edu/tailor/',
      date: '2026-12-21',
    },
    {
      id: 'charlotte',
      title: 'ATS and guide to resumes in 2025',
      publisher: 'UNC Charlotte University Career Center',
      url: 'https://career.charlotte.edu/blog/ats-and-guide-resumes-2025',
      date: '2026-12-21',
    },
    {
      id: 'greenhouse',
      title: 'Unsuccessful resume parse',
      publisher: 'Greenhouse Support',
      url: 'https://support.greenhouse.io/hc/en-us/articles/200989175-Unsuccessful-resume-parse',
      date: '2026-12-21',
    },
    {
      id: 'indeed',
      title: 'Indeed job seeker guidelines',
      publisher: 'Indeed Help Center',
      url: 'https://www.indeed.com/help/job-seekers/articles/360028540531-indeed-job-seeker-guidelines?hl=en&co=US',
      date: '2026-12-21',
    },
  ],
  related: ['ats-resume-check', 'overqualified-for-a-job', 'no-response-to-job-applications'],
  queries: [
    'tailor resume to job description',
    'resume tailored to job description',
    'resume keywords',
  ],
};
