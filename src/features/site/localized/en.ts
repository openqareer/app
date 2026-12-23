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
