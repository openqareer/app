import type { LocalizedGuide } from '../../guides/localized';

/** FR. Marché : France. Aucune loi adoptée au 21/12/2026. Sources vérifiées le 21/12/2026. */
export const FR_TRANSPARENCE_SALARIALE: LocalizedGuide = {
  language: 'fr',
  kind: 'blog',
  slug: 'transparence-salariale',
  title: 'Transparence salariale : où en est la loi en France',
  description:
    'Transparence salariale en France, décembre 2026 : ce que prévoit la directive, où en est le projet de loi et comment demander le salaire dès maintenant.',
  h1: 'Transparence salariale : où en est la France',
  crumb: 'Transparence salariale',
  eyebrow: 'Salaire',
  lead: 'On lit partout que le salaire est « obligatoire dans les annonces depuis juin ». En France, à ce jour, ce n’est pas le cas.',
  short: {
    text: 'La directive européenne devait être transposée avant le 7 juin 2026. La France a déposé un projet de loi au Sénat le 10 septembre 2026, et nous n’avons pas trouvé de trace de son adoption au 21 décembre. Les annonces sans salaire restent donc courantes. Rien ne vous empêche de demander la fourchette dès le premier échange.',
    table: {
      caption: 'Aujourd’hui et demain',
      head: ['Sujet', 'Aujourd’hui', 'Projet de loi'],
      rows: [
        ['Fourchette dans l’annonce', 'Au choix de l’employeur', 'Prévue'],
        ['Salaire avant l’entretien', 'Selon l’entreprise', 'À communiquer'],
        ['Question sur votre salaire actuel', 'Pas d’interdiction expresse', 'Interdite'],
      ],
    },
  },
  publishedAt: '2026-12-21',
  updatedAt: '2026-12-21',
  primaryAction: {
    label: 'Chercher des offres qui affichent un salaire',
    href: '/signup',
    note: 'Quand la source donne un montant, il apparaît sur l’offre.',
    signedIn: true,
  },
  sections: [
    {
      id: 'directive',
      title: 'Ce que prévoit la directive',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Le texte européen de 2023 donne aux candidats le droit de connaître la rémunération initiale ou sa fourchette avant l’entretien. Il interdit de demander les salaires précédents. Pour les salariés, il prévoit une information sur les niveaux de rémunération moyens par sexe pour un travail de même valeur.',
          sourceIds: ['ue'],
        },
        {
          kind: 'paragraph',
          text: 'Une directive s’adresse d’abord aux États. Un candidat ne peut pas, en pratique, l’opposer simplement à une PME.',
        },
      ],
    },
    {
      id: 'projet',
      title: 'Où en est le projet de loi',
      symptom: 'Un recruteur vous dit que « ça n’existe pas encore ».',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Le projet n° 944 a été déposé au Sénat le 10 septembre 2026, avec une procédure accélérée. Il prévoit la fourchette dans l’offre d’emploi et l’interdiction de demander la rémunération passée. L’entrée en vigueur interviendrait au plus tard un an après la promulgation.',
          sourceIds: ['senat'],
        },
        {
          kind: 'paragraph',
          text: 'Le texte peut changer pendant les débats. Avant d’invoquer une règle, regardez le dossier du Sénat : la page indique chaque étape.',
        },
      ],
    },
    {
      id: 'demander',
      title: 'Demander le salaire maintenant',
      blocks: [
        {
          kind: 'example',
          title: 'Au premier appel',
          text: 'Avant de prendre un rendez-vous, pouvez-vous me donner la fourchette en brut annuel ? Cela nous évitera de perdre du temps, à vous comme à moi.',
          why: 'La question est posée tôt et de façon neutre.',
        },
        {
          kind: 'example',
          title: 'Si l’on répond « selon profil »',
          text: 'Je comprends. Quel est le minimum prévu pour ce poste, et quel profil serait au maximum ?',
          why: 'Deux bornes, même approximatives, valent mieux qu’une formule.',
        },
      ],
      action: {
        label: 'Comparer plusieurs offres pour un même poste',
        href: '/signup',
        note: 'Rapprochez les montants affichés, la ville et l’expérience demandée.',
        signedIn: true,
      },
    },
    {
      id: 'estimer',
      title: 'Estimer quand rien n’est écrit',
      symptom: 'L’annonce promet une « rémunération attractive ».',
      blocks: [
        {
          kind: 'list',
          ordered: true,
          items: [
            'Cherchez la même fonction dans la même ville chez d’autres employeurs.',
            'Trouvez le minimum de la convention collective.',
            'Regardez si l’entreprise affiche un salaire sur ses autres annonces.',
            'Demandez à quelqu’un du métier un ordre de grandeur, pas son salaire.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'Notez la date de chaque chiffre. Un montant de 2022 trompe plus qu’il n’aide.',
        },
      ],
    },
    {
      id: 'salarie',
      title: 'Si vous êtes déjà en poste',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Le principe « à travail égal, salaire égal » s’applique déjà. Si vous découvrez un écart, rassemblez des faits : tâches, ancienneté, diplôme, résultats. Demandez ensuite les critères par écrit, sans accuser. Les représentants du personnel peuvent appuyer la démarche.',
        },
        {
          kind: 'links',
          items: [{ label: 'Préparer votre fourchette', href: '/fr/blog/pretentions-salariales' }],
        },
      ],
    },
  ],
  faq: [
    {
      question: 'Une annonce sans salaire est-elle illégale ?',
      answer: 'Pas à ce jour en France pour un employeur privé, à notre connaissance.',
    },
    {
      question: 'Puis-je refuser de donner mon salaire actuel ?',
      answer: 'Oui. Donnez plutôt votre fourchette pour ce poste.',
    },
    {
      question: 'Et dans les pays voisins ?',
      answer:
        'Chaque État transpose à son rythme. Vérifiez la règle du pays où se trouve le poste.',
    },
    {
      question: 'Aurai-je le droit de connaître le salaire de mes collègues ?',
      answer:
        'Le texte parle de moyennes par catégorie et par sexe, pas du salaire d’une personne précise.',
    },
  ],
  sources: [
    {
      id: 'ue',
      title: 'Directive (UE) 2023/970 sur la transparence des rémunérations',
      publisher: 'EUR-Lex',
      url: 'https://eur-lex.europa.eu/legal-content/FR/TXT/?uri=CELEX:32023L0970',
      date: '2026-12-21',
    },
    {
      id: 'senat',
      title: 'Projet de loi n° 944 (2025-2026)',
      publisher: 'Sénat',
      url: 'https://www.senat.fr/leg/pjl25-944.html',
      date: '2026-12-21',
    },
  ],
  related: ['pretentions-salariales', 'negocier-son-salaire', 'questions-a-poser-en-entretien'],
  queries: [
    'transparence salariale',
    'transparence salariale france',
    'transparence salariale 2026',
    'loi transparence salariale',
  ],
};
