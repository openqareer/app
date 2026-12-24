import type { LocalizedGuide } from '../../guides/localized';

/** FR. Marché : France. Sources vérifiées le 21/12/2026. */
export const FR_PHOTO_CV: LocalizedGuide = {
  language: 'fr',
  kind: 'blog',
  slug: 'photo-sur-le-cv',
  title: 'Photo sur le CV : faut-il en mettre une en France ?',
  description:
    'Photo sur le CV en France : ce que dit le Défenseur des droits, quand elle gêne, quand elle aide, et comment en faire une correcte avec un téléphone.',
  h1: 'Photo sur le CV : faut-il en mettre une en France ?',
  crumb: 'Photo sur le CV',
  eyebrow: 'CV',
  lead: 'Vous pouvez en mettre une, personne ne peut vous l’imposer pour un poste ordinaire. Reste à savoir ce qu’elle vous apporte.',
  short: {
    text: 'Non, elle n’est pas obligatoire, et un CV sans photo est complet. Le Défenseur des droits recommande aux employeurs de ne pas en demander et de ne pas écarter un CV qui n’en a pas. Si vous en mettez une, choisissez un portrait récent, net, sur fond uni. Dans le doute, gagnez plutôt trois lignes d’expérience.',
    table: {
      caption: 'Avec ou sans',
      head: ['Situation', 'Conseil'],
      rows: [
        ['Poste de bureau en France', 'Au choix'],
        ['Candidature au Royaume-Uni ou aux États-Unis', 'Sans'],
        ['Comédien, mannequin', 'Selon la demande du casting'],
        ['Site avec formulaire', 'Sans, sauf champ prévu'],
        ['Vous craignez une discrimination', 'Sans'],
      ],
    },
  },
  publishedAt: '2026-12-21',
  updatedAt: '2026-12-24',
  primaryAction: {
    label: 'Mettre le CV en page sans tableau ni image',
    href: '/signup',
    note: 'Une mise en page simple se lit bien à l’écran comme par un logiciel de tri.',
    signedIn: true,
  },
  sections: [
    {
      id: 'droit',
      title: 'Ce que disent les règles',
      symptom: 'L’annonce demande « CV avec photo ».',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Dans une décision de 2016, le Défenseur des droits estime que les employeurs n’ont pas à demander de photographie. Il réserve l’exception aux postes où l’apparence est une exigence professionnelle essentielle, comme certains métiers de présentation.',
          sourceIds: ['ddd'],
        },
        {
          kind: 'paragraph',
          text: 'L’apparence physique, l’âge et l’origine figurent parmi les critères de discrimination interdits. Si l’on vous écarte pour cela, vous pouvez saisir le Défenseur des droits, sans frais.',
          sourceIds: ['discr'],
        },
        {
          kind: 'paragraph',
          text: 'Si l’annonce demande une photo pour un poste de comptable, envoyez le CV sans elle, ou décidez que ce détail vous renseigne sur la maison.',
        },
      ],
    },
    {
      id: 'effet',
      title: 'Ce que la photo change',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Elle donne un visage à un nom, et parfois un souvenir. Elle donne aussi un âge, une origine supposée et une impression, avant la première ligne. La même décision cite un test où des candidats perçus comme obèses décrochaient deux fois moins d’entretiens avec un CV identique.',
        },
      ],
    },
    {
      id: 'faire',
      title: 'Si vous en mettez une',
      blocks: [
        {
          kind: 'list',
          ordered: true,
          items: [
            'Placez-vous face à une fenêtre, dos à un mur clair.',
            'Demandez à quelqu’un de tenir le téléphone à hauteur de vos yeux.',
            'Portez ce que vous porteriez à l’entretien.',
            'Cadrez la tête et les épaules.',
            'Gardez une taille modeste, en haut à droite ou à gauche.',
          ],
        },
        {
          kind: 'compare',
          weak: 'Photo de mariage recadrée, avec la main d’un cousin sur l’épaule.',
          strong: 'Portrait sur mur blanc, lumière du matin, chemise habituelle.',
        },
        {
          kind: 'paragraph',
          text: 'Évitez les filtres et les portraits générés. Le jour de l’entretien, on doit vous reconnaître à l’accueil.',
        },
      ],
    },
    {
      id: 'logiciel',
      title: 'Photo et logiciels de tri',
      symptom: 'Le CV déposé ressort en désordre dans le formulaire.',
      blocks: [
        {
          kind: 'paragraph',
          text: 'L’image elle-même est ignorée. C’est la colonne ou le tableau qui l’entoure qui pose problème : le texte voisin peut être lu dans le mauvais ordre. Placez le portrait en haut, à côté du nom, et laissez l’expérience sur une seule colonne.',
        },
      ],
      action: {
        label: 'Vérifier l’ordre de lecture du CV',
        href: '/fr/tools/resume',
        note: 'Sans inscription, l’éditeur vérifie la structure, les dates et le format pour les ATS, et compare votre CV à une offre.',
        signedIn: false,
      },
    },
    {
      id: 'place',
      title: 'Ce que l’on peut mettre à la place',
      blocks: [
        {
          kind: 'paragraph',
          text: 'L’espace d’une photo contient un titre précis et deux lignes d’accroche. Pour beaucoup de profils, c’est un meilleur usage.',
        },
        {
          kind: 'links',
          items: [{ label: 'Écrire une accroche', href: '/fr/blog/accroche-de-cv' }],
        },
      ],
    },
  ],
  faq: [
    {
      question: 'Un CV sans photo paraît-il suspect ?',
      answer: 'Non. C’est courant, et de nombreux modèles n’en prévoient pas.',
    },
    {
      question: 'Et sur LinkedIn ?',
      answer:
        'Un portrait y est attendu, car c’est un réseau. Prenez-en un qui vous ressemble aujourd’hui.',
    },
    {
      question: 'Un recruteur peut-il chercher ma photo en ligne ?',
      answer:
        'Il peut consulter ce qui est public. Vérifiez ce qui apparaît quand on tape votre nom.',
    },
    {
      question: 'Noir et blanc ou couleur ?',
      answer: 'Les deux conviennent. La netteté compte plus que l’effet.',
    },
  ],
  sources: [
    {
      id: 'ddd',
      title: 'Décision-cadre MLD-2016-058 sur l’apparence physique et l’emploi',
      publisher: 'Défenseur des droits',
      url: 'https://juridique.defenseurdesdroits.fr/doc_num.php?explnum_id=14278',
      date: '2026-12-21',
    },
    {
      id: 'discr',
      title: 'Discrimination au travail : les critères',
      publisher: 'Service Public',
      url: 'https://www.service-public.gouv.fr/particuliers/vosdroits/F1642',
      date: '2026-12-21',
    },
  ],
  related: ['accroche-de-cv', 'cv-ats', 'cv-en-anglais'],
  queries: ['photo sur cv', 'photo sur cv obligatoire', 'photo sur cv ou pas', 'photo cv france'],
};
