import type { LocalizedGuide } from '../../guides/localized';

/** FR. Marché : France. Sources vérifiées le 21/12/2026. */
export const FR_DEMISSION_CHOMAGE: LocalizedGuide = {
  language: 'fr',
  kind: 'blog',
  slug: 'demission-et-chomage',
  title: 'Démission et chômage : les cas qui ouvrent des droits',
  description:
    'Démission et chômage : démissions légitimes, projet de reconversion à faire valider avant de partir, réexamen après 121 jours et erreurs à éviter.',
  h1: 'Démission et chômage : les cas qui ouvrent des droits',
  crumb: 'Démission et chômage',
  eyebrow: 'Droits',
  lead: 'La règle tient en une phrase, et les exceptions en plusieurs pages. L’ordre des démarches compte autant que le motif.',
  short: {
    text: 'En principe, une démission ne donne pas droit à l’allocation. Elle le peut si le motif est reconnu légitime, comme suivre un conjoint muté, ou si vous quittez votre poste pour un projet de reconversion validé à l’avance. Sinon, un réexamen est possible après 121 jours de chômage. Faites vérifier votre situation avant d’envoyer la lettre.',
    table: {
      caption: 'Quatre voies',
      head: ['Voie', 'Quand agir'],
      rows: [
        ['Démission légitime', 'Preuves réunies avant le départ'],
        ['Reconversion validée', 'Dossier accepté avant la démission'],
        ['Nouvel emploi, puis perte d’emploi', 'Après 65 jours ou 455 heures'],
        ['Réexamen', 'Après 121 jours de chômage'],
      ],
    },
  },
  publishedAt: '2026-12-21',
  updatedAt: '2026-12-24',
  primaryAction: {
    label: 'Chercher un poste avant de partir',
    href: '/signup',
    note: 'Un emploi trouvé d’avance évite la question. Voyez ce qui correspond à votre CV.',
    signedIn: true,
  },
  sections: [
    {
      id: 'legitimes',
      title: 'Les motifs reconnus légitimes',
      symptom: 'Votre conjoint est muté à Toulouse.',
      blocks: [
        {
          kind: 'list',
          ordered: false,
          items: [
            'Suivre son conjoint qui change de lieu de résidence pour son travail.',
            'Déménager à cause d’un mariage ou d’un Pacs, conclu moins de deux mois avant ou après la démission.',
            'Quitter le logement à la suite de violences conjugales.',
            'Ne pas être payé, malgré une décision de justice.',
            'Avoir été victime d’un délit au travail et avoir porté plainte.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'D’autres cas existent, et chacun a ses conditions et ses preuves. La liste complète est tenue par Service Public.',
          sourceIds: ['dem'],
        },
      ],
    },
    {
      id: 'reconversion',
      title: 'Démissionner pour un projet',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Ce dispositif s’adresse aux salariés en CDI qui ont travaillé au moins 1 300 jours sur les 60 derniers mois, soit environ cinq ans. Le projet est une formation ou une création d’entreprise, et une commission vérifie qu’il est réel et sérieux.',
          sourceIds: ['recon'],
        },
        {
          kind: 'list',
          ordered: true,
          items: [
            'Rencontrez un conseiller en évolution professionnelle, avant de démissionner.',
            'Montez le dossier : métier, formation, budget, débouchés.',
            'Déposez-le auprès de l’association Transitions Pro de votre région.',
            'Attendez la réponse, puis démissionnez.',
            'Inscrivez-vous à France Travail dans les six mois qui suivent la validation.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'L’erreur la plus chère est de commencer par l’étape 4. Une démission envoyée avant l’accompagnement fait perdre ce droit.',
        },
      ],
    },
    {
      id: 'essai',
      title: 'Quitter un nouveau poste pendant l’essai',
      symptom: 'Vous avez quitté un CDI, et le nouveau ne va pas.',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Après un licenciement, une rupture conventionnelle ou une fin de CDD, on peut mettre fin à un nouveau CDI avant 88 jours travaillés sans perdre ses droits, à condition de ne pas s’être inscrit entre les deux. Si vous aviez vous-même démissionné du poste d’avant, ce cas ne s’applique pas.',
        },
      ],
      action: {
        label: 'Vérifier une offre avant de quitter votre poste',
        href: '/signup',
        note: 'Repérez ce que l’annonce ne précise pas : contrat, essai, salaire, lieu.',
        signedIn: true,
      },
    },
    {
      id: '121',
      title: 'Le réexamen après 121 jours',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Si l’allocation est refusée, vous pouvez demander un nouvel examen après environ quatre mois. Il porte sur vos efforts : candidatures, formations, petits contrats. Gardez une trace datée de tout dès la première semaine.',
        },
        {
          kind: 'example',
          title: 'Une ligne de suivi qui sert de preuve',
          text: '14/01, Clinique des Ormes, aide-soignante de nuit, mail à Mme Duval, relance le 26/01, refus le 02/02.',
          why: 'La date, l’employeur, l’action et le résultat.',
        },
      ],
    },
    {
      id: 'alternatives',
      title: 'Avant de démissionner, comparez',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Une rupture conventionnelle ouvre des droits, si l’employeur est d’accord. Un congé sans solde ou un temps partiel vous laisse chercher en gardant votre contrat. Et trois mois d’économies changent la façon dont on négocie.',
        },
        {
          kind: 'links',
          items: [
            {
              label: 'Demander une rupture conventionnelle',
              href: '/fr/blog/rupture-conventionnelle',
            },
          ],
        },
      ],
    },
  ],
  faq: [
    {
      question: 'Un abandon de poste donne-t-il droit au chômage ?',
      answer:
        'Il peut être traité comme une démission après une mise en demeure. C’est un mauvais calcul.',
    },
    {
      question: 'Le burn-out est-il un motif légitime ?',
      answer:
        'Il ne figure pas dans la liste en tant que tel. Voyez le médecin du travail avant toute démission.',
    },
    {
      question: 'Puis-je m’inscrire même sans allocation ?',
      answer: 'Oui. L’inscription donne accès à l’accompagnement et prépare le réexamen.',
    },
    {
      question: 'Et si l’on m’embauche puis qu’on me licencie ?',
      answer:
        'Après au moins 65 jours ou 455 heures travaillés, la démission d’avant ne bloque plus vos droits. Faites confirmer le calcul.',
    },
  ],
  sources: [
    {
      id: 'dem',
      title: 'Un salarié qui démissionne a-t-il droit aux allocations chômage ?',
      publisher: 'Service Public',
      url: 'https://www.service-public.gouv.fr/particuliers/vosdroits/F89',
      date: '2026-12-21',
    },
    {
      id: 'recon',
      title: 'Démission pour reconversion professionnelle',
      publisher: 'Ministère du Travail',
      url: 'https://www.demission-reconversion.gouv.fr/',
      date: '2026-12-21',
    },
  ],
  related: ['rupture-conventionnelle', 'lettre-de-demission', 'reconversion-a-40-ans'],
  queries: [
    'démission et chômage',
    'démission chômage 2026',
    'démission légitime chômage',
    'démission reconversion',
  ],
};
