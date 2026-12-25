import type { LocalizedGuide } from '../../guides/localized';

/** FR. Marché : France. Sources vérifiées le 21/12/2026. */
export const FR_RECONVERSION_40: LocalizedGuide = {
  language: 'fr',
  kind: 'blog',
  slug: 'reconversion-a-40-ans',
  title: 'Reconversion à 40 ans : partir de ce que l’on sait faire',
  description:
    'Reconversion professionnelle à 40 ans : choisir un métier voisin, tester avant de se former, financer avec le CPF ou Transitions Pro et refaire son CV.',
  h1: 'Reconversion à 40 ans : partir de ce que vous savez faire',
  crumb: 'Reconversion à 40 ans',
  eyebrow: 'Reconversion',
  lead: 'On ne repart pas de zéro à 40 ans. On déplace quinze ans de pratique vers un endroit où elle manque, et parfois une formation courte suffit.',
  short: {
    text: 'Listez ce que vous faites bien, puis cherchez les métiers qui en ont besoin. Parlez à trois personnes qui les exercent et passez une journée sur place. Prenez rendez-vous avec un conseiller en évolution professionnelle : c’est gratuit. Vérifiez vos droits avant de démissionner. Ne payez une formation qu’après avoir vu des annonces qui l’exigent.',
    table: {
      caption: 'Des passages qui marchent souvent',
      head: ['Métier de départ', 'Métier voisin'],
      rows: [
        ['Infirmière', 'Formatrice, coordinatrice de soins'],
        ['Chef de rayon', 'Approvisionneur, gérant de dépôt'],
        ['Enseignant', 'Concepteur de formation'],
        ['Conducteur de travaux', 'Contrôleur technique, maîtrise d’ouvrage'],
      ],
    },
  },
  publishedAt: '2026-12-21',
  updatedAt: '2026-12-24',
  primaryAction: {
    label: 'Voir quels métiers votre expérience ouvre',
    href: '/signup',
    note: 'L’analyse part de vos tâches réelles et montre des offres existantes pour chaque piste.',
    signedIn: true,
  },
  sections: [
    {
      id: 'inventaire',
      title: 'L’inventaire avant l’idée',
      symptom: '« J’ai toujours rêvé d’ouvrir une chambre d’hôtes. »',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Prenez une semaine de travail ordinaire et notez vos tâches. Entourez celles que vous feriez encore dans dix ans. Pour chacune, demandez-vous qui d’autre en a besoin.',
        },
        {
          kind: 'paragraph',
          text: 'Une responsable de paie qui aime expliquer mais plus calculer peut former des utilisateurs de logiciels de paie. Elle garde son vocabulaire et ses contacts, et change de journée.',
        },
      ],
    },
    {
      id: 'tester',
      title: 'Tester avant de payer',
      blocks: [
        {
          kind: 'list',
          ordered: true,
          items: [
            'Trois conversations avec des gens du métier. Demandez ce qu’ils referaient autrement.',
            'Une journée d’observation ou un stage court.',
            'Vingt annonces lues, avec le diplôme réellement exigé dans chacune.',
            'Un budget sur douze mois avec le salaire de débutant.',
          ],
        },
        { kind: 'paragraph', text: 'Si l’envie survit à la quatrième étape, elle est solide.' },
      ],
      action: {
        label: 'Comparer votre CV à une offre du nouveau métier',
        href: '/signup',
        note: 'Vous voyez ce que vous avez déjà et ce qu’une formation devrait apporter.',
        signedIn: true,
      },
    },
    {
      id: 'financer',
      title: 'Qui peut payer la formation',
      symptom: 'Votre CPF affiche 3 200 € et la formation en coûte 9 000.',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Le conseil en évolution professionnelle est gratuit, et un salarié peut le solliciter sans en parler à son employeur. Commencez par là : le conseiller connaît les financements de votre région.',
          sourceIds: ['cep'],
        },
        {
          kind: 'paragraph',
          text: 'Le projet de transition professionnelle permet de s’absenter pour se former en restant payé. En CDI, il faut en général deux ans d’activité salariée, dont un an dans l’entreprise ; en CDD, les conditions sont différentes. La demande d’absence se fait au moins 120 jours avant une formation d’au moins six mois d’un seul tenant à temps plein, et 60 jours avant dans les autres cas.',
          sourceIds: ['ptp'],
        },
        {
          kind: 'paragraph',
          text: 'Un projet préparé peut aussi ouvrir droit au chômage après une démission, sous conditions strictes et à faire valider avant de partir.',
        },
        {
          kind: 'links',
          items: [
            { label: 'Démissionner pour se reconvertir', href: '/fr/blog/demission-et-chomage' },
          ],
        },
      ],
    },
    {
      id: 'cv',
      title: 'Un CV qui montre le lien',
      blocks: [
        {
          kind: 'compare',
          weak: '18 ans d’expérience dans la restauration, motivé pour devenir technicien de maintenance.',
          strong:
            'Chef de cuisine pendant 18 ans, chargé de l’entretien des fours et des chambres froides. Titre professionnel de technicien de maintenance obtenu en juin 2026.',
        },
        {
          kind: 'paragraph',
          text: 'Mettez le lien dans les deux premières lignes, puis la formation, puis les expériences. Les postes anciens sans rapport tiennent en une ligne.',
        },
      ],
    },
    {
      id: 'salaire',
      title: 'Prévoir la baisse',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Beaucoup de reconversions commencent par un salaire plus bas. Fixez le minimum supportable et la durée. Si le métier choisi ne remonte jamais à ce niveau, mieux vaut le savoir avant la formation.',
        },
      ],
    },
  ],
  faq: [
    {
      question: 'Est-ce trop tard à 40 ans ?',
      answer:
        'Il reste plus de vingt ans de travail. L’âge gêne surtout quand le lien entre les deux métiers n’est pas expliqué.',
    },
    {
      question: 'Faut-il un bilan de compétences ?',
      answer:
        'Utile si vous n’avez aucune piste. Si vous hésitez entre deux métiers, les tester coûte moins cher.',
    },
    {
      question: 'Et à 50 ans ?',
      answer: 'La démarche est la même, avec une formation plus courte et un métier plus proche.',
    },
    {
      question: 'Dois-je prévenir mon employeur ?',
      answer:
        'Pas pour un rendez-vous de conseil hors temps de travail. Pour une formation pendant les heures de travail, son accord est nécessaire.',
    },
  ],
  sources: [
    {
      id: 'cep',
      title: 'Conseil en évolution professionnelle (CEP)',
      publisher: 'Service Public',
      url: 'https://www.service-public.gouv.fr/particuliers/vosdroits/F32457',
      date: '2026-12-21',
    },
    {
      id: 'ptp',
      title: 'Projet de transition professionnelle (PTP)',
      publisher: 'Service Public',
      url: 'https://www.service-public.gouv.fr/particuliers/vosdroits/F14018',
      date: '2026-12-21',
    },
  ],
  related: ['bilan-de-competences', 'demission-et-chomage', 'trouver-un-emploi-apres-50-ans'],
  queries: [
    'reconversion professionnelle à 40 ans',
    'reconversion professionnelle',
    'reconversion professionnelle que faire',
  ],
};
