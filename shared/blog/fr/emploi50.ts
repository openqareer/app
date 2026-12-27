import type { LocalizedGuide } from '../../guides/localized';

/** FR. Marché : France. Sources vérifiées le 21/12/2026. */
export const FR_EMPLOI_50: LocalizedGuide = {
  language: 'fr',
  kind: 'blog',
  slug: 'trouver-un-emploi-apres-50-ans',
  title: 'Trouver un emploi après 50 ans : adapter sa recherche',
  description:
    'Trouver un emploi après 50 ans : où concentrer ses efforts, comment alléger le CV, répondre au « trop qualifié » et ce que prévoit le CDI pour seniors.',
  h1: 'Trouver un emploi après 50 ans : adapter sa recherche',
  crumb: 'Emploi après 50 ans',
  eyebrow: 'Expérience',
  lead: 'Envoyer plus de CV ne compense pas un tri par l’âge. Mieux vaut passer par des gens qui vous ont vu travailler.',
  short: {
    text: 'Contactez d’abord vos anciens collègues, clients et fournisseurs. Visez les PME et les postes où l’on doit être opérationnel vite. Ramenez le CV à deux pages, centrées sur les quinze dernières années. Préparez une réponse calme au « trop qualifié ». À partir de 60 ans, un CDI spécifique peut intéresser l’employeur.',
    table: {
      caption: 'Où l’expérience se vend mieux',
      head: ['Employeur', 'Ce qu’il cherche'],
      rows: [
        ['PME qui se structure', 'Quelqu’un qui a déjà monté le service'],
        ['Remplacement de longue durée', 'Être autonome dès la première semaine'],
        ['Sous-traitant industriel', 'La connaissance des normes et des clients'],
        ['Association, collectivité', 'Un gestionnaire habitué aux contraintes'],
      ],
    },
  },
  publishedAt: '2026-12-21',
  updatedAt: '2026-12-24',
  primaryAction: {
    label: 'Repérer les offres où votre expérience compte',
    href: '/signup',
    note: 'La comparaison porte sur les tâches et les résultats demandés par chaque annonce.',
    signedIn: true,
  },
  sections: [
    {
      id: 'reseau',
      title: 'Vingt appels plutôt que cent envois',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Notez les gens avec qui le travail s’est bien passé. Appelez-en trois par semaine. Demandez un renseignement précis, pas un emploi.',
        },
        {
          kind: 'example',
          title: 'Un message à un ancien fournisseur',
          text: 'Bonjour Karim, Philippe Aubert, ex-responsable maintenance chez Tolbiac Emballages. L’usine ferme en mars. Je cherche dans la maintenance de lignes, entre Troyes et Reims. Lesquels de vos clients peinent à trouver quelqu’un en ce moment ?',
          why: 'Karim peut répondre par un nom. C’est plus facile que « as-tu quelque chose pour moi ? ».',
        },
      ],
    },
    {
      id: 'cv',
      title: 'Un CV plus court',
      symptom: 'Le vôtre commence par votre service militaire.',
      blocks: [
        {
          kind: 'list',
          ordered: false,
          items: [
            'Deux pages au plus, quinze ans détaillés.',
            'Le début de carrière en une ligne, sans dates si elles n’apportent rien.',
            'Une formation ou un outil récent, s’il est réel.',
            'Pas d’âge, pas de situation de famille.',
          ],
        },
        {
          kind: 'compare',
          weak: 'Riche de 32 années d’expérience, je souhaite mettre mon savoir-faire à votre service.',
          strong:
            'Responsable maintenance, six lignes d’emballage. Pannes réduites de 14 à 5 par mois en deux ans.',
        },
      ],
      action: {
        label: 'Condenser une longue carrière',
        href: '/signup',
        note: 'Choisissez les postes à détailler ; les autres passent en une ligne.',
        signedIn: true,
      },
    },
    {
      id: 'objections',
      title: 'Répondre aux objections',
      symptom: '« Vous n’allez pas vous ennuyer ? »',
      blocks: [
        {
          kind: 'table',
          caption: 'Ce qu’on vous dit, ce qu’on peut répondre',
          head: ['Objection', 'Réponse possible'],
          rows: [
            [
              'Trop qualifié',
              'J’ai encadré vingt personnes. Je veux revenir à la technique, et j’ai refusé un poste de direction en mai',
            ],
            [
              'Votre salaire va nous poser problème',
              'Votre fourchette me convient, je l’ai lue avant de postuler',
            ],
            [
              'L’équipe est jeune',
              'La mienne avait 28 ans de moyenne d’âge. J’apprenais l’outil, ils apprenaient la machine',
            ],
            ['Et la retraite ?', 'Je cherche un poste pour les années qui viennent'],
          ],
        },
        { kind: 'paragraph', text: 'Répondez une fois, avec un exemple, puis revenez au poste.' },
      ],
    },
    {
      id: 'droits',
      title: 'Ce que prévoit la loi',
      blocks: [
        {
          kind: 'paragraph',
          text: 'L’âge fait partie des critères de discrimination interdits à l’embauche. Des exceptions encadrées existent, par exemple quand il faut une période d’emploi raisonnable avant la retraite. Le Défenseur des droits peut être saisi gratuitement.',
          sourceIds: ['discr'],
        },
        {
          kind: 'paragraph',
          text: 'Depuis le 26 octobre 2025, un CDI dit « de valorisation de l’expérience » vise les demandeurs d’emploi d’au moins 60 ans, ou 57 ans si un accord de branche le prévoit, qui ne peuvent pas encore toucher une retraite à taux plein. En échange, l’employeur pourra mettre le salarié à la retraite dès le taux plein, sans son accord. C’est une expérimentation de cinq ans.',
          sourceIds: ['cve'],
        },
        {
          kind: 'paragraph',
          text: 'Si vous êtes concerné, dites-le en fin d’entretien. Beaucoup de petites entreprises ne connaissent pas ce contrat.',
        },
      ],
    },
  ],
  faq: [
    {
      question: 'Les sites réservés aux seniors sont-ils utiles ?',
      answer:
        'Comme source en plus. Les annonces y sont moins nombreuses que sur les sites généraux.',
    },
    {
      question: 'Faut-il accepter un CDD ?',
      answer:
        'Souvent oui, s’il vous remet dans le métier. Demandez ce qui déciderait d’une suite.',
    },
    {
      question: 'Se lancer à son compte ?',
      answer:
        'Possible si vous avez déjà deux clients. Le portage salarial permet d’essayer sans créer de société.',
    },
    {
      question: 'Dois-je baisser mes prétentions ?',
      answer:
        'Ajustez au poste, sans vous brader. Une baisse trop forte inquiète autant qu’une demande trop haute.',
    },
  ],
  sources: [
    {
      id: 'discr',
      title: 'Discrimination au travail',
      publisher: 'Service Public',
      url: 'https://www.service-public.gouv.fr/particuliers/vosdroits/F1642',
      date: '2026-12-21',
    },
    {
      id: 'cve',
      title: 'CDI de valorisation de l’expérience',
      publisher: 'Entreprendre.Service-Public',
      url: 'https://entreprendre.service-public.gouv.fr/vosdroits/F39356',
      date: '2026-12-21',
    },
  ],
  related: ['portage-salarial', 'reconversion-a-40-ans', 'pretentions-salariales'],
  queries: [
    'trouver un emploi après 50 ans',
    'retrouver un travail après 50 ans',
    'site emploi senior',
  ],
};
