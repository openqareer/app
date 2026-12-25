import type { LocalizedGuide } from '../../guides/localized';

/** EN, US market. New topic. University and OPM guidance checked on 2026-12-21. */
export const EN_RESUME_LENGTH: LocalizedGuide = {
  language: 'en',
  kind: 'blog',
  slug: 'one-page-or-two-page-resume',
  title: 'One-Page Resume or Two? How to Decide in Five Minutes',
  description:
    'One page resume or two: a quick rule by years of experience, what to cut first, how to make a second page worth reading, and the federal two-page limit.',
  h1: 'One-page resume or two? How to decide',
  crumb: 'One page or two',
  eyebrow: 'Resume',
  lead: 'Nobody has ever been hired for fitting into one page. People do get passed over because the good part was in the middle of page two.',
  short: {
    text: 'Use one page if you have less than about eight years of experience or are a recent graduate. Use two if you have more and the second page holds things this employer asked for. The test is the top half of page one: if it does not show that you can do this job, length will not help. For US federal jobs, plan on two pages at most: USAJOBS will not take a longer resume.',
    table: {
      caption: 'A starting point by situation',
      head: ['You are', 'Length'],
      rows: [
        ['Student or recent graduate', 'One page'],
        ['Up to about eight years in one field', 'One page, sometimes a page and a half'],
        ['Ten years or more, or a manager', 'Two pages'],
        ['Applying for a US federal job', 'Two pages at most'],
        ['Applying for a faculty or research job', 'A CV, as long as it needs to be'],
      ],
    },
  },
  publishedAt: '2026-12-21',
  updatedAt: '2026-12-24',
  primaryAction: {
    label: 'See what a vacancy needs from your resume',
    href: '/signup',
    note: 'The service compares your resume with a vacancy and shows which requirements you cover. That tells you which lines earn their place.',
    signedIn: true,
  },
  sections: [
    {
      id: 'advice',
      title: 'What career offices say',
      blocks: [
        {
          kind: 'paragraph',
          text: 'They agree on the ends and argue about the middle. Northwestern tells undergraduates to use one page and graduate students two. Case Western Reserve says one to two pages, depending on experience, and tells people with a substantial history not to sell themselves short.',
          sourceIds: ['nw', 'cwru'],
        },
        {
          kind: 'paragraph',
          text: 'The most useful advice we found is from George Mason University’s writing center: if a resume runs to two pages, the most relevant information should sit in the top half of the first. That is the part a tired recruiter reads.',
          sourceIds: ['gmu'],
        },
        {
          kind: 'paragraph',
          text: 'Our eight-year mark is a rule of thumb, and nothing happens at year nine. A nurse with 15 years in two hospitals may need one page. A consultant with six years and 20 projects may need two.',
        },
      ],
    },
    {
      id: 'decide',
      title: 'Decide in five minutes',
      blocks: [
        {
          kind: 'list',
          ordered: true,
          items: [
            'Print the resume, or view it at full-page size.',
            'Mark every line that answers something in the posting.',
            'If all the marks fit on one page, cut the rest.',
            'If there are marks on page two that you would hate to lose, keep two pages and move the strongest up.',
            'If page two holds fewer than about 15 lines, go back to one.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'A page and a quarter looks like an accident. Either tighten it or give the second page enough to stand on.',
        },
      ],
    },
    {
      id: 'cut',
      title: 'What to cut first',
      blocks: [
        {
          kind: 'checklist',
          title: 'Cut in this order',
          items: [
            '“References available upon request”;',
            'an objective, or a summary that repeats your job title;',
            'your street address: city and state are enough;',
            'jobs from more than 15 years ago, down to a line each;',
            'the third, fourth and fifth bullet of any job before the last two;',
            'skills everyone has, such as email and Microsoft Word;',
            'high school, once you have a degree or a few years of work.',
          ],
        },
        {
          kind: 'compare',
          weak: 'Responsible for assisting with the preparation of weekly reports for management as well as other duties as assigned.',
          strong: 'Wrote the weekly sales report that six regional managers used to set staffing.',
        },
        {
          kind: 'paragraph',
          text: 'Do not get to one page by shrinking the type. Below 10 points people stop reading, and margins under half an inch look cramped on screen and get clipped in print.',
        },
      ],
      action: {
        label: 'Make a shorter version for one job',
        href: '/signup',
        note: 'Tailored drafts are built from facts in your resume. You decide what stays and send the application yourself.',
        signedIn: true,
      },
    },
    {
      id: 'second',
      title: 'Make the second page worth turning to',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Page two is for proof and history: earlier roles, projects, certifications, publications, tools. Put your name and “page 2” at the top in case the sheets get separated. Break between jobs, never in the middle of one.',
        },
        {
          kind: 'example',
          title: 'Layout for 14 years of experience',
          text: 'Page one: name and contact line, two-sentence summary, current job with five bullets, previous job with three.\nPage two: two earlier jobs with two bullets each, one line for everything before 2014, certifications, education.',
          why: 'If page two disappeared, the reader would still know enough to call.',
        },
        {
          kind: 'paragraph',
          text: 'Use US Letter paper size for US jobs. A file set to A4 can print with odd margins, and it hints that the resume was made for another country.',
        },
        {
          kind: 'links',
          items: [
            {
              label: 'Writing a summary that earns its lines',
              href: '/en/blog/resume-summary-examples',
            },
            { label: 'Checking that an ATS reads both pages', href: '/en/blog/ats-resume-check' },
          ],
        },
      ],
    },
    {
      id: 'federal',
      title: 'Federal jobs: two pages, enforced',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Older articles will tell you that a federal resume runs four or five pages. That changed in 2025. Under the federal hiring plan, agencies accept resumes of up to two pages, and the USAJOBS help center says the site will not let you upload or build a longer one. Some openings have their own rules, for example asking for a CV, so read the “Required documents” section of the announcement.',
          sourceIds: ['usajobs', 'opm'],
        },
      ],
    },
  ],
  faq: [
    {
      question: 'Is a two-page resume OK with 10 years of experience?',
      answer:
        'Yes, if the second page contains things this employer asked for. One strong page is also fine.',
    },
    {
      question: 'Do applicant tracking systems reject two-page resumes?',
      answer:
        'We found no evidence that they reject a resume for its length. These systems store and search text. Private employers sometimes set their own limit, and then the application says so.',
    },
    {
      question: 'Can a resume be three pages?',
      answer:
        'Rarely, for example for senior technical or medical roles with a long list of projects. For most US jobs, a third page goes unread.',
    },
    {
      question: 'Should I send one page or two for an internship?',
      answer: 'One. Coursework, projects, part-time jobs and activities fit on it.',
    },
  ],
  sources: [
    {
      id: 'nw',
      title: 'Resumes',
      publisher: 'Northwestern Career Advancement',
      url: 'https://www.northwestern.edu/careers/jobs-internships/resumes/',
      date: '2026-12-21',
    },
    {
      id: 'cwru',
      title: 'Resume format',
      publisher: 'Case Western Reserve University, Center for Career Success',
      url: 'https://case.edu/studentlife/careercenter/career-development/career-resources/tips-job-seekers/resumes/resume-format',
      date: '2026-12-21',
    },
    {
      id: 'gmu',
      title: 'All about resume writing',
      publisher: 'George Mason University Writing Center',
      url: 'https://writingcenter.gmu.edu/writing-resources/different-genres/all-about-resume-writing',
      date: '2026-12-21',
    },
    {
      id: 'usajobs',
      title: 'How do I write a resume for a federal job?',
      publisher: 'USAJOBS Help Center',
      url: 'https://usajobshelp.opm.gov/hc/en-us/articles/52839989720851-How-do-I-write-a-resume-for-a-federal-job',
      date: '2026-12-21',
    },
    {
      id: 'opm',
      title: 'Merit hiring plan: applicant guidance on the two-page resume limit',
      publisher: 'US Office of Personnel Management',
      url: 'https://www.opm.gov/policy-data-oversight/hiring-information/merit-hiring-plan-resources/applicant-guidance-on-the-two-page-resume-limit.pdf',
      date: '2026-12-21',
    },
  ],
  related: ['resume-summary-examples', 'how-to-tailor-your-resume', 'ats-resume-check'],
  queries: [
    'one page resume or two',
    'one page resume vs two',
    'resume length for 10 years experience',
  ],
};
