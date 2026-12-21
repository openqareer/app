import { relatedArticle } from './related';
import { guideSignupHref, type GuideText } from '../guideText';

const DAY_MONTH_YEAR = new Intl.DateTimeFormat('de-DE', {
  month: 'long',
  day: 'numeric',
  year: 'numeric',
  timeZone: 'UTC',
});

/** B874: Beschriftungen der Artikelvorlage auf Deutsch. */
export const DE_GUIDE_TEXT: GuideText = {
  source: 'Quelle',
  why: 'Warum das wirkt',
  weak: 'Schwach',
  strong: 'Besser',
  whatWeDo: 'Was OpenQareer macht',
  signedInOnly: 'Nach der Anmeldung',
  symptomCause: 'Woran Sie erkennen, dass es die Ursache ist',
  symptomWhen: 'Wann das auf Sie zutrifft',
  breadcrumbs: 'Brotkrumennavigation',
  home: 'Startseite',
  homeHref: '/de',
  signupHref: guideSignupHref('de'),
  finalTitle: 'Beginnen Sie mit einem Lebenslauf, der zur Stelle passt',
  finalText:
    'Free hat keine Zeitbegrenzung: Rollenempfehlungen, Abgleich mit Stellen und angepasste Lebensläufe.',
  finalAction: 'Kostenlos starten',
  faq: 'Fragen und Antworten',
  sources: 'Quellen',
  short: 'Kurz gesagt',
  updated: 'Aktualisiert',
  contents: 'Inhalt',
  contentsLabel: 'Inhalt des Artikels',
  readAlso: 'Weiterlesen',
  hubEyebrow: 'Jobsuche',
  authorName: 'Alexey Denisov',
  authorTitle: 'CEO, OpenQareer',
  authorNote: 'Verantwortlich für das, was OpenQareer Bewerbern schreibt.',
  formatDate: (iso) => DAY_MONTH_YEAR.format(new Date(`${iso}T00:00:00Z`)),
  related: relatedArticle('de', 'Artikel'),
};
