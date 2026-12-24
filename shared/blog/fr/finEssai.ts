import type { LocalizedGuide } from '../../guides/localized';

/** FR. Marché : France. Sources vérifiées le 21/12/2026. */
export const FR_FIN_ESSAI: LocalizedGuide = {
  language: 'fr',
  kind: 'blog',
  slug: 'fin-de-periode-d-essai',
  title: 'Fin de période d’essai : délais, chômage et suite',
  description:
    'Fin de période d’essai en CDI : délais de prévenance de l’employeur et du salarié, renouvellement, droits au chômage et façon d’en parler ensuite.',
  h1: 'Fin de période d’essai : délais, chômage et suite',
  crumb: 'Période d’essai',
  eyebrow: 'Contrat',
  lead: 'L’essai peut s’arrêter sans motif, d’un côté comme de l’autre. Les délais, eux, sont écrits.',
  short: {
    text: 'L’employeur peut rompre l’essai sans se justifier, mais il doit vous prévenir de 24 heures à un mois avant, selon votre présence. Si vous partez, 48 heures suffisent, ou 24 si vous êtes là depuis moins de huit jours. Une rupture par l’employeur peut ouvrir des droits au chômage ; la vôtre, rarement.',
    table: {
      caption: 'Délai de prévenance en CDI',
      head: ['Présence', 'Si l’employeur rompt', 'Si vous rompez'],
      rows: [
        ['Moins de 8 jours', '24 heures', '24 heures'],
        ['De 8 jours à 1 mois', '48 heures', '48 heures'],
        ['De 1 à 3 mois', '2 semaines', '48 heures'],
        ['Plus de 3 mois', '1 mois', '48 heures'],
      ],
    },
  },
  publishedAt: '2026-12-21',
  updatedAt: '2026-12-24',
  primaryAction: {
    label: 'Reprendre la recherche sans attendre',
    href: '/signup',
    note: 'Les offres récentes s’affichent avec les points de votre profil qui correspondent.',
    signedIn: true,
  },
  sections: [
    {
      id: 'regles',
      title: 'Durée et renouvellement',
      blocks: [
        {
          kind: 'paragraph',
          text: 'En CDI, la durée maximale dépend de la catégorie. Avec un renouvellement, l’ensemble ne peut dépasser quatre mois pour un ouvrier ou un employé, six pour un technicien ou un agent de maîtrise, huit pour un cadre. Le renouvellement exige un accord de branche étendu, une mention au contrat et votre accord écrit.',
          sourceIds: ['essai'],
        },
        {
          kind: 'paragraph',
          text: 'Une signature sur un document glissé le dernier jour vous engage. Lisez-le, et demandez ce qui reste à prouver.',
        },
      ],
    },
    {
      id: 'signes',
      title: 'Voir venir',
      symptom: 'Votre responsable reporte le point pour la troisième fois.',
      blocks: [
        {
          kind: 'example',
          title: 'Demander un point à mi-parcours',
          text: 'Je suis là depuis six semaines. Qu’est-ce qui te satisfait, et qu’est-ce qui t’empêcherait de confirmer l’essai aujourd’hui ?',
          why: 'La réponse arrive à temps pour corriger.',
        },
        {
          kind: 'paragraph',
          text: 'Notez ce qui est dit et ce que vous avez changé. Deux semaines plus tard, revenez avec le résultat.',
        },
      ],
    },
    {
      id: 'rompu',
      title: 'On met fin à votre essai',
      blocks: [
        {
          kind: 'list',
          ordered: true,
          items: [
            'Demandez la date de fin et un écrit.',
            'Vérifiez le délai de prévenance dans le tableau.',
            'S’il n’est pas respecté, réclamez l’indemnité compensatrice.',
            'Récupérez le certificat de travail et l’attestation pour France Travail.',
            'Inscrivez-vous dès le lendemain de la fin du contrat.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'L’essai sert à juger vos compétences. Une rupture liée à une grossesse, à une maladie ou à une autre raison sans rapport avec le travail peut être contestée.',
        },
      ],
    },
    {
      id: 'partir',
      title: 'C’est vous qui partez',
      symptom: 'Le poste n’a rien à voir avec l’annonce.',
      blocks: [
        {
          kind: 'example',
          title: 'Message de départ',
          text: 'Bonjour Antoine, je mets fin à ma période d’essai. Comme je suis présent depuis plus de huit jours, mon dernier jour sera jeudi 14. Je laisse la liste des dossiers en cours sur le partage.',
          why: 'Bref, daté, sans reproche.',
        },
        {
          kind: 'paragraph',
          text: 'Avant d’envoyer, regardez l’effet sur vos allocations. Partir de vous-même ne donne en principe pas droit au chômage.',
        },
      ],
      action: {
        label: 'Relire l’annonce avant le prochain contrat',
        href: '/signup',
        note: 'Comparez les tâches annoncées et vos conditions, et notez les questions à poser.',
        signedIn: true,
      },
    },
    {
      id: 'chomage',
      title: 'Vos droits au chômage',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Si l’employeur rompt, vous pouvez être indemnisé à condition d’avoir travaillé assez : en règle générale au moins six mois sur les 24 derniers mois (36 pour les seniors), tous employeurs confondus. Pour une première ouverture de droits, cinq mois suffisent si le contrat prend fin depuis le 1er avril 2026. Si vous aviez démissionné de votre emploi précédent, demandez à France Travail comment cette démission compte.',
          sourceIds: ['are', 'primo'],
        },
      ],
    },
    {
      id: 'apres',
      title: 'En parler ensuite',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Un essai de trois semaines peut rester hors du CV. Un essai de quatre mois se mentionne. À l’oral : « Le poste demandait surtout de la prospection, et je suis meilleur sur le suivi des clients. Nous nous sommes arrêtés à la fin de l’essai. »',
        },
        {
          kind: 'links',
          items: [{ label: 'Expliquer une interruption', href: '/fr/blog/trou-dans-le-cv' }],
        },
      ],
    },
  ],
  faq: [
    {
      question: 'L’employeur doit-il donner une raison ?',
      answer: 'Non, mais vous pouvez la demander. La réponse vous servira.',
    },
    {
      question: 'Les absences prolongent-elles l’essai ?',
      answer: 'Oui en général, pour la durée de l’absence. Demandez la nouvelle date par écrit.',
    },
    {
      question: 'Peut-on renouveler sans mon accord ?',
      answer:
        'Non. Sans accord clair de votre part, l’essai s’arrête à sa date et le contrat continue.',
    },
    {
      question: 'Les règles sont-elles les mêmes en CDD ?',
      answer: 'Non. L’essai y est plus court et dépend de la durée du contrat.',
    },
  ],
  sources: [
    {
      id: 'essai',
      title: 'Période d’essai d’un salarié du secteur privé',
      publisher: 'Service Public',
      url: 'https://www.service-public.gouv.fr/particuliers/vosdroits/F1643',
      date: '2026-12-21',
    },
    {
      id: 'are',
      title: 'Allocation d’aide au retour à l’emploi',
      publisher: 'Service Public',
      url: 'https://www.service-public.gouv.fr/particuliers/vosdroits/F14860',
      date: '2026-12-21',
    },
    {
      id: 'primo',
      title: 'Une condition d’accès assouplie pour les primo-entrants',
      publisher: 'Unédic',
      url: 'https://www.unedic.org/actualites/assurance-chomage-une-condition-dacces-assouplie-pour-les-primo-entrants',
      date: '2026-12-24',
    },
  ],
  related: ['demission-et-chomage', 'trou-dans-le-cv', 'questions-a-poser-en-entretien'],
  queries: [
    'fin de période d’essai',
    'fin de période d’essai chômage',
    'fin de période d’essai cdi',
    'fin de période d’essai par le salarié',
  ],
};
