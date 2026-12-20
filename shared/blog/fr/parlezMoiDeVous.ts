import type { LocalizedGuide } from '../../guides/localized';

export const FR_PARLEZ_MOI_DE_VOUS: LocalizedGuide = {
  language: 'fr',
  kind: 'blog',
  translationOf: 'tell-about-yourself',
  slug: 'parlez-moi-de-vous-entretien',
  title: 'Parlez-moi de vous : répondre en entretien',
  description:
    'Structure en trois temps pour répondre à « Parlez-moi de vous » en entretien, deux exemples à adapter et les erreurs qui font perdre le fil.',
  h1: '« Parlez-moi de vous » : structure et exemples pour l’entretien',
  crumb: 'Parlez-moi de vous',
  eyebrow: 'Entretien',
  lead: 'La question ouvre souvent l’entretien. Elle n’appelle pas votre biographie, mais les raisons pour lesquelles votre parcours concerne ce poste.',
  short: {
    text: 'Répondez en une à deux minutes, en trois temps : ce que vous faites aujourd’hui, un ou deux résultats utiles pour le poste, puis pourquoi ce poste maintenant. Préparez la réponse à l’avance, sans la réciter mot pour mot.',
    table: {
      caption: 'Les trois temps de la réponse',
      head: ['Temps', 'Contenu', 'Durée indicative'],
      rows: [
        ['Présent', 'Métier, rôle, périmètre', 'Une ou deux phrases'],
        ['Preuves', 'Un ou deux résultats', 'L’essentiel de la réponse'],
        ['Suite', 'Pourquoi ce poste', 'Une ou deux phrases'],
      ],
    },
  },
  publishedAt: '2026-12-17',
  updatedAt: '2026-12-17',
  primaryAction: {
    label: 'S’entraîner à un entretien avec l’IA',
    href: '/signup',
    note: 'Avec les formules payantes. L’exercice ne prédit pas le résultat de l’entretien.',
    signedIn: true,
  },
  sections: [
    {
      id: 'structure',
      title: 'Construire la réponse',
      symptom: 'Vous remontez jusqu’aux études et perdez l’interlocuteur.',
      blocks: [
        {
          kind: 'list',
          ordered: true,
          items: [
            'Commencez par votre rôle actuel ou le plus récent.',
            'Choisissez un ou deux résultats en rapport avec l’offre.',
            'Terminez par ce qui vous attire dans ce poste.',
          ],
        },
      ],
    },
    {
      id: 'exemples',
      title: 'Deux exemples à adapter',
      symptom: 'Vous avez la structure, mais les phrases ne viennent pas.',
      blocks: [
        {
          kind: 'example',
          title: 'Profil confirmé',
          text: 'Je suis chargée de clientèle depuis six ans, avec un portefeuille d’entreprises de taille moyenne. L’an dernier, j’ai revu notre suivi des renouvellements et les retards de paiement ont nettement baissé. Votre poste m’intéresse parce qu’il ajoute la gestion d’une équipe.',
          why: 'Un rôle, une preuve, une raison.',
        },
        {
          kind: 'example',
          title: 'Reconversion',
          text: 'J’ai travaillé quatre ans dans la logistique, où je préparais les tableaux de suivi. Je me suis formé à l’analyse de données et j’ai construit deux tableaux de bord. Je cherche un premier poste d’analyste où ma connaissance du terrain compte.',
          why: 'Le lien entre l’ancien métier et le nouveau est explicite.',
        },
      ],
      action: {
        label: 'Relier votre expérience à l’offre',
        href: '/signup',
        note: 'Le service analyse votre CV et montre les compétences qui manquent.',
        signedIn: true,
      },
    },
    {
      id: 'erreurs',
      title: 'Les erreurs fréquentes',
      symptom: 'Votre réponse dure cinq minutes.',
      blocks: [
        {
          kind: 'list',
          ordered: false,
          items: [
            'Réciter tout le CV dans l’ordre.',
            'Aligner des qualités sans exemple.',
            'Critiquer l’ancien employeur.',
            'Parler de vie privée sans lien avec le poste.',
          ],
        },
      ],
      action: {
        label: 'Préparer les documents pour le poste',
        href: '/signup',
        note: 'Le service adapte le CV et la lettre à partir de faits confirmés.',
        signedIn: true,
      },
    },
  ],
  faq: [
    {
      question: 'Combien de temps doit durer la réponse ?',
      answer:
        'Une à deux minutes suffisent en général. Observez l’interlocuteur et laissez place aux questions.',
    },
    {
      question: 'Faut-il parler de ses loisirs ?',
      answer: 'Seulement s’ils éclairent le poste, et brièvement.',
    },
    {
      question: 'Que faire si je manque d’expérience ?',
      answer:
        'Appuyez-vous sur des projets, des stages ou des formations, avec un résultat concret.',
    },
  ],
  sources: [],
  related: ['cv-ats', 'relance-candidature-sans-reponse'],
  queries: ['parlez moi de vous entretien', 'parlez moi de vous en 2 minutes'],
};
