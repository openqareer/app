import type { LocalizedGuide } from '../../guides/localized';

/** EN, US market. New topic. HireVue candidate pages opened on 2026-12-21; Illinois act read through ILGA search excerpts. */
export const EN_ONE_WAY_INTERVIEW: LocalizedGuide = {
  language: 'en',
  kind: 'blog',
  slug: 'one-way-video-interview',
  title: 'One-Way Video Interview: How It Works and How to Prepare',
  description:
    'What a one-way interview is, how timing and retakes work, how to prepare answers that fit two minutes, and what to ask if AI will score your recording.',
  h1: 'One-way video interview: how it works and how to prepare',
  crumb: 'One-way video interview',
  eyebrow: 'Interviews',
  lead: 'You talk to a webcam, a timer counts down, and nobody nods. It feels strange to everyone the first time, and it gets easier after three practice runs.',
  short: {
    text: 'In a one-way interview you record answers to set questions and a recruiter watches them later. HireVue and Spark Hire are two common platforms. The employer decides how long you have and whether you may record again, so read the instructions before you press start. Prepare four short stories from your work, practice each out loud in under two minutes, look at the camera, and finish a day before the deadline in case something breaks.',
    table: {
      caption: 'What to find out before you start',
      head: ['Question', 'Where to look'],
      rows: [
        ['How many questions?', 'Invitation or start screen'],
        ['Time to think, time to answer?', 'Start screen, then each question'],
        ['Can I record again?', 'Start screen; the employer sets it'],
        ['When is it due?', 'Invitation email'],
        ['Will AI score it?', 'Consent page or privacy notice'],
      ],
    },
  },
  publishedAt: '2026-12-21',
  updatedAt: '2026-12-21',
  primaryAction: {
    label: 'Practice answering out loud',
    href: '/signup',
    note: 'AI mock interviews are on paid plans. They use your own experience and the STAR method. They do not predict whether you will be hired.',
    signedIn: true,
  },
  sections: [
    {
      id: 'how',
      title: 'How it works',
      blocks: [
        {
          kind: 'paragraph',
          text: 'You get a link and a deadline. After a camera check, a question appears as text or as a short video. You usually have some time to think, then the recording starts and stops at the limit. HireVue says most of its video assessments have five to eight questions, with several minutes for each answer, and that candidates can try a practice question first.',
          sourceIds: ['hvfaq', 'hvtips'],
        },
        {
          kind: 'paragraph',
          text: 'Companies use the format early, to replace the first phone call. That tells you what the viewer needs: a quick sense of whether you can do the job and explain yourself. They may watch it at double speed between meetings.',
        },
      ],
    },
    {
      id: 'prepare',
      title: 'Prepare four stories',
      blocks: [
        {
          kind: 'paragraph',
          text: 'You cannot know the questions, but the topics repeat. Take the posting, and for each of its main requirements write down one thing you did.',
        },
        {
          kind: 'checklist',
          title: 'Topics to cover',
          items: [
            'why this job, in 45 seconds;',
            'a problem you solved that looks like theirs;',
            'a disagreement with a coworker or customer, and how it ended;',
            'a mistake, and what you do differently now.',
          ],
        },
        {
          kind: 'example',
          title: 'An answer that fits in a minute',
          text: 'Question: Tell us about a time you dealt with an upset customer.\n\nLast spring a contractor came in because we had shipped the wrong valves twice. He had a crew standing idle. I apologized, called our other branch, and found the right ones 40 minutes away. I drove them over myself. Then I looked at why it happened: two part numbers differed by one letter. I asked our manager to change the shelf labels, and we have not mixed them up since. He still orders from us every month.',
          why: 'An invented story of 77 words, which takes 30 to 40 seconds to say. That leaves room to breathe even under a one-minute limit. It starts with the situation, spends most of its time on what the person did and ends with a result.',
        },
        {
          kind: 'paragraph',
          text: 'Put three words per story on a sticky note next to the lens. A full script makes your eyes move from left to right, and everybody can see it.',
        },
      ],
    },
    {
      id: 'setup',
      title: 'Set up the room and record a test',
      blocks: [
        {
          kind: 'list',
          ordered: false,
          items: [
            'Light in front of you. A window behind you turns you into a shadow.',
            'Camera at eye level. A stack of books under the laptop is enough.',
            'Phone silenced, notifications off, door closed.',
            'Clothes you would wear to meet this employer in person.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'Record one answer on your phone and watch it once. Look for two things only: whether you can be heard, and whether you get to the point in the first ten seconds. Watching yourself five times will not improve either.',
        },
        {
          kind: 'compare',
          weak: 'So, um, that’s a great question. I would say that I’m a people person and I’ve always been passionate about service.',
          strong:
            'Last spring a contractor came in because we had shipped him the wrong valves twice.',
        },
      ],
      action: {
        label: 'Turn your experience into interview stories',
        href: '/signup',
        note: 'The coach asks about your past work and helps you find the examples worth telling. The free plan includes three conversations.',
        signedIn: true,
      },
    },
    {
      id: 'ai',
      title: 'When software scores the recording',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Some employers have people watch every video, and some use software to assess the answers first. HireVue says that it does not use facial recognition to score candidates.',
          sourceIds: ['hvfaq'],
        },
        {
          kind: 'paragraph',
          text: 'Illinois has a law about this. For jobs based in the state, an employer that uses AI to analyze video interviews has to tell you beforehand, explain how it works in general terms and get your consent. If you ask for your video to be deleted, the employer has 30 days to do it.',
          sourceIds: ['ilga', 'dceo'],
        },
        {
          kind: 'paragraph',
          text: 'Elsewhere you can still ask, and a short email is enough.',
        },
        {
          kind: 'example',
          title: 'Asking about scoring or another format',
          text: 'Hi Morgan, thank you for the invitation. Will a person review the recording, or is it scored by software first? I also have a hearing impairment, and live captions or a phone call would work better for me. Is that possible?',
          why: 'It is two direct questions. If you need a different format because of a disability, say so early: employers covered by the Americans with Disabilities Act have to consider reasonable accommodation.',
        },
        {
          kind: 'paragraph',
          text: 'You may also decide it is not for you. Some people skip employers that ask for a recording before any human contact. That is a fair choice when you have other options, and an expensive one when you do not.',
        },
      ],
    },
    {
      id: 'broken',
      title: 'If something goes wrong',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Take a screenshot, note the time and write to the recruiter the same hour. The platform’s support can fix a technical fault. A new attempt has to come from the employer.',
        },
        {
          kind: 'paragraph',
          text: 'If you stumbled over an answer, leave it. Recruiters hear stumbles all day in live calls. Asking for another try because of one bad sentence draws attention to a thing they may not have noticed.',
        },
        {
          kind: 'links',
          items: [
            {
              label: 'What to write after an interview',
              href: '/en/blog/follow-up-email-after-interview',
            },
            { label: 'How many practice interviews each plan includes', href: '/en/tariffs' },
          ],
        },
      ],
    },
  ],
  faq: [
    {
      question: 'Can you retake a one-way interview?',
      answer:
        'Sometimes. The employer decides whether each answer can be recorded again and how often. The start screen usually tells you.',
    },
    {
      question: 'How long should each answer be?',
      answer:
        'Between one and two minutes, even if the limit is three. Stop when the story is finished and let the timer run.',
    },
    {
      question: 'Can I use notes?',
      answer:
        'A few keywords near the camera are fine. Reading full sentences shows, and using AI to generate answers during the recording breaks some employers’ rules.',
    },
    {
      question: 'Does a one-way interview mean I am a finalist?',
      answer:
        'No. It is normally an early screening step sent to many candidates. Keep applying elsewhere while you wait.',
    },
  ],
  sources: [
    {
      id: 'hvfaq',
      title: 'Candidate FAQs',
      publisher: 'HireVue',
      url: 'https://www.hirevue.com/candidates/faq',
      date: '2026-12-21',
    },
    {
      id: 'hvtips',
      title: 'Candidate interview tips',
      publisher: 'HireVue',
      url: 'https://www.hirevue.com/candidates/interview-tips',
      date: '2026-12-21',
    },
    {
      id: 'ilga',
      title: 'Artificial Intelligence Video Interview Act, 820 ILCS 42',
      publisher: 'Illinois General Assembly',
      url: 'https://www.ilga.gov/Documents/legislation/ilcs/documents/082000420K5.htm',
      date: '2026-12-21',
    },
    {
      id: 'dceo',
      title: '2024 Artificial Intelligence Video Interview Act report',
      publisher: 'Illinois Department of Commerce and Economic Opportunity',
      url: 'https://dceo.illinois.gov/content/dam/soi/en/web/dceo/aboutdceo/reportsrequiredbystatute/2024-ai-video-report.pdf',
      date: '2025-07-01',
    },
  ],
  related: [
    'follow-up-email-after-interview',
    'ai-to-write-a-resume',
    'questions-to-ask-in-an-interview',
  ],
  queries: ['one way interview', 'one way interview tips', 'one way interview practice'],
};
