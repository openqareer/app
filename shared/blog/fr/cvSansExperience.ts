import type { LocalizedGuide } from '../../guides/localized';

/** FR. Marché : France. Sources vérifiées le 21/12/2026. */
export const FR_CV_SANS_EXPERIENCE: LocalizedGuide = {
  language: 'fr',
  kind: 'blog',
  slug: 'cv-sans-experience',
  title: 'CV sans expérience : quoi mettre pour un premier emploi',
  description:
    'CV sans expérience pour un étudiant, un stage, une alternance ou un job d’été : l’ordre des rubriques, des exemples concrets et une page complète.',
  h1: 'CV sans expérience : quoi mettre pour un premier emploi',
  crumb: 'CV sans expérience',
  eyebrow: 'Premier emploi',
  lead: 'Vous avez sûrement gardé des enfants, tenu un stand ou rendu un projet en équipe. L’employeur ne le devinera pas si la page est vide.',
  short: {
    text: 'Faites une page. En haut, le poste visé, vos disponibilités et vos coordonnées. Ensuite la formation, avec un projet ou un stage. Puis tout ce que vous avez fait pour quelqu’un d’autre : baby-sitting, aide familiale, bénévolat. Chaque ligne dit ce que vous faisiez et combien. N’inventez aucun emploi.',
    table: {
      caption: 'L’ordre des rubriques',
      head: ['Rubrique', 'Contenu'],
      rows: [
        ['Titre', 'Poste, dates de disponibilité'],
        ['Formation', 'Diplôme en cours, projet, stage'],
        ['Activités', 'Petits boulots, bénévolat, club'],
        ['Compétences', 'Langues, logiciels, permis'],
      ],
    },
  },
  publishedAt: '2026-12-21',
  updatedAt: '2026-12-24',
  primaryAction: {
    label: 'Construire le premier CV à partir de vos réponses',
    href: '/signup',
    note: 'Vous racontez ce que vous avez fait, le service aide à le formuler sans rien ajouter.',
    signedIn: true,
  },
  sections: [
    {
      id: 'matiere',
      title: 'Trouver de quoi remplir la page',
      symptom: '« Je n’ai rien fait. »',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Prenez une feuille et répondez : à qui ai-je rendu service cette année ? qu’est-ce que l’on me demande toujours ? qu’ai-je fini, même petit ? On arrive vite à six lignes.',
        },
        {
          kind: 'table',
          caption: 'Ce que vaut une petite expérience',
          head: ['Ce que vous avez fait', 'Comment l’écrire'],
          rows: [
            ['Garder des voisins', 'Garde de deux enfants de 4 et 7 ans, trois soirs par semaine'],
            ['Aider au marché', 'Vente de légumes le dimanche, encaissement et installation'],
            ['Stage de troisième', 'Une semaine dans un garage, accueil et rangement des pièces'],
            ['Projet de classe', 'Tournoi inter-lycées, inscriptions de 12 équipes'],
            ['Réseaux d’un club', 'Compte du club de danse, deux publications par semaine'],
          ],
        },
      ],
    },
    {
      id: 'exemple',
      title: 'Un exemple complet',
      blocks: [
        {
          kind: 'example',
          title: 'Lycéenne, job d’été',
          text: 'Maëlle Garnier, 17 ans, La Rochelle\nVendeuse chez un glacier, du 4 juillet au 28 août\n\nFormation : première générale, spécialités anglais et SES.\nExpérience : buvette du festival du lycée, 300 boissons en une soirée, caisse juste à 2 € près.\nGarde d’enfants le mercredi depuis septembre 2025.\nLangues : anglais, niveau B1, je peux prendre une commande.\nDisponible le week-end dès juin. À 10 minutes à vélo.',
          why: 'L’âge est utile ici, car certaines tâches et certains horaires sont réservés aux majeurs.',
        },
      ],
    },
    {
      id: 'alternance',
      title: 'Pour un stage ou une alternance',
      symptom: 'L’école vous donne jusqu’au 30 septembre.',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Mettez le rythme en haut : « 3 jours en entreprise, 2 jours en cours, à partir du 7 septembre ». Ajoutez le diplôme et la durée du contrat. C’est la première question de l’employeur.',
        },
        {
          kind: 'paragraph',
          text: 'Le contrat d’apprentissage s’adresse en général aux jeunes jusqu’à 29 ans révolus. Il dure de six mois à trois ans et il est rémunéré.',
          sourceIds: ['appr'],
        },
        {
          kind: 'paragraph',
          text: 'Pour un stage étudiant, une gratification est due quand il dépasse deux mois. En dessous, elle est facultative.',
          sourceIds: ['stage'],
        },
      ],
      action: {
        label: 'Voir les offres pour débutants',
        href: '/signup',
        note: 'Comparez ce que l’annonce demande et ce que vous avez déjà, avant d’écrire.',
        signedIn: true,
      },
    },
    {
      id: 'competences',
      title: 'Des compétences que l’on peut vérifier',
      blocks: [
        {
          kind: 'compare',
          weak: 'Sérieux, motivé, esprit d’équipe, maîtrise du pack Office.',
          strong:
            'Excel : tableaux et formules simples, budget d’un voyage de 28 élèves. PSC1 obtenu en mars.',
        },
        {
          kind: 'paragraph',
          text: 'Un certificat de premiers secours, un permis en cours ou une langue parlée à la maison valent mieux que cinq qualités. Dites la langue et le niveau, simplement.',
        },
      ],
    },
    {
      id: 'envoyer',
      title: 'L’envoyer et le déposer',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Fichier PDF, nom clair, adresse mail avec votre prénom et votre nom. Pour un commerce, imprimez dix pages et passez en milieu d’après-midi, quand il y a moins de monde. Demandez le nom du responsable et notez-le.',
        },
        {
          kind: 'links',
          items: [
            {
              label: 'Décrire ses loisirs sans remplissage',
              href: '/fr/blog/centres-d-interet-cv',
            },
          ],
        },
      ],
    },
  ],
  faq: [
    {
      question: 'Faut-il mettre ses notes ?',
      answer: 'Seulement une mention ou une matière en lien avec le poste.',
    },
    {
      question: 'Que répondre à « vous n’avez pas d’expérience » ?',
      answer:
        '« C’est vrai pour la vente. J’ai tenu une caisse trois soirs de suite et j’étais à l’heure à chaque fois. »',
    },
    {
      question: 'Une page à moitié vide, est-ce grave ?',
      answer:
        'Non. Augmentez un peu les marges et la taille du texte, sans ajouter de phrases creuses.',
    },
    {
      question: 'Peut-on travailler avant 18 ans ?',
      answer:
        'Oui, avec des règles sur l’âge, les horaires et l’accord des parents. Demandez à l’employeur ce qu’il lui faut.',
    },
  ],
  sources: [
    {
      id: 'appr',
      title: 'Contrat d’apprentissage',
      publisher: 'Service Public',
      url: 'https://www.service-public.gouv.fr/particuliers/vosdroits/F2918',
      date: '2026-12-21',
    },
    {
      id: 'stage',
      title: 'Stages étudiants en milieu professionnel',
      publisher: 'Service Public',
      url: 'https://www.service-public.gouv.fr/particuliers/vosdroits/F16734',
      date: '2026-12-21',
    },
  ],
  related: ['centres-d-interet-cv', 'accroche-de-cv', 'lettre-de-motivation-obligatoire'],
  queries: [
    'cv sans expérience',
    'cv sans expérience étudiant',
    'cv sans expérience exemple',
    'cv lycéen sans expérience',
  ],
};
