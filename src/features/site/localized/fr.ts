/**
 * B874: французские тексты шапки и подвала статей, правовых страниц и 404: они пока без бандла
 * приложения. Страницы сайта берут тексты из словаря языка.
 */
import type { SiteContent } from './types';

export const FR_CONTENT: SiteContent = {
  chrome: {
    skip: 'Aller au contenu',
    brandLabel: 'OpenQareer, accueil',
    sections: 'Rubriques',
    menu: 'Menu',
    pricing: 'Tarifs',
    faq: 'Questions',
    blog: 'Blog',
    support: 'Assistance',
    about: 'À propos',
    signIn: 'Se connecter',
    openWorkspace: 'Mon espace',
    admin: 'Administration',
    footerAbout:
      'Les offres des pages carrière des entreprises réunies en une liste, un CV pour chaque offre à partir de vos données, les candidatures et l’entraînement aux entretiens.',
    product: 'Produit',
    legal: 'Mentions',
    // Les textes juridiques sont en anglais (et en russe) ; les liens y mènent.
    legalLinks: [
      'Conditions (en anglais)',
      'Confidentialité (en anglais)',
      'Consentement (en anglais)',
      'Avertissement (en anglais)',
    ],
    cookieSettings: 'Paramètres des cookies',
    home: 'Accueil',
    breadcrumbs: 'Fil d’Ariane',
  },
};
