import type { LocalizedGuide } from '../../guides/localized';

/** FR. Marché : France. Sources vérifiées le 21/12/2026. */
export const FR_CENTRES_INTERET: LocalizedGuide = {
  language: 'fr',
  kind: 'blog',
  slug: 'centres-d-interet-cv',
  title: 'Centres d’intérêt sur un CV : lesquels garder, lesquels non',
  description:
    'Centres d’intérêt sur un CV : quand la rubrique aide, exemples précis par profil, sujets à laisser de côté et formulation en une ligne.',
  h1: 'Centres d’intérêt sur un CV : lesquels garder',
  crumb: 'Centres d’intérêt',
  eyebrow: 'CV',
  lead: '« Lecture, voyages, cinéma » décrit à peu près tout le monde. La même place peut servir à dire que vous entraînez vingt enfants le mercredi.',
  short: {
    text: 'Gardez un ou deux centres d’intérêt s’ils sont précis et vrais. Ils comptent surtout en début de carrière ou quand ils ont un lien avec le poste. Ajoutez un détail : fréquence, niveau, responsabilité. Supprimez la rubrique si elle fait passer le CV à une page de plus. On vous posera peut-être la question : n’inventez rien.',
    table: {
      caption: 'De vague à utile',
      head: ['Vague', 'Précis'],
      rows: [
        ['Sport', 'Handball en club, capitaine depuis 2023'],
        ['Musique', 'Batterie, concerts dans les bars de Nantes'],
        ['Voyages', 'Tour du Portugal à vélo, 900 km'],
        ['Bénévolat', 'Caisse de la Croix-Rouge locale, un samedi sur deux'],
      ],
    },
  },
  publishedAt: '2026-12-21',
  updatedAt: '2026-12-24',
  primaryAction: {
    label: 'Choisir ce qui mérite une ligne',
    href: '/signup',
    note: 'Comparez votre CV à l’annonce, puis gardez ce qui sert la candidature.',
    signedIn: true,
  },
  sections: [
    {
      id: 'quand',
      title: 'Quand la rubrique aide',
      blocks: [
        {
          kind: 'list',
          ordered: false,
          items: [
            'Premier emploi : elle montre une régularité que l’expérience ne montre pas encore.',
            'Reconversion : un loisir devient le lien avec le métier visé.',
            'Employeur du secteur : un magasin de sport regarde si vous pratiquez.',
            'Petite équipe : elle donne un sujet pour ouvrir l’entretien.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'Après dix ans dans un métier, elle passe en dernier, ou disparaît.',
        },
      ],
    },
    {
      id: 'exemples',
      title: 'Des exemples par profil',
      symptom: 'Vous fixez la rubrique vide depuis un quart d’heure.',
      blocks: [
        {
          kind: 'table',
          caption: 'Une ligne qui raconte quelque chose',
          head: ['Profil', 'Ligne'],
          rows: [
            ['Candidate en mécanique', 'Restauration d’une Mobylette de 1978, moteur refait'],
            ['Animateur', 'Improvisation théâtrale, une scène par mois'],
            ['Assistante juridique', 'Trésorière d’une association de quartier, 60 adhérents'],
            ['Cuisinier', 'Potager partagé, conserves pour l’hiver'],
            ['Développeuse', 'Contributions à un logiciel libre de cartographie'],
            ['Aide à domicile', 'Chorale en maison de retraite'],
          ],
        },
      ],
    },
    {
      id: 'ecrire',
      title: 'La formule en une ligne',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Activité, puis un détail qui se vérifie. Pas d’adjectif, pas de « passionné de ».',
        },
        {
          kind: 'compare',
          weak: 'Passionnée de cuisine et curieuse de nature',
          strong: 'Atelier pâtisserie pour enfants, un mercredi par mois à la médiathèque',
        },
      ],
    },
    {
      id: 'eviter',
      title: 'Ce qu’il vaut mieux laisser',
      symptom: 'On vous demande votre dernier livre et vous cherchez.',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Religion, engagement politique et activité syndicale relèvent de votre vie privée. Les écrire peut orienter le regard du lecteur, dans un sens ou dans l’autre. Un poste dans une organisation militante est un cas à part.',
        },
        {
          kind: 'paragraph',
          text: 'Les sports à risque font parfois sourire, parfois hésiter. Gardez-les si vous en parlez bien. Quant au loisir inventé, il tombe à la première question d’un connaisseur.',
        },
      ],
      action: {
        label: 'Relire le CV avec les yeux du recruteur',
        href: '/signup',
        note: 'La comparaison avec l’offre fait ressortir les lignes qui n’apportent rien.',
        signedIn: true,
      },
    },
    {
      id: 'place',
      title: 'Où la mettre',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Tout en bas, sous un titre simple : « Centres d’intérêt ». Deux lignes au plus, sans pictogrammes. Si votre bénévolat contient de vraies responsabilités, déplacez-le dans l’expérience, avec les dates.',
        },
        {
          kind: 'links',
          items: [{ label: 'Bâtir un CV quand on débute', href: '/fr/blog/cv-sans-experience' }],
        },
      ],
    },
  ],
  faq: [
    {
      question: 'La rubrique est-elle obligatoire ?',
      answer: 'Non. Un CV sans centres d’intérêt est complet.',
    },
    {
      question: 'Les jeux vidéo, oui ou non ?',
      answer:
        'Oui si vous organisez des tournois ou créez des niveaux. « Jeux vidéo » seul n’apprend rien.',
    },
    {
      question: 'Combien en mettre ?',
      answer: 'Un ou deux. Une liste de six se lit comme un remplissage.',
    },
    {
      question: 'Peut-on m’interroger dessus ?',
      answer: 'Oui, souvent pour détendre l’échange. Préparez une anecdote courte.',
    },
  ],
  sources: [],
  related: ['cv-sans-experience', 'accroche-de-cv', 'photo-sur-le-cv'],
  queries: [
    'centre d’intérêt cv',
    'centre d’intérêt cv exemple',
    'centre d’intérêt cv professionnel',
    'centres d’intérêt à mettre sur un cv',
  ],
};
