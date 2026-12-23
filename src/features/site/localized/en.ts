/**
 * B874: английские тексты шапки и подвала статей, правовых страниц и 404: они пока без бандла
 * приложения. Страницы сайта берут тексты из словаря языка.
 */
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
};
