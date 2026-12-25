import type { LocalizedGuide } from '../../guides/localized';

/** EN, US market. New topic. All summaries are written by us as examples; Duke page opened on 2026-12-21. */
export const EN_RESUME_SUMMARY: LocalizedGuide = {
  language: 'en',
  kind: 'blog',
  slug: 'resume-summary-examples',
  title: 'Resume Summary Examples Built From Actual Work',
  description:
    'Ten resume summary examples for different jobs and situations, a way to write your own from three facts, and when to leave the summary off your resume.',
  h1: 'Resume summary examples built from actual work',
  crumb: 'Resume summary examples',
  eyebrow: 'Resume',
  lead: 'Copying resume summary examples from the internet gives you somebody else’s first impression. Use these to see the shape, then fill it with your own facts.',
  short: {
    text: 'A resume summary is two or three sentences at the top that say who you are professionally, what you have done that matters for this job, and one result or detail that proves it. Write it last, after you have picked the job. Leave out “results-driven” and “passionate”, and leave out the word “I”. If you are a student or your last title already matches the posting, you can skip it and use the space for experience.',
    table: {
      caption: 'Three facts make a summary',
      head: ['Part', 'Example'],
      rows: [
        ['Who you are', 'Payroll specialist, six years, multi-state'],
        ['What fits this job', 'ADP and Workday, union and hourly staff'],
        ['Proof', 'Payroll for 900 people, two late runs in six years'],
      ],
    },
  },
  publishedAt: '2026-12-21',
  updatedAt: '2026-12-24',
  primaryAction: {
    label: 'Write a summary from your own resume',
    href: '/signup',
    note: 'The service builds a base of facts from your resume and drafts each tailored version from it. You check the text before you send it.',
    signedIn: true,
  },
  sections: [
    {
      id: 'examples-role',
      title: 'Examples by job',
      blocks: [
        {
          kind: 'paragraph',
          text: 'All ten examples on this page are invented. Notice how each has something in it that only that person could write.',
        },
        {
          kind: 'example',
          title: 'Customer service',
          text: 'Customer service representative with four years in a 60-seat insurance call center. Handles claims and billing questions in English and Spanish, about 50 calls a day. Trained the last eight new hires on the phone system.',
          why: 'The size of the call center, the languages and the daily volume say more than “excellent communication skills”.',
        },
        {
          kind: 'example',
          title: 'Registered nurse',
          text: 'Registered nurse, seven years, the last three in a 24-bed cardiac step-down unit. ACLS certified, charge nurse on nights. Texas multistate (compact) license.',
          why: 'License and certification come early because the recruiter checks them first.',
        },
        {
          kind: 'example',
          title: 'Accountant',
          text: 'Staff accountant at a 200-person manufacturer. Owns month-end close for two entities and cut it from nine days to six. CPA exam: three of four parts passed.',
          why: 'A result with a before and an after, and an unfinished credential described exactly as it stands.',
        },
        {
          kind: 'example',
          title: 'Software engineer',
          text: 'Backend engineer, five years, mostly Go and PostgreSQL. Runs the billing service at a logistics company: 2 million invoices a month, on call one week in four.',
          why: 'It names the system and its scale. The full list of tools belongs in the skills section.',
        },
        {
          kind: 'example',
          title: 'Warehouse supervisor',
          text: 'Warehouse supervisor on second shift, team of 22. Forklift trainer. Went 14 months without a recordable injury at a site that ships 6,000 orders a day.',
          why: 'Team size, shift, safety and volume are the four things this employer will ask about.',
        },
      ],
    },
    {
      id: 'examples-situation',
      title: 'Examples by situation',
      blocks: [
        {
          kind: 'example',
          title: 'Changing careers',
          text: 'High school math teacher moving into data analysis. Eight years of building tests, tracking results for 150 students a year and explaining numbers to parents. Finished a SQL and Tableau certificate in October; project portfolio linked above.',
          why: 'It states the move openly and shows which part of teaching carries over.',
        },
        {
          kind: 'example',
          title: 'Returning after a break',
          text: 'Marketing manager with nine years in consumer goods, returning after three years of family care. Last role: $2M annual media budget, team of four. Google Ads certification renewed this fall.',
          why: 'The break takes one short phrase, with its length and reason, so there is nothing left to wonder about.',
        },
        {
          kind: 'example',
          title: 'Several different jobs',
          text: 'Office administrator with ten years across a dental practice, a law firm and a school. Same work in all three: front desk, scheduling, billing and keeping the place running when the software goes down.',
          why: 'The summary supplies the thread that a list of three unrelated employers does not show.',
        },
        {
          kind: 'example',
          title: 'Senior manager',
          text: 'Operations director, 15 years in food manufacturing. Ran three plants and 480 people, with a $65M budget. Opened one site, closed another.',
          why: 'Scope is what gets compared at this level. The last sentence invites a question.',
        },
        {
          kind: 'example',
          title: 'Little experience',
          text: 'Associate degree in HVAC technology, EPA 608 Universal certified. One summer on residential installs with a licensed contractor. Clean driving record, available for on-call shifts.',
          why: 'With few jobs to show, certificates and availability carry the weight.',
        },
      ],
      action: {
        label: 'Find the facts worth putting first',
        href: '/signup',
        note: 'Compare your resume with a vacancy to see which requirements you already cover and which are missing.',
        signedIn: true,
      },
    },
    {
      id: 'write',
      title: 'Write yours in fifteen minutes',
      blocks: [
        {
          kind: 'list',
          ordered: true,
          items: [
            'Copy the three main requirements from the posting.',
            'Next to each, write a fact from your work: a number, a tool, a place, a size.',
            'Put your job title and years first, then the two strongest facts.',
            'Cut every word that would fit any other person in your field.',
            'Read it aloud. If it takes more than 15 seconds, cut again.',
          ],
        },
        {
          kind: 'compare',
          weak: 'Results-driven professional with a proven track record of success and strong attention to detail, seeking a challenging role.',
          strong:
            'Payroll specialist, six years, multi-state. Runs biweekly payroll for 900 people in Workday.',
        },
        {
          kind: 'paragraph',
          text: 'Change it for each application. Usually it is enough to swap the second sentence, because that is the one that answers the posting.',
        },
        {
          kind: 'links',
          items: [
            {
              label: 'Tailor the rest of the resume too',
              href: '/en/blog/how-to-tailor-your-resume',
            },
            {
              label: 'How to describe a gap',
              href: '/en/blog/how-to-explain-a-gap-in-your-resume',
            },
          ],
        },
      ],
    },
    {
      id: 'when',
      title: 'Summary, objective or neither',
      blocks: [
        {
          kind: 'paragraph',
          text: 'An objective says what you want. A summary says what you bring. Duke University’s career hub recommends a summary if you are explaining a career shift or connecting varied experience, advises undergraduates to do without one, and suggests avoiding the word “objective” as a heading, since it is clear that your objective is to get the job.',
          sourceIds: ['duke'],
        },
        {
          kind: 'paragraph',
          text: 'Our own rule is simpler. If your most recent job title and employer already answer the posting, the summary repeats them. If the reader would need a second to work out why you applied, write one.',
        },
      ],
    },
  ],
  faq: [
    {
      question: 'How long should a resume summary be?',
      answer:
        'Two or three sentences, roughly 30 to 50 words. Four lines on the page is the upper limit.',
    },
    {
      question: 'Should I write “I” in a resume summary?',
      answer:
        'The usual American style drops it: “Runs payroll for 900 people”, without “I run”. Keep the same style through the rest of the resume.',
    },
    {
      question: 'Is a resume summary required?',
      answer:
        'No. It helps when your fit is not obvious from your last job. When it is obvious, use the lines for another result.',
    },
    {
      question: 'Can I use the same summary for LinkedIn?',
      answer:
        'As a starting point. On LinkedIn you can write in the first person, make it longer and aim at a type of role, since many different people will read it.',
    },
  ],
  sources: [
    {
      id: 'duke',
      title: 'Summary statements',
      publisher: 'Duke University Career Hub',
      url: 'https://careerhub.students.duke.edu/summary-statements/',
      date: '2026-12-21',
    },
  ],
  related: ['one-page-or-two-page-resume', 'how-to-tailor-your-resume', 'career-change-at-40'],
  queries: ['resume summary examples', 'resume summary statement', 'resume objective vs summary'],
};
