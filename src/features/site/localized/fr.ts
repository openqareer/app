/**
 * B874 : textes français (vouvoiement). Ni plateformes ni rubriques russes. On ne
 * promet que ce qui figure dans `CAPABILITIES` et `BOUNDARIES`
 * (`shared/aeoSurface.ts`) ; les limites des offres reprennent la grille
 * `COMPARE_ROWS` et les prix viennent de `tariffPrices` via la mise en page.
 */
import { FR_FAQ_TOPICS } from './frFaq';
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
  home: {
    title: 'Quelles offres vous correspondent ? Voyez-le avec votre CV · OpenQareer',
    description:
      'Importez votre CV : les postes que votre expérience permet de viser, des offres avec un score de compatibilité et un CV et une lettre adaptés à chacune.',
    kicker: 'Arrêtez de chercher. Choisissez',
    heading: 'Choisissez le poste. Nous préparons le reste',
    lead: 'Vous ne savez pas à quoi postuler ? Importez votre CV ou racontez votre travail. Vous voyez les postes que votre expérience permet de viser, des offres ouvertes avec leur compatibilité et, pour celles que vous retenez, un CV et une lettre adaptés que vous relisez avant envoi.',
    primary: 'Trouver mes postes',
    howKicker: 'Comment ça marche',
    howHeading: 'Cinq étapes du CV à la proposition d’embauche',
    howLead:
      'Vous importez le CV et choisissez les offres, nous préparons les documents. C’est vous qui envoyez les candidatures et parlez aux entreprises.',
    steps: [
      {
        title: 'Importez votre CV ou parlez de vous',
        text: 'Un CV en PDF, ou votre profil LinkedIn connecté dans l’application de bureau, devient un jeu de données, avec une vérification pour les logiciels de suivi des candidatures.',
      },
      {
        title: 'Voyez quels postes conviennent',
        text: 'Des postes que votre expérience permet déjà de viser, même si vous ne savez pas où aller, et les compétences qui manquent pour les suivants.',
      },
      {
        title: 'Choisissez des offres',
        text: 'Les offres des pages carrière et de LinkedIn en une liste sans doublons, chacune avec sa compatibilité.',
      },
      {
        title: 'Postulez',
        text: 'Un CV pour cette offre et une lettre de motivation avec vos propres données. Vous relisez, modifiez et envoyez.',
      },
      {
        title: 'Entretien et négociation',
        text: 'L’entraînement aux entretiens fait partie des formules payantes. Max ajoute le débriefing et l’aide à la négociation de la proposition.',
      },
    ],
    tools: {
      kicker: 'Outils',
      heading: 'Essayez sans inscription',
      calculator: {
        title: 'Calculateur de salaire net',
        text: 'Ce qui reste après les impôts 2026, par pays.',
      },
      resume: {
        title: 'Créateur de CV',
        text: 'Étape par étape, avec des exemples. Téléchargez en PDF ou DOCX.',
      },
      interviews: {
        title: 'Questions d’entretien',
        text: 'Par métier, avec l’analyse d’une bonne réponse.',
      },
      relocation: {
        title: 'Dans quel pays s’installer',
        text: 'Les voies ouvertes avec votre passeport et métier.',
      },
    },
    tariffsHeading: 'Quelle part du travail déléguer',
    tariffsLink: 'Comparer les tarifs',
    faqHeading: 'Questions fréquentes',
    faqLink: 'Toutes les questions et réponses',
    faq: [
      {
        question: 'Que comprend la formule gratuite ?',
        answer:
          'Free n’a pas de durée limite et ne demande pas de carte. Vous avez des recommandations de postes, la compatibilité pour un poste et 2 candidatures par mois avec CV et lettre adaptés.',
      },
      {
        question: 'Qui envoie les candidatures ?',
        answer:
          'Vous. OpenQareer prépare le CV et la lettre avec vos données, vous les relisez et les envoyez. La candidature automatique est prévue dans Max et n’est pas encore disponible.',
      },
      {
        question: 'OpenQareer invente-t-il de l’expérience ?',
        answer:
          'Non. Les CV et les lettres sont rédigés à partir des seules données de votre profil, et vous pouvez modifier le texte avant envoi.',
      },
      {
        question: 'Mon employeur actuel verra-t-il que je cherche ?',
        answer:
          'Votre profil n’est visible que par vous. Les entreprises ne reçoivent que les candidatures que vous envoyez.',
      },
    ],
    endHeading: 'Commencez par votre CV',
    endText: 'Importez-le et voyez les postes que votre expérience permet de viser aujourd’hui.',
    endAction: 'Commencer gratuitement',
  },
  tariffs: {
    title: 'Tarifs OpenQareer : Free et abonnements mensuels',
    description:
      'Free sans durée limite, puis les formules Standard, Pro et Max : compatibilité avec les offres, CV et lettre adaptés, coach de carrière IA et entraînement aux entretiens.',
    kicker: 'Tarifs',
    heading: 'Du choix du poste à la proposition d’embauche',
    lead: 'Commencez gratuitement : voyez les postes que votre expérience permet de viser et ouvrez les offres qui correspondent. Passez à une formule payante quand il vous faut plus de candidatures, de postes et d’entraînement.',
    recommended: 'Recommandé',
    stepsHeading: 'Comment se passe une candidature, quelle que soit la formule',
    steps: [
      {
        title: 'Choisissez une offre',
        text: 'Retenez un poste avec sa compatibilité et voyez ce qui manque.',
      },
      {
        title: 'CV et lettre',
        text: 'OpenQareer prépare les deux pour cette offre avec vos données.',
      },
      {
        title: 'Relisez et envoyez',
        text: 'Vous lisez, modifiez et envoyez la candidature.',
      },
    ],
    paymentHeading: 'Paiement',
    payment: [
      {
        question: 'Comment résilier ?',
        answer:
          'Désactivez le renouvellement automatique dans votre compte, rubrique « Abonnement et paiement ». La formule reste active jusqu’à la fin du mois payé. Sans renouvellement, le mois suivant n’est pas facturé.',
      },
      {
        question: 'Que se passe-t-il après la résiliation ?',
        answer: 'Votre profil, vos postes et l’historique des candidatures restent sur Free.',
      },
      {
        question: 'Puis-je être remboursé ?',
        answer: 'Oui. Écrivez à support@openqareer.com.',
      },
      {
        question: 'Dans quelle devise sont les prix ?',
        answer:
          'Les prix s’affichent dans la devise de votre région. Vous voyez le montant exact avant de payer.',
      },
    ],
  },
  tiers: {
    free: {
      who: 'Savoir où vous en êtes',
      term: 'sans durée limite',
      points: [
        'Recommandations de postes',
        'Compatibilité avec les offres : 1 poste',
        'Éditeur de CV, import LinkedIn et vérification ATS',
        'CV et lettre adaptés : 2 par mois',
        'Coach de carrière IA : 3 conversations par mois',
      ],
      action: 'Commencer gratuitement',
    },
    go: {
      who: 'Plus de postes et de candidatures',
      term: 'par mois',
      lead: 'Tout Free, plus :',
      points: [
        'Compatibilité avec les offres : 3 postes',
        'CV et lettre adaptés : 30 par mois',
        'Entraînement aux entretiens : 3 par mois',
        'Un chemin vers des personnes de l’entreprise visée et un plan pour les premières semaines',
        'Coach de carrière IA : 10 conversations par mois',
      ],
      action: 'Choisir Standard',
    },
    pro: {
      who: 'Préparation aux entretiens et tous les postes',
      term: 'par mois',
      lead: 'Tout Standard, plus :',
      points: [
        'Compatibilité avec les offres : tous les postes',
        'CV et lettre adaptés : 150 par mois',
        'Entraînement aux entretiens : 15 par mois',
        'Questions d’entretien et tests de compétences',
        'Coach de carrière IA : 40 conversations par mois',
      ],
      action: 'Choisir Pro',
    },
    max: {
      who: 'Une recherche intensive',
      term: 'par mois',
      lead: 'Tout Pro, plus :',
      points: [
        'CV et lettre adaptés : illimité',
        'Entraînement aux entretiens : illimité',
        'Débriefing de vos entretiens',
        'Aide à la négociation de la proposition',
        'Accompagnement de votre compte LinkedIn et optimisation du profil',
        'Coach de carrière IA : illimité',
        'Candidature automatique (plus tard)',
      ],
      action: 'Choisir Max',
    },
  },
  faq: {
    title: 'Questions sur la recherche d’emploi et réponses · OpenQareer',
    description:
      'Choisir un poste, rédiger un CV pour les ATS, postuler, réussir l’entretien et discuter de la proposition, et le fonctionnement d’OpenQareer.',
    heading: 'Questions et réponses',
    lead: 'Des réponses courtes sur la recherche d’emploi et sur le service.',
    topics: FR_FAQ_TOPICS,
  },
  support: {
    title: 'Assistance OpenQareer',
    description:
      'Écrivez à l’assistance OpenQareer au sujet de votre CV, des offres, des tarifs ou de vos données.',
    heading: 'Assistance',
    lead: 'Écrivez à support@openqareer.com. Nous répondons sous un jour ouvré.',
    cards: [
      {
        title: 'Quoi indiquer',
        text: 'L’e-mail de votre compte, ce que vous avez fait, ce que vous attendiez et ce qui s’est passé. Une capture d’écran aide. N’envoyez jamais votre mot de passe.',
      },
      {
        title: 'Remboursements',
        text: 'Écrivez depuis l’e-mail de votre compte en précisant le paiement concerné.',
      },
      {
        title: 'Vos données',
        text: 'Vous pouvez exporter vos données et les supprimer avec le compte dans les paramètres de votre espace.',
      },
    ],
  },
  about: {
    title: 'À propos d’OpenQareer',
    description:
      'Ce que fait OpenQareer, qui le développe, d’où viennent les offres et à quoi sert le score de compatibilité.',
    heading: 'À propos d’OpenQareer',
    lead: 'OpenQareer vous aide à choisir un poste à partir de votre propre expérience et à préparer chaque candidature pour ce poste.',
    sections: [
      {
        title: 'Ce qu’il fait',
        paragraphs: [
          'Il transforme un CV ou un profil LinkedIn en jeu de données, montre les postes que ces données permettent de viser, les compare aux offres et prépare un CV et une lettre pour celle que vous choisissez.',
          'Ce n’est pas un cabinet de recrutement et il ne promet pas d’emploi. Rien n’arrive à une entreprise sans vous.',
        ],
      },
      {
        title: 'D’où viennent les offres',
        paragraphs: [
          'Des pages carrière des entreprises (Greenhouse, Lever, Ashby, Workable, Recruitee), de flux d’offres ouverts et de LinkedIn. Les doublons sont réunis en une fiche avec l’entreprise, le lieu, la source et la date d’observation.',
        ],
      },
      {
        title: 'Qui le développe',
        paragraphs: ['OpenQareer a été fondé par Alexey Denisov.'],
      },
    ],
  },
};
