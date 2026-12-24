import type { LocalizedGuide } from '../../guides/localized';

/** EN, US market. New topic. Employer AI policies opened on 2026-12-21. */
export const EN_AI_RESUME: LocalizedGuide = {
  language: 'en',
  kind: 'blog',
  slug: 'ai-to-write-a-resume',
  title: 'Should You Use AI to Write Your Resume?',
  description:
    'When AI helps with a resume and when it hurts: what employers’ published policies allow, prompts that keep your facts intact and how to check the result.',
  h1: 'Should you use AI to write your resume?',
  crumb: 'AI to write a resume',
  eyebrow: 'Resume',
  lead: 'Use it as an editor and you will save an evening. Use it as an author and you will get a well-formatted description of somebody who does not exist.',
  short: {
    text: 'Yes, for editing: tightening bullets, comparing your resume with a posting, finding gaps. No, for inventing content, because the model will add skills and numbers you never gave it, and your name is on it. Write the facts yourself first, then ask for edits, then check every line against what happened. Look for the employer’s AI policy before you apply. Several publish one, and they mostly allow help with wording and forbid made-up experience.',
    table: {
      caption: 'What to hand to AI and what to keep',
      head: ['Task', 'AI or you'],
      rows: [
        ['Listing what you did, with numbers', 'You'],
        ['Shortening and rewording bullets', 'AI, then you check'],
        ['Comparing a resume with a posting', 'AI, then you check'],
        ['Deciding which jobs to apply for', 'You'],
        ['Answering in a live interview', 'You, without help'],
      ],
    },
  },
  publishedAt: '2026-12-21',
  updatedAt: '2026-12-24',
  primaryAction: {
    label: 'Tailor a resume from confirmed facts only',
    href: '/signup',
    note: 'OpenQareer uses AI too. It first builds a base of facts from your resume, and tailored versions are drafted from that base. You review them before sending.',
    signedIn: true,
  },
  sections: [
    {
      id: 'employers',
      title: 'What employers say about it',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Policies are public more often than you would think, and they agree on the main point.',
        },
        {
          kind: 'paragraph',
          text: 'Anthropic, which makes Claude, tells candidates to write the first draft themselves and then use AI to refine it. Creating experiences you have not had is listed as not allowed, and so is AI help in live interviews unless they say otherwise.',
          sourceIds: ['anthropic'],
        },
        {
          kind: 'paragraph',
          text: 'Two Chairs, a mental health provider, allows AI for the format and wording of a resume as long as the content is your real experience. Generative AI in live interviews is out, and breaking the policy means disqualification.',
          sourceIds: ['twochairs'],
        },
        {
          kind: 'paragraph',
          text: 'The state of Connecticut issued rules for applicants to its executive branch in November 2026. Candidates are responsible for the accuracy of everything they submit, with or without AI tools.',
          sourceIds: ['ct'],
        },
        {
          kind: 'paragraph',
          text: 'Three policies are not a survey. Search the company’s careers site for “AI” before you apply, and if there is a rule, follow it.',
        },
      ],
    },
    {
      id: 'where-it-fails',
      title: 'Where AI resumes go wrong',
      blocks: [
        {
          kind: 'compare',
          weak: 'Results-driven professional who spearheaded cross-functional initiatives, leveraging data-driven insights to enhance operational efficiency by 35%.',
          strong:
            'Moved the clinic’s intake forms online with one developer. Front desk stopped retyping about 60 forms a day.',
        },
        {
          kind: 'paragraph',
          text: 'The first version is what you get when you ask for “a professional resume” and give the tool nothing to work with. The 35 percent came from nowhere. In the interview someone will ask how you measured it.',
        },
        {
          kind: 'list',
          ordered: false,
          items: [
            'Invented numbers and tools, which are lies once your name is on them.',
            'Promotion by adjective: you “assisted” in the notes and “led” in the output.',
            'The same phrases as the next fifty applicants who used the same prompt.',
            'A summary that would fit any person in your profession.',
          ],
        },
      ],
    },
    {
      id: 'prompts',
      title: 'Prompts that keep your facts intact',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Start with a plain document: every job, what you did, for whom, how often, with what result. Bad grammar is fine. Then work on small pieces.',
        },
        {
          kind: 'example',
          title: 'Compare with a posting',
          text: 'Here are my notes and a job posting. List the posting’s main requirements. For each, quote the line from my notes that proves it, or write “no evidence”. Do not suggest wording yet.',
          why: '“Quote” and “no evidence” make it harder for the tool to be generous. The gaps it lists are the most useful part.',
        },
        {
          kind: 'example',
          title: 'Edit a bullet',
          text: 'Rewrite these four bullets in under 25 words each. Use only facts in the text. If a number would help and I did not give one, ask me for it. Avoid adjectives about me.',
          why: 'It has to ask before it can add. Four bullets at a time is also few enough for you to check properly.',
        },
        {
          kind: 'example',
          title: 'Find weak spots',
          text: 'Act as a hiring manager for this posting. Which three claims in my resume would you question, and what would you ask?',
          why: 'This doubles as interview preparation.',
        },
        {
          kind: 'links',
          items: [
            {
              label: 'Tailoring a resume, one posting worked through',
              href: '/en/blog/how-to-tailor-your-resume',
            },
            { label: 'Checking that an ATS can read the file', href: '/en/blog/ats-resume-check' },
          ],
        },
      ],
    },
    {
      id: 'check',
      title: 'Check the result like a contract',
      blocks: [
        {
          kind: 'checklist',
          title: 'Read it line by line',
          items: [
            'every number is one you can explain;',
            'every tool is one you have used;',
            'verbs match your part in the work;',
            'titles, employers and dates are untouched;',
            'you can say each sentence out loud without cringing.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'The last one matters more than it looks. If the resume does not sound like you, the first phone call will feel like a different person showed up.',
        },
      ],
      action: {
        label: 'Practice explaining your own resume',
        href: '/signup',
        note: 'AI mock interviews on paid plans ask about your experience using the STAR method, so you can hear where an answer is thin.',
        signedIn: true,
      },
    },
    {
      id: 'privacy',
      title: 'What not to paste',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Remove your address, phone number and any client names before you paste a resume into a chatbot. OpenAI says it may use content from the personal version of ChatGPT to train its models unless you opt out, and that temporary chats are not used for training. Other tools have their own settings, so check them once.',
          sourceIds: ['openai'],
        },
        {
          kind: 'paragraph',
          text: 'Your employer’s revenue, unreleased products and customer lists do not belong there either, and they do not belong on your resume.',
        },
      ],
    },
  ],
  faq: [
    {
      question: 'Can employers tell if I used AI on my resume?',
      answer:
        'Not reliably from the wording alone. What they notice is a page of stock phrases with no detail, whoever wrote it, and a candidate who cannot explain a line of it.',
    },
    {
      question: 'Do I have to disclose that I used AI?',
      answer:
        'Only if the application asks or the employer’s policy says so. If a form asks, tell the truth and say what you used it for.',
    },
    {
      question: 'Is ChatGPT or Claude better for a resume?',
      answer:
        'What you put in matters more than which one you choose. Try the same notes and prompt in both, and keep the version that added the least.',
    },
    {
      question: 'Can AI write my cover letter?',
      answer:
        'It can tidy one. Write the reason you want this job yourself, since that is the one thing the tool cannot know.',
    },
  ],
  sources: [
    {
      id: 'anthropic',
      title: 'Guidance on candidates’ AI usage',
      publisher: 'Anthropic',
      url: 'https://www.anthropic.com/candidate-ai-guidance',
      date: '2026-12-21',
    },
    {
      id: 'twochairs',
      title: 'AI usage policy for hiring',
      publisher: 'Two Chairs',
      url: 'https://www.twochairs.com/ai-usage-policy-for-hiring',
      date: '2026-11-05',
    },
    {
      id: 'ct',
      title:
        'General Letter No. 195: candidate use of artificial intelligence in the vacancy filling process',
      publisher: 'Connecticut Department of Administrative Services',
      url: 'https://portal.ct.gov/das/knowledge-base/articles/policies/general-letter-no-195-candidate-use-of-ai',
      date: '2026-11-04',
    },
    {
      id: 'openai',
      title: 'How your data is used to improve model performance',
      publisher: 'OpenAI',
      url: 'https://openai.com/policies/how-your-data-is-used-to-improve-model-performance/',
      date: '2026-03-13',
    },
  ],
  related: ['how-to-tailor-your-resume', 'ats-resume-check', 'one-way-video-interview'],
  queries: [
    'should i use ai to write my resume',
    'can i use ai to write my resume',
    'resume tailoring prompt',
  ],
};
