import type { LocalizedGuide } from '../../guides/localized';

/** EN, US market. New topic. Indeed help pages opened on 2026-12-21. */
export const EN_INDEED_JOB_SEARCH: LocalizedGuide = {
  language: 'en',
  kind: 'blog',
  slug: 'indeed-job-search',
  title: 'Indeed Job Search: How to Skip Reposts and Noise',
  description:
    'Indeed job search tips that work: title and exact phrase search, words to exclude, date filters, how to spot a repost and when to apply on the company site.',
  h1: 'Indeed job search: how to skip reposts and noise',
  crumb: 'Indeed job search',
  eyebrow: 'Job boards',
  lead: 'Type “project manager” into Indeed and you get construction, software and somebody’s franchise pitch on one page. A few characters in the search box fix most of that.',
  short: {
    text: 'Search by title with title:"project manager" so the words must be in the job title. Remove what you do not want with a dash, as in -intern, up to two per search. Set a location radius, then filter by date posted, pay and work setting, and save the result as a job alert. Before you apply, look for the same job on the company’s own site to see whether it is live. If it is missing there, skip it or ask.',
    table: {
      caption: 'Search operators listed in Indeed’s help center',
      head: ['Type this', 'What it does'],
      rows: [
        ['title:"product manager"', 'Words must be in the job title'],
        ['"math skills"', 'Exact phrase anywhere'],
        ['nurse -intern', 'Removes a word, two at most'],
        ['company:Kroger', 'One employer'],
        ['engineer no security clearance', 'Hides jobs that mention clearance'],
      ],
    },
  },
  publishedAt: '2026-12-21',
  updatedAt: '2026-12-21',
  primaryAction: {
    label: 'See vacancies from many sources in one list',
    href: '/signup',
    note: 'The service merges the same job from different sources into one card and shows where it came from and how it matches your resume.',
    signedIn: true,
  },
  sections: [
    {
      id: 'search',
      title: 'Build one good search',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Start with the title and nothing else. If you get fewer than 20 results, loosen it. If you get 2,000, tighten it. Indeed’s help center documents the operators in the table above, along with filters for pay, work setting, job type, education and date.',
          sourceIds: ['tips', 'app'],
        },
        {
          kind: 'example',
          title: 'Narrowing in three steps',
          text: 'project manager, Phoenix: thousands of results, half of them software.\ntitle:"project manager" construction, Phoenix, 25 miles: a readable list.\ntitle:"project manager" construction -assistant -intern, last 7 days, full-time: what you read with your coffee.',
          why: 'An invented search. Each step removes one kind of noise, so you can tell which filter went too far.',
        },
        {
          kind: 'paragraph',
          text: 'Then run the same search with the other names for your job. “Customer success manager” is “account manager” at one company and “client partner” at the next. Three titles with three saved alerts will cover more than one broad search.',
        },
        {
          kind: 'paragraph',
          text: 'Be careful with the pay filter. Not every posting states pay, so a filter by salary can hide jobs you would want. Run the search once without it.',
        },
      ],
    },
    {
      id: 'reposts',
      title: 'How to spot a repost',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Paid postings get priority in Indeed’s results for as long as the employer pays, so the top of the page tells you about budgets as well as about fit. And one opening can reach you several times: from the employer, from a staffing agency and from another board.',
          sourceIds: ['sponsored'],
        },
        {
          kind: 'paragraph',
          text: 'Free postings lose visibility as new ones are added and stay up for no more than 30 days. An employer who is still looking may post the job again. A posting from yesterday can be an opening from August.',
          sourceIds: ['sponsored'],
        },
        {
          kind: 'checklist',
          title: 'Two minutes before you apply',
          items: [
            'paste a full sentence from the ad, in quotes, into a search engine: older copies show up;',
            'open the company’s careers page and look for the same title;',
            'if there is a job number, compare it;',
            'if the employer is “our client”, look for the direct posting;',
            'if the job has been up for months, ask the recruiter whether it is still active.',
          ],
        },
        {
          kind: 'links',
          items: [
            { label: 'Ghost jobs: why companies leave postings up', href: '/en/blog/ghost-jobs' },
            {
              label: 'How to check an offer that looks like a scam',
              href: '/en/blog/remote-job-scams',
            },
          ],
        },
      ],
    },
    {
      id: 'apply',
      title: 'Apply on Indeed or on the company site?',
      blocks: [
        {
          kind: 'paragraph',
          text: 'If the employer’s site has the job, apply there. Your application goes straight into their system, you know the job is real, and you will have an account to check the status. It takes longer, usually ten minutes.',
        },
        {
          kind: 'paragraph',
          text: 'Applying through Indeed is fine when that is the only way in, which is common with small businesses. Upload a resume made for that job, though. The one saved in your profile was written for some other one.',
        },
        {
          kind: 'compare',
          weak: '40 one-click applications on Sunday night with the profile resume.',
          strong:
            '6 applications across the week, each with a resume that answers the posting, 4 of them on the company site.',
        },
      ],
      action: {
        label: 'Prepare a resume for a specific posting',
        href: '/signup',
        note: 'Tailored versions are drafted from facts in your own resume. You review the draft and send the application.',
        signedIn: true,
      },
    },
    {
      id: 'routine',
      title: 'A 20-minute routine',
      blocks: [
        {
          kind: 'list',
          ordered: true,
          items: [
            'Open your alerts and read titles only. Delete four out of five.',
            'Open the rest in tabs. Close any without a real employer name.',
            'Check the remaining ones on the company site.',
            'Pick one or two to apply to today, and log them.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'Alerts are worth tuning. If one brings you nothing useful for three days, change the search and keep only the version that works. An alert that you delete unread every morning trains you to ignore the good one too.',
        },
        {
          kind: 'links',
          items: [
            { label: 'The same approach on LinkedIn', href: '/en/blog/linkedin-job-search' },
            {
              label: 'A spreadsheet for logging applications',
              href: '/en/blog/job-search-spreadsheet',
            },
          ],
        },
      ],
    },
  ],
  faq: [
    {
      question: 'Why do I keep seeing the same jobs on Indeed?',
      answer:
        'The same opening can come from the employer, an agency and another job board, and some are posted again when they age. Filter by date and check the company’s careers page.',
    },
    {
      question: 'How do I find jobs near me on Indeed?',
      answer:
        'Enter a ZIP code in the location field and set the distance. For commuting, use the ZIP code of the area you can reach, which may not be the one you live in.',
    },
    {
      question: 'Are jobs on Indeed legitimate?',
      answer:
        'Most are, and some are not. Never pay for a job, training or equipment, and confirm the opening on the employer’s own website before you share documents.',
    },
    {
      question: 'Is it better to apply early?',
      answer:
        'It helps, because some recruiters stop reading once they have enough good people. A careful application on day three beats a generic one in the first hour.',
    },
  ],
  sources: [
    {
      id: 'tips',
      title: 'Improving your job searches: tips and help',
      publisher: 'Indeed Help Center',
      url: 'https://support.indeed.com/hc/en-us/articles/204488950-Improving-Your-Job-Searches-Tips-and-Help',
      date: '2026-12-21',
    },
    {
      id: 'app',
      title: 'Getting the most out of your Indeed mobile app',
      publisher: 'Indeed',
      url: 'https://www.indeed.com/career-advice/finding-a-job/how-to-use-the-indeed-app',
      date: '2026-12-21',
    },
    {
      id: 'sponsored',
      title: 'Indeed pricing: how paid job posts work',
      publisher: 'Indeed for Employers',
      url: 'https://www.indeed.com/hire/resources/howtohub/how-pricing-works-on-indeed',
      date: '2026-12-21',
    },
  ],
  related: ['linkedin-job-search', 'ghost-jobs', 'job-search-spreadsheet'],
  queries: ['indeed job search', 'indeed job search tips', 'indeed jobs near me'],
};
