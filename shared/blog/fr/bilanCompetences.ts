import type { LocalizedGuide } from '../../guides/localized';

/** FR. Marché : France. Sources vérifiées le 21/12/2026. */
export const FR_BILAN_COMPETENCES: LocalizedGuide = {
  language: 'fr',
  kind: 'blog',
  slug: 'bilan-de-competences',
  title: 'Bilan de compétences : prix, CPF et ce qu’il en reste',
  description:
    'Bilan de compétences : déroulé en trois phases, prix et plafond CPF en 2026, choix de l’organisme et questions à poser avant de signer.',
  h1: 'Bilan de compétences : prix, CPF et résultat attendu',
  crumb: 'Bilan de compétences',
  eyebrow: 'Reconversion',
  lead: 'Il aide à choisir, il ne choisit pas pour vous. Bien préparé, il se termine par deux pistes vérifiées ; mal préparé, par un classeur.',
  short: {
    text: 'Le bilan dure 24 heures au maximum, réparties sur plusieurs semaines. Il se finance souvent avec le CPF, dans la limite de 1 600 €, avec une participation de 150 € sauf exceptions. Commencez par le conseil en évolution professionnelle, gratuit. Rencontrez au moins deux organismes avant de choisir. Les résultats n’appartiennent qu’à vous.',
    table: {
      caption: 'Bilan ou conseil gratuit',
      head: ['Point', 'Bilan', 'Conseil en évolution professionnelle'],
      rows: [
        ['Coût', 'CPF, employeur ou vous', 'Gratuit'],
        ['Durée', 'Jusqu’à 24 heures', 'Selon le besoin'],
        ['Contenu', 'Tests, entretiens, synthèse', 'Entretiens, financements'],
        ['Utile si', 'Aucune piste claire', 'Projet à structurer'],
      ],
    },
  },
  publishedAt: '2026-12-21',
  updatedAt: '2026-12-24',
  primaryAction: {
    label: 'Commencer par ce que montre votre parcours',
    href: '/signup',
    note: 'L’analyse du CV propose des métiers proches et des offres pour les tester.',
    signedIn: true,
  },
  sections: [
    {
      id: 'deroule',
      title: 'Les trois phases',
      symptom: 'On vous promet de « révéler votre potentiel ».',
      blocks: [
        {
          kind: 'list',
          ordered: true,
          items: [
            'La phase préliminaire : préciser votre demande et la méthode.',
            'L’investigation : compétences, envies, métiers possibles.',
            'La conclusion : un projet, des étapes et un document de synthèse.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'Demandez combien d’heures se font en face à face. Si la moitié des 24 heures est du « travail personnel en ligne », le prix doit le refléter.',
        },
      ],
    },
    {
      id: 'prix',
      title: 'Prix et financement en 2026',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Avec le CPF, la prise en charge est plafonnée à 1 600 €. Elle est refusée si un bilan a déjà été financé sur fonds publics dans les cinq dernières années. La participation de 150 € peut être payée par l’employeur, et certaines personnes en sont dispensées.',
          sourceIds: ['bilan'],
        },
        {
          kind: 'paragraph',
          text: 'Votre employeur peut aussi le financer dans son plan de formation, mais seulement avec votre accord. Un refus de votre part n’est pas une faute.',
        },
        {
          kind: 'paragraph',
          text: 'Avant de payer, prenez rendez-vous pour un conseil en évolution professionnelle. Il ne coûte rien, et un salarié n’a pas besoin de l’accord de son employeur.',
          sourceIds: ['cep'],
        },
      ],
    },
    {
      id: 'temps',
      title: 'Sur le temps de travail ou non',
      symptom: 'Vous ne voulez pas que votre chef l’apprenne.',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Hors temps de travail, avec le CPF, vous n’avez pas à prévenir l’employeur. Pendant le temps de travail, il faut lui demander l’autorisation ; il a 30 jours pour répondre. L’employeur ne peut pas réaliser le bilan lui-même, et il ne reçoit pas les résultats sans votre accord.',
        },
      ],
    },
    {
      id: 'choisir',
      title: 'Choisir l’organisme',
      blocks: [
        {
          kind: 'checklist',
          title: 'Cinq questions au premier rendez-vous',
          items: [
            'Qui m’accompagnera du début à la fin ?',
            'Combien d’heures en tête à tête ?',
            'Quels métiers de mon secteur connaissez-vous ?',
            'Vais-je rencontrer des professionnels du métier visé ?',
            'Puis-je voir une synthèse anonymisée ?',
          ],
        },
        {
          kind: 'paragraph',
          text: 'Le premier entretien est généralement gratuit. Écartez l’organisme qui vous fait signer sur votre compte CPF le jour même, ou qui vous démarche par téléphone.',
        },
      ],
      action: {
        label: 'Tester les pistes sur de vraies annonces',
        href: '/signup',
        note: 'Pour chaque métier envisagé, vérifiez combien d’offres existent près de chez vous.',
        signedIn: true,
      },
    },
    {
      id: 'apres',
      title: 'Après le bilan',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Fixez une date, à trois semaines, pour avoir parlé à deux personnes du métier retenu. Sans ce rendez-vous, le projet s’efface. Avec lui, vous saurez si une formation vaut la peine.',
        },
        {
          kind: 'links',
          items: [
            {
              label: 'Passer de la piste au nouveau métier',
              href: '/fr/blog/reconversion-a-40-ans',
            },
          ],
        },
      ],
    },
  ],
  faq: [
    {
      question: 'Le bilan donne-t-il un diplôme ?',
      answer:
        'Non. Il produit une synthèse. Pour faire reconnaître votre expérience par un diplôme, renseignez-vous sur la VAE.',
    },
    {
      question: 'Peut-on le faire à distance ?',
      answer:
        'Oui, beaucoup d’organismes le proposent. Testez d’abord un échange pour voir si cela vous convient.',
    },
    {
      question: 'Les tests de personnalité sont-ils fiables ?',
      answer: 'Ils ouvrent la discussion. Aucun test ne décide d’un métier.',
    },
    {
      question: 'Un demandeur d’emploi peut-il en faire un ?',
      answer:
        'Oui. Parlez-en à votre conseiller, qui connaît les prestations et les aides disponibles.',
    },
  ],
  sources: [
    {
      id: 'bilan',
      title: 'Bilan de compétences',
      publisher: 'Service Public',
      url: 'https://www.service-public.gouv.fr/particuliers/vosdroits/F3087',
      date: '2026-12-21',
    },
    {
      id: 'cep',
      title: 'Conseil en évolution professionnelle',
      publisher: 'Service Public',
      url: 'https://www.service-public.gouv.fr/particuliers/vosdroits/F32457',
      date: '2026-12-21',
    },
  ],
  related: ['reconversion-a-40-ans', 'demission-et-chomage', 'trouver-un-emploi-apres-50-ans'],
  queries: [
    'bilan de compétences',
    'bilan de compétences prix',
    'bilan de compétences cpf',
    'bilan de compétences gratuit',
  ],
};
