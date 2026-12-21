import { relatedArticle } from './related';
import { guideSignupHref, type GuideText } from '../guideText';

const DAY_MONTH_YEAR = new Intl.DateTimeFormat('fr', {
  month: 'long',
  day: 'numeric',
  year: 'numeric',
  timeZone: 'UTC',
});

/** B874 : libellés du gabarit d’article en français. */
export const FR_GUIDE_TEXT: GuideText = {
  source: 'Source',
  why: 'Pourquoi ça marche',
  weak: 'Faible',
  strong: 'Mieux',
  whatWeDo: 'Ce que fait OpenQareer',
  signedInOnly: 'Après connexion',
  symptomCause: 'Comment savoir si c’est la cause',
  symptomWhen: 'Quand cela vous concerne',
  breadcrumbs: 'Fil d’Ariane',
  home: 'Accueil',
  homeHref: '/fr',
  signupHref: guideSignupHref('fr'),
  finalTitle: 'Commencez avec un CV qui répond à l’offre',
  finalText:
    'Free n’a pas de durée limite : recommandations de postes, compatibilité avec les offres et CV adaptés.',
  finalAction: 'Commencer gratuitement',
  faq: 'Questions et réponses',
  sources: 'Sources',
  short: 'En bref',
  updated: 'Mis à jour le',
  contents: 'Sommaire',
  contentsLabel: 'Sommaire de l’article',
  readAlso: 'À lire aussi',
  hubEyebrow: 'Recherche d’emploi',
  authorName: 'Alexey Denisov',
  authorTitle: 'CEO, OpenQareer',
  authorNote: 'Responsable de ce qu’OpenQareer écrit aux candidats.',
  formatDate: (iso) => DAY_MONTH_YEAR.format(new Date(`${iso}T00:00:00Z`)),
  related: relatedArticle('fr', 'Article'),
};
