import type { LocalizedGuide } from '../../guides/localized';

/** FR. Marché : France. Sources vérifiées le 21/12/2026. */
export const FR_TROU_CV: LocalizedGuide = {
  language: 'fr',
  kind: 'blog',
  slug: 'trou-dans-le-cv',
  title: 'Trou dans le CV : que dire et ce que l’on peut taire',
  description:
    'Trou dans le CV après un chômage, une maladie ou un congé parental : comment l’écrire, une réponse courte à l’oral et ce que l’employeur peut demander.',
  h1: 'Trou dans le CV : que dire, que taire',
  crumb: 'Trou dans le CV',
  eyebrow: 'CV',
  lead: 'Une période vide se remarque moins par sa durée que par l’embarras qu’elle provoque. Une phrase préparée suffit souvent.',
  short: {
    text: 'En dessous de trois mois, n’en parlez pas. Au-delà, donnez une ligne neutre sur le CV et une phrase à l’oral, puis revenez au poste. Vous n’avez pas à parler de votre santé ni de votre vie de famille. Ne modifiez pas les dates : elles se vérifient avec les certificats de travail.',
    table: {
      caption: 'Une ligne pour chaque cas',
      head: ['Raison', 'Sur le CV'],
      rows: [
        ['Chômage', 'Recherche d’emploi et formation Excel, 2025'],
        ['Proche malade', 'Congé pour raison familiale, 2024 à 2025'],
        ['Santé', 'Interruption personnelle, activité reprise'],
        ['Voyage', 'Voyage de huit mois, Amérique du Sud'],
        ['Projet à soi', 'Création d’une activité, arrêtée en 2025'],
      ],
    },
  },
  publishedAt: '2026-12-21',
  updatedAt: '2026-12-21',
  primaryAction: {
    label: 'Remettre son CV à jour après une pause',
    href: '/signup',
    note: 'Vous indiquez la période, le service vous aide à formuler sans inventer.',
    signedIn: true,
  },
  sections: [
    {
      id: 'cv',
      title: 'Sur le CV : montrer les années',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Avec « 2021 à 2023 » puis « depuis 2024 », un trou de cinq mois ne se voit pas, et rien n’est faux. Si l’on demande les mois, donnez-les.',
        },
        {
          kind: 'compare',
          weak: 'Juin 2023 à mars 2025 : consultant indépendant. (Aucune mission.)',
          strong:
            'Juin 2023 à mars 2025 : recherche d’emploi, puis titre professionnel de gestionnaire de paie.',
        },
        {
          kind: 'paragraph',
          text: 'Le faux statut d’indépendant est un piège courant : la question suivante porte sur vos clients.',
        },
      ],
    },
    {
      id: 'oral',
      title: 'À l’oral : une phrase, puis le poste',
      symptom: '« Je vois que vous n’avez rien fait en 2024. »',
      blocks: [
        {
          kind: 'example',
          title: 'Après un licenciement',
          text: 'Le magasin a fermé en janvier 2024. J’ai cherché dans la région, puis j’ai suivi une formation de conseiller en financement. Je l’ai terminée en novembre, et c’est ce que demande votre annonce.',
          why: 'Trois faits datés, et le dernier ramène au poste.',
        },
        {
          kind: 'example',
          title: 'Après une maladie',
          text: 'J’ai dû m’arrêter pour une raison personnelle. C’est derrière moi et je suis disponible à temps plein. Voulez-vous que je vous parle du dernier chantier ?',
          why: 'Aucune donnée médicale, et une question qui relance l’échange.',
        },
        {
          kind: 'paragraph',
          text: 'Dites-la à voix haute jusqu’à ce qu’elle sorte sans soupir. Le ton compte autant que les mots.',
        },
      ],
      action: {
        label: 'S’entraîner aux questions délicates',
        href: '/signup',
        note: 'La simulation d’entretien avec l’IA est comprise dans les formules payantes. Répétez cette réponse jusqu’à l’aisance.',
        signedIn: true,
      },
    },
    {
      id: 'droits',
      title: 'Ce que l’employeur peut demander',
      blocks: [
        {
          kind: 'paragraph',
          text: 'D’après l’article L1221-6 du Code du travail, les questions doivent avoir un lien direct et nécessaire avec l’emploi ou servir à évaluer vos aptitudes. Vous devez y répondre de bonne foi.',
          sourceIds: ['l1221'],
        },
        {
          kind: 'paragraph',
          text: '« Pouvez-vous porter des charges ? » a un lien avec un poste de déménageur. « De quoi avez-vous souffert ? » n’en a pas. L’état de santé et la situation de famille font aussi partie des critères de discrimination interdits.',
          sourceIds: ['discr'],
        },
        {
          kind: 'paragraph',
          text: 'L’aptitude médicale relève du médecin du travail. C’est à lui que vous parlez de votre santé, sous secret médical.',
        },
      ],
    },
    {
      id: 'combler',
      title: 'Utiliser une période en cours',
      symptom: 'Cela fait six mois et vous n’osez plus postuler.',
      blocks: [
        {
          kind: 'list',
          ordered: true,
          items: [
            'Une formation courte, demandée dans vos annonces.',
            'Une mission d’intérim ou un remplacement, même de deux semaines.',
            'Du bénévolat avec une responsabilité réelle : caisse, planning, stock.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'Une seule de ces lignes change la conversation. Trois en même temps vous épuisent.',
        },
      ],
    },
    {
      id: 'longue',
      title: 'Après plusieurs années',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Commencez votre CV par deux lignes au présent : métier, zone, date de disponibilité. Mettez ensuite la remise à niveau, puis l’expérience. Un employeur accepte mieux six ans d’arrêt quand il voit d’abord ce que vous savez faire aujourd’hui.',
        },
      ],
    },
  ],
  faq: [
    {
      question: 'Dois-je dire que j’ai fait un burn-out ?',
      answer:
        'Non. « Raison personnelle, réglée » suffit. Si vous avez besoin d’un aménagement, voyez-le avec la médecine du travail.',
    },
    {
      question: 'Un congé parental est-il un trou ?',
      answer: 'Non, c’est un congé. Une ligne suffit, sans détail sur les enfants.',
    },
    {
      question: 'Et une période en prison ?',
      answer:
        'L’employeur ne peut pas poser n’importe quelle question. Certains métiers exigent un casier vierge : renseignez-vous avant de postuler.',
    },
    {
      question: 'Le recruteur peut-il vérifier mes dates ?',
      answer: 'Il peut demander vos certificats de travail. Gardez-les tous dans un même dossier.',
    },
  ],
  sources: [
    {
      id: 'l1221',
      title: 'Code du travail, articles L1221-6 à L1221-9',
      publisher: 'Légifrance',
      url: 'https://www.legifrance.gouv.fr/codes/id/LEGISCTA000006189415',
      date: '2026-12-21',
    },
    {
      id: 'discr',
      title: 'Discrimination au travail : critères interdits',
      publisher: 'Service Public',
      url: 'https://www.service-public.gouv.fr/particuliers/vosdroits/F1642',
      date: '2026-12-21',
    },
  ],
  related: ['accroche-de-cv', 'qualites-et-defauts-en-entretien', 'reconversion-a-40-ans'],
  queries: [
    'trou dans le cv',
    'trou dans le cv que dire',
    'trou dans le cv maladie',
    'trou dans le cv chômage',
  ],
};
