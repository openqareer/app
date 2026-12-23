/**
 * B874: немецкие тексты шапки и подвала статей, правовых страниц и 404: они пока без бандла
 * приложения. Страницы сайта берут тексты из словаря языка.
 */
import type { SiteContent } from './types';

export const DE_CONTENT: SiteContent = {
  chrome: {
    skip: 'Zum Inhalt springen',
    brandLabel: 'OpenQareer Startseite',
    sections: 'Bereiche',
    menu: 'Menü',
    pricing: 'Preise',
    faq: 'Fragen',
    blog: 'Blog',
    support: 'Support',
    about: 'Über uns',
    signIn: 'Anmelden',
    openWorkspace: 'Mein Bereich',
    admin: 'Verwaltung',
    footerAbout:
      'Stellen von den Karriereseiten der Unternehmen in einer Liste, ein Lebenslauf für jede Stelle aus Ihren Fakten, Bewerbungen und Interviewtraining.',
    product: 'Produkt',
    legal: 'Rechtliches',
    // Die Rechtstexte gibt es auf Englisch (und Russisch); die Links führen dorthin.
    legalLinks: [
      'Nutzungsbedingungen (auf Englisch)',
      'Datenschutzerklärung (auf Englisch)',
      'Einwilligung (auf Englisch)',
      'Haftungsausschluss (auf Englisch)',
    ],
    cookieSettings: 'Cookie-Einstellungen',
    home: 'Startseite',
    breadcrumbs: 'Brotkrumennavigation',
  },
};
