import type { LocalizedGuide } from '../../guides/localized';

/** FR. Marché : France. Sources vérifiées le 21/12/2026. */
export const FR_FRANCE_TRAVAIL: LocalizedGuide = {
  language: 'fr',
  kind: 'blog',
  slug: 'france-travail-offres-d-emploi',
  title: 'Offres d’emploi France Travail : chercher et compléter',
  description:
    'Offres d’emploi France Travail : régler la recherche, lire une annonce, compléter son profil et savoir ce que demande le contrat d’engagement.',
  h1: 'Offres d’emploi France Travail : bien chercher et compléter',
  crumb: 'France Travail',
  eyebrow: 'Recherche d’emploi',
  lead: 'Le site reprend aussi des annonces publiées ailleurs. C’est pratique, à condition de savoir laquelle vient d’un conseiller et laquelle a déjà trois semaines.',
  short: {
    text: 'Cherchez par métier et par rayon, puis ajoutez un second intitulé, car le même travail porte plusieurs noms. Regardez la date et l’origine de l’annonce avant d’écrire. Gardez un profil visible et à jour. Complétez avec les sites des entreprises et une liste de candidatures spontanées : une seule source ne montre jamais tout.',
    table: {
      caption: 'Lire une annonce en une minute',
      head: ['À regarder', 'Pourquoi'],
      rows: [
        ['Date de publication', 'Au-delà d’un mois, appelez avant de postuler'],
        ['Site d’origine', 'La candidature se fait parfois ailleurs'],
        ['Type de contrat et durée', 'Un CDD court peut changer vos droits'],
        ['Salaire mensuel ou horaire', 'Ramenez tout au brut annuel'],
        ['Lieu exact', 'Le siège n’est pas toujours le lieu de travail'],
      ],
    },
  },
  publishedAt: '2026-12-21',
  updatedAt: '2026-12-24',
  primaryAction: {
    label: 'Voir les offres proches de votre CV',
    href: '/signup',
    note: 'Le service rapproche votre expérience des annonces et affiche ce qui manque pour chacune.',
    signedIn: true,
  },
  sections: [
    {
      id: 'recherche',
      title: 'Régler la recherche',
      symptom: 'Vous tapez « assistante » et 4 000 annonces sortent.',
      blocks: [
        {
          kind: 'list',
          ordered: true,
          items: [
            'Entrez un métier précis et un rayon réaliste en temps de trajet.',
            'Notez deux autres intitulés vus dans les annonces qui vous plaisent.',
            'Enregistrez une alerte par intitulé, sans tout mettre dans la même.',
            'Triez par date et lisez d’abord celles de la semaine.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'Un poste de secrétaire médicale peut apparaître sous « assistante médicale », « agent d’accueil en cabinet » ou « télésecrétaire ». Avec un seul mot, on rate la moitié du marché sans s’en rendre compte.',
        },
      ],
    },
    {
      id: 'profil',
      title: 'Un profil que les employeurs peuvent trouver',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Les recruteurs consultent aussi les profils. Le vôtre doit dire en deux lignes le métier, la zone et la disponibilité. Mettez le CV sous un nom de fichier clair et vérifiez le numéro de téléphone.',
        },
        {
          kind: 'compare',
          weak: 'Recherche emploi, étudie toutes propositions.',
          strong:
            'Cariste, CACES 1, 3 et 5. Secteur Orléans, équipes en 2x8 possibles. Disponible le 11 janvier.',
        },
      ],
      action: {
        label: 'Préparer une candidature pour une annonce',
        href: '/signup',
        note: 'Le CV est ajusté à partir des faits que vous avez confirmés. Vous relisez avant l’envoi.',
        signedIn: true,
      },
    },
    {
      id: 'engagement',
      title: 'Ce que demande le contrat d’engagement',
      symptom: 'Vous craignez de perdre votre allocation pour un refus.',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Le contrat d’engagement est rédigé avec votre conseiller. Il fixe entre autres le métier, la zone et le salaire recherchés. Ces critères servent ensuite à dire si une offre est « raisonnable ». Le refus de deux offres raisonnables sans motif légitime peut mener à la radiation et à la suppression de l’allocation.',
          sourceIds: ['ce'],
        },
        {
          kind: 'paragraph',
          text: 'Vous n’êtes pas tenu d’accepter un temps partiel si votre projet parle de temps complet, ni un salaire inférieur à ce qui se pratique dans la région pour ce métier.',
          sourceIds: ['ore'],
        },
        {
          kind: 'paragraph',
          text: 'Relisez donc les critères avant de signer. S’ils ont été recopiés d’un ancien dossier, demandez une mise à jour par écrit.',
        },
      ],
    },
    {
      id: 'completer',
      title: 'Compléter avec trois autres sources',
      blocks: [
        {
          kind: 'list',
          ordered: false,
          items: [
            'La page « recrutement » des employeurs de votre bassin, à consulter une fois par semaine.',
            'La Bonne Boîte, un service de France Travail qui signale des entreprises susceptibles d’embaucher, même sans annonce.',
            'Les gens du métier : anciens collègues, formateurs, fournisseurs.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'Une demi-heure sur chacune, deux fois par semaine, suffit à voir ce qui sort. Le reste du temps va aux candidatures.',
        },
        {
          kind: 'links',
          items: [{ label: 'Écrire sans annonce', href: '/fr/blog/candidature-spontanee' }],
        },
      ],
    },
    {
      id: 'suivi',
      title: 'Garder une trace',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Notez la référence de l’offre, la date et le nom de la personne. Ce tableau sert à relancer. Il sert aussi à montrer vos démarches lors d’un rendez-vous.',
        },
      ],
    },
  ],
  faq: [
    {
      question: 'L’annonce a disparu. Est-ce pourvu ?',
      answer:
        'Pas forcément. L’employeur a pu la suspendre pour trier. Un appel règle la question.',
    },
    {
      question: 'Faut-il être inscrit pour consulter les offres ?',
      answer:
        'Non, la recherche est ouverte. L’inscription sert à l’accompagnement, à l’allocation et à certains services.',
    },
    {
      question: 'Puis-je refuser une offre transmise par mon conseiller ?',
      answer:
        'Oui, avec un motif lié aux critères de votre contrat. Répondez par écrit et gardez une copie.',
    },
    {
      question: 'Les offres sont-elles toutes sûres ?',
      answer:
        'Non. Des fraudeurs publient aussi sur des sites sérieux. Ne payez rien et n’envoyez pas de pièce d’identité avant d’avoir rencontré l’employeur.',
    },
  ],
  sources: [
    {
      id: 'ce',
      title: 'Contrat d’engagement du demandeur d’emploi',
      publisher: 'Service Public',
      url: 'https://www.service-public.gouv.fr/particuliers/vosdroits/F14926',
      date: '2026-12-21',
    },
    {
      id: 'ore',
      title: 'Offre raisonnable d’emploi : qu’est-ce que c’est ?',
      publisher: 'Service Public',
      url: 'https://www.service-public.gouv.fr/particuliers/actualites/A18203',
      date: '2026-12-21',
    },
  ],
  related: ['candidature-spontanee', 'relance-candidature-sans-reponse', 'arnaque-offre-d-emploi'],
  queries: [
    'france travail offres d’emploi',
    'france travail emploi',
    'france travail espace personnel',
    'offre raisonnable d’emploi',
  ],
};
