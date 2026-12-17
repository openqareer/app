import type { SiteContent } from './types';

/** B874: вопросы для англоязычного рынка: без российских реалий и русских разделов. */
export const EN_FAQ_TOPICS: SiteContent['faq']['topics'] = [
  {
    title: 'Choosing a role',
    items: [
      {
        question: 'Which job should I choose if I do not know what to do next?',
        answer:
          'Start from what you have already done. Upload your resume or describe your work, and compare the roles it supports instead of the whole market.',
      },
      {
        question: 'What jobs fit my experience?',
        answer:
          'List the tasks you solved and the results of the last three to five years, not only job titles. The same work goes by different names, so search by tasks too.',
      },
      {
        question: 'How do I know which level to apply for?',
        answer:
          'Compare your results with the requirements at several levels. Meeting most of them points to your level. Meeting all of them often means you are aiming below it.',
      },
      {
        question: 'Why do I not get offers?',
        answer:
          'Look at three places in order: whether your resume carries the words of the vacancy, whether the level fits, and whether your salary expectation is above the range.',
      },
    ],
  },
  {
    title: 'Resume',
    items: [
      {
        question: 'How do I write a resume?',
        answer:
          'Name the role you want, then your three to five strongest results with numbers, experience in reverse order and skills in the words the vacancies use. One or two pages.',
      },
      {
        question: 'What is an ATS and how do I get through it?',
        answer:
          'An applicant tracking system collects applications and reads resumes into fields. A simple one-column layout and the words from the requirements matter most.',
      },
      {
        question: 'Should my resume have a photo?',
        answer:
          'In the United States and the United Kingdom, leave it out. In some other countries it is common, so follow the local practice.',
      },
      {
        question: 'Can I send one resume everywhere?',
        answer:
          'You can, but expect fewer replies. For each vacancy, move the results that answer its requirements to the top.',
      },
    ],
  },
  {
    title: 'Applying',
    items: [
      {
        question: 'Do I need a cover letter?',
        answer:
          'If the employer asks, yes. If not, a short one still helps: why this role, one or two results that match, and that you are ready to talk.',
      },
      {
        question: 'Why is there no reply to my applications?',
        answer:
          'Recruiters scan quickly. If the first screen has neither the words of the vacancy nor any numbers, a reply is unlikely. Some postings are also already closed.',
      },
      {
        question: 'When should I follow up?',
        answer: 'Five to seven business days after applying, briefly and to the point.',
      },
    ],
  },
  {
    title: 'Interview and offer',
    items: [
      {
        question: 'What is the STAR method?',
        answer:
          'A way to answer behavioral questions: situation, task, your actions and the result, ideally with a number.',
      },
      {
        question: 'How should I answer "tell me about yourself"?',
        answer:
          'In about a minute: what you do now, two or three results that matter for this job and why you are here.',
      },
      {
        question: 'Can I negotiate an offer?',
        answer:
          'Usually yes. Rely on market ranges and on a second offer if you have one. Bonus, start date and remote days can be discussed too.',
      },
    ],
  },
  {
    title: 'About OpenQareer',
    items: [
      {
        question: 'What do I get for free?',
        answer:
          'Free has no time limit and needs no card: role recommendations, matching for one role and 2 applications a month with a tailored resume and cover letter.',
      },
      {
        question: 'Who sends the applications?',
        answer:
          'You do. OpenQareer prepares the resume and letter, you check and send them. Auto-apply is planned for Max and is not available yet.',
      },
      {
        question: 'Will my employer know I am looking?',
        answer:
          'Your profile is visible only to you. Employers receive only the applications you send yourself.',
      },
      {
        question: 'Will the AI make up experience?',
        answer:
          'No. Resumes and letters are built only from facts in your profile, and you edit the text before sending.',
      },
      {
        question: 'Can I get a refund?',
        answer: 'Yes. Write to support@openqareer.com.',
      },
    ],
  },
];
