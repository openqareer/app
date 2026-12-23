/**
 * B874: английские тексты. Для читателя из англоязычного рынка: без hh.ru,
 * российских налогов и русских разделов сайта. Обещано только то, что есть в
 * `CAPABILITIES` и `BOUNDARIES` (`shared/aeoSurface.ts`); лимиты тарифов
 * повторяют сетку `COMPARE_ROWS`, цены подставляет вёрстка из `tariffPrices`.
 */
import { EN_FAQ_TOPICS } from './enFaq';
import type { SiteContent } from './types';

export const EN_CONTENT: SiteContent = {
  chrome: {
    skip: 'Skip to content',
    brandLabel: 'OpenQareer home',
    sections: 'Sections',
    menu: 'Menu',
    pricing: 'Pricing',
    faq: 'FAQ',
    blog: 'Blog',
    support: 'Support',
    about: 'About',
    signIn: 'Sign in',
    openWorkspace: 'Open workspace',
    admin: 'Administration',
    footerAbout:
      'Vacancies from company career boards in one list, a resume for each job built from your facts, applications and interview practice.',
    product: 'Product',
    legal: 'Legal',
    legalLinks: ['Terms', 'Privacy policy', 'Consent', 'Disclaimer'],
    cookieSettings: 'Cookie settings',
    home: 'Home',
    breadcrumbs: 'Breadcrumb',
  },
  home: {
    title: 'Which jobs fit your experience? Find out from your resume · OpenQareer',
    description:
      'Upload your resume and see the roles your experience supports, matching vacancies with a match score, and a tailored resume and cover letter for each.',
    kicker: 'Stop hunting. Start choosing',
    heading: 'Pick the role. We prepare the rest',
    lead: 'Not sure what to apply for? Upload your resume or tell us about your work. You see the roles your experience supports, open vacancies with a match score, and for the ones you choose a tailored resume and cover letter you check before sending.',
    primary: 'Find my roles',
    howKicker: 'How it works',
    howHeading: 'Five steps from resume to offer',
    howLead:
      'You upload a resume and choose vacancies, we prepare the materials. You send the applications and talk to employers.',
    steps: [
      {
        title: 'Upload a resume or tell us about yourself',
        text: 'A PDF resume, or your LinkedIn profile connected in the desktop app, becomes one set of facts, with a check for applicant tracking systems.',
      },
      {
        title: 'See which roles fit',
        text: 'Roles your experience already supports, even if you do not know where to go next, and the skills missing for nearby ones.',
      },
      {
        title: 'Choose vacancies',
        text: 'Jobs from company career boards and LinkedIn in one list without duplicates, each with a match score.',
      },
      {
        title: 'Apply',
        text: 'A resume for that vacancy and a cover letter from your own facts. You check, edit and send them yourself.',
      },
      {
        title: 'Interview and discuss the offer',
        text: 'Interview practice is on paid plans. Max adds debriefs and help negotiating the offer.',
      },
    ],
    tools: {
      kicker: 'Tools',
      heading: 'Try it without signing up',
      calculator: {
        title: 'Take-home pay calculator',
        text: 'What is left after 2026 taxes, country by country.',
      },
      resume: {
        title: 'Resume builder',
        text: 'Step by step, with examples. Download as PDF or DOCX.',
      },
      interviews: {
        title: 'Interview questions',
        text: 'By profession, with a breakdown of a strong answer.',
      },
      relocation: {
        title: 'Which country to move to',
        text: 'Routes open with your passport and profession.',
      },
    },
    tariffsHeading: 'How much of the work to hand over',
    tariffsLink: 'Compare plans',
    faqHeading: 'Common questions',
    faqLink: 'All questions and answers',
    faq: [
      {
        question: 'What do I get for free?',
        answer:
          'Free has no time limit and needs no card. It includes role recommendations, matching for one role and 2 applications a month with a tailored resume and cover letter.',
      },
      {
        question: 'Who sends the applications?',
        answer:
          'You do. OpenQareer prepares the resume and letter from your facts, you check and send them. Auto-apply is planned for Max and is not available yet.',
      },
      {
        question: 'Will it make up experience?',
        answer:
          'No. Resumes and letters are built only from facts in your profile, and you can edit the text before sending.',
      },
      {
        question: 'Can my current employer see that I am looking?',
        answer:
          'Your profile is visible only to you. Employers receive only the applications you send yourself.',
      },
    ],
    endHeading: 'Start with your resume',
    endText: 'Upload it and see which roles your experience supports right now.',
    endAction: 'Start free',
  },
  tariffs: {
    title: 'OpenQareer pricing: Free and monthly plans',
    description:
      'Free with no time limit, plus Standard, Pro and Max: vacancy matching, a tailored resume and cover letter, AI career coach and interview practice.',
    kicker: 'Pricing',
    heading: 'From choosing a role to an offer',
    lead: 'Start free: see which roles your experience supports and open matching vacancies. Pick a paid plan when you need more applications, roles and interview practice.',
    recommended: 'Recommended',
    stepsHeading: 'How an application works on every plan',
    steps: [
      {
        title: 'Pick a vacancy',
        text: 'Choose a job with a match score and see what is missing.',
      },
      {
        title: 'Resume and letter',
        text: 'OpenQareer prepares both for that vacancy from your facts.',
      },
      {
        title: 'Check and send',
        text: 'You read, edit and send the application yourself.',
      },
    ],
    paymentHeading: 'Payment',
    payment: [
      {
        question: 'How do I cancel?',
        answer:
          'Turn off auto-renewal in your account, under Subscription and payment. The plan runs until the end of the paid month. Without auto-renewal the next month is not charged.',
      },
      {
        question: 'What happens after I cancel?',
        answer: 'Your profile, roles and application history stay on Free.',
      },
      {
        question: 'Can I get a refund?',
        answer: 'Yes. Write to support@openqareer.com.',
      },
      {
        question: 'Which currency are prices in?',
        answer:
          'Prices are shown in the currency of your region. You see the exact amount before you pay.',
      },
    ],
  },
  tiers: {
    free: {
      who: 'See where you stand',
      term: 'no time limit',
      points: [
        'Role recommendations',
        'Vacancy match score: 1 role',
        'Resume builder, LinkedIn import and ATS check',
        'Tailored resume and cover letter: 2 a month',
        'AI career coach: 3 conversations a month',
      ],
      action: 'Start free',
    },
    go: {
      who: 'More roles and applications',
      term: 'a month',
      lead: 'Everything in Free, plus:',
      points: [
        'Vacancy match score: 3 roles',
        'Tailored resume and cover letter: 30 a month',
        'Interview practice: 3 a month',
        'A way to reach people at a target company, and a first-weeks plan',
        'AI career coach: 10 conversations a month',
      ],
      action: 'Choose Standard',
    },
    pro: {
      who: 'Interview preparation and all roles',
      term: 'a month',
      lead: 'Everything in Standard, plus:',
      points: [
        'Vacancy match score: all roles',
        'Tailored resume and cover letter: 150 a month',
        'Interview practice: 15 a month',
        'Likely interview questions and skill checks',
        'AI career coach: 40 conversations a month',
      ],
      action: 'Choose Pro',
    },
    max: {
      who: 'An intensive search',
      term: 'a month',
      lead: 'Everything in Pro, plus:',
      points: [
        'Tailored resume and cover letter: unlimited',
        'Interview practice: unlimited',
        'Interview debriefs',
        'Help negotiating the offer',
        'LinkedIn account support and profile optimization',
        'AI career coach: unlimited',
        'Auto-apply (coming later)',
      ],
      action: 'Choose Max',
    },
  },
  faq: {
    title: 'Job search questions and answers · OpenQareer',
    description:
      'How to choose a role, write a resume for applicant tracking systems, apply, interview and discuss an offer, and how OpenQareer works.',
    heading: 'Questions and answers',
    lead: 'Short answers about finding a job and about the service.',
    topics: EN_FAQ_TOPICS,
  },
  support: {
    title: 'OpenQareer support',
    description:
      'Contact OpenQareer support by email about your resume, vacancies, plans or your data.',
    heading: 'Support',
    lead: 'Write to support@openqareer.com. We answer within one business day.',
    cards: [
      {
        title: 'What to include',
        text: 'The email of your account, what you did, what you expected and what happened. A screenshot helps. Never send your password.',
      },
      {
        title: 'Refunds',
        text: 'Write from your account email and say which payment it is about.',
      },
      {
        title: 'Your data',
        text: 'You can export and delete your data together with the account in the workspace settings.',
      },
    ],
  },
  about: {
    title: 'About OpenQareer',
    description:
      'What OpenQareer does, who makes it, where the vacancies come from and how the match score is used.',
    heading: 'About OpenQareer',
    lead: 'OpenQareer helps you choose a role from your own experience and prepare each application for it.',
    sections: [
      {
        title: 'What it does',
        paragraphs: [
          'It turns a resume or a LinkedIn profile into a set of facts, shows which roles those facts support, matches vacancies against them and prepares a resume and cover letter for the one you choose.',
          'It is not a recruitment agency and does not promise a job. Nothing is sent to an employer without you.',
        ],
      },
      {
        title: 'Where vacancies come from',
        paragraphs: [
          'Company career boards (Greenhouse, Lever, Ashby, Workable, Recruitee), open job feeds and LinkedIn. Duplicates are merged into one card that names the employer, location, source and observation date.',
        ],
      },
      {
        title: 'Who makes it',
        paragraphs: ['OpenQareer was founded by Alexey Denisov.'],
      },
    ],
  },
};
