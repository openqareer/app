import type { LocalizedGuide } from '../../guides/localized';

/** FR. Marché : France. Sources vérifiées le 21/12/2026. */
export const FR_ACCROCHE_CV: LocalizedGuide = {
  language: 'fr',
  kind: 'blog',
  slug: 'accroche-de-cv',
  title: 'Accroche de CV : trois lignes qui disent votre métier',
  description:
    'Accroche de CV avec exemples : la structure en trois lignes, neuf modèles par métier, les mots à retirer et comment la changer selon l’annonce.',
  h1: 'Accroche de CV : trois lignes qui disent votre métier',
  crumb: 'Accroche de CV',
  eyebrow: 'CV',
  lead: 'Placée sous votre nom, l’accroche est la première chose lue. Dans la plupart des CV, elle parle de motivation. Parlez plutôt de travail.',
  short: {
    text: 'Écrivez trois lignes : votre métier et votre contexte, une preuve chiffrée ou vérifiable, ce que vous cherchez. Pas d’adjectifs sur votre caractère. Reprenez l’intitulé de l’annonce s’il est vrai pour vous. Si vous n’avez rien de précis à dire, supprimez la rubrique et laissez l’expérience commencer plus haut.',
    table: {
      caption: 'Une ligne, une fonction',
      head: ['Ligne', 'Elle répond à'],
      rows: [
        ['Métier et contexte', 'Qui êtes-vous ?'],
        ['Preuve', 'Pourquoi vous croire ?'],
        ['Recherche', 'Que voulez-vous, et quand ?'],
      ],
    },
  },
  publishedAt: '2026-12-21',
  updatedAt: '2026-12-21',
  primaryAction: {
    label: 'Écrire l’accroche à partir de votre expérience',
    href: '/signup',
    note: 'Le service propose une version tirée de vos faits. Raccourcissez-la à votre goût.',
    signedIn: true,
  },
  sections: [
    {
      id: 'exemples',
      title: 'Neuf exemples par métier',
      blocks: [
        {
          kind: 'table',
          caption: 'Accroches courtes à adapter',
          head: ['Métier', 'Accroche'],
          rows: [
            [
              'Aide-soignante',
              'Aide-soignante en Ehpad, unité Alzheimer de 14 lits. Référente transmissions. Cherche un poste de jour à Dijon',
            ],
            [
              'Développeur',
              'Développeur PHP, six ans dans la billetterie. 40 000 ventes par soir de concert. Ouvert au télétravail partiel',
            ],
            [
              'Assistante de direction',
              'Assistante de deux directeurs, agendas sur trois fuseaux. Anglais quotidien',
            ],
            ['Plombier', 'Plombier chauffagiste, pompes à chaleur, attestation fluides. Permis B'],
            [
              'Commercial',
              'Commercial itinérant, 80 clients en Normandie. Chiffre passé de 600 à 740 K€ en deux ans',
            ],
            [
              'Professeure de FLE',
              'Professeure de français pour adultes, groupes de 15. Prépare au niveau B1',
            ],
            [
              'Chef de projet',
              'Chef de projet travaux, écoles et crèches. Six livraisons sans retard depuis 2021',
            ],
            [
              'Étudiant',
              'En licence de gestion, trois étés à la caisse d’un camping. Libre dès le 15 juin',
            ],
            [
              'Cuisinier',
              'Second de cuisine, 90 couverts. Cherche une place avec deux soirs de repos',
            ],
          ],
        },
      ],
    },
    {
      id: 'ecrire',
      title: 'L’écrire en dix minutes',
      symptom: 'Vous êtes « dynamique, rigoureux et polyvalent ».',
      blocks: [
        {
          kind: 'list',
          ordered: true,
          items: [
            'Écrivez votre métier comme vous le diriez à un voisin.',
            'Ajoutez le lieu ou le volume : lits, couverts, clients, élèves.',
            'Cherchez un fait qu’un collègue confirmerait.',
            'Finissez par ce que vous cherchez et votre date.',
          ],
        },
        {
          kind: 'compare',
          weak: 'Professionnel polyvalent et rigoureux, je souhaite intégrer une structure à taille humaine.',
          strong:
            'Gestionnaire de stock pharmaceutique, 3 200 références. Un inventaire sans écart en 2025. Disponible en mars.',
        },
      ],
    },
    {
      id: 'adapter',
      title: 'La changer selon l’annonce',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Deux annonces d’assistante peuvent demander l’une l’anglais, l’autre la paie. Gardez la première ligne et changez la preuve. Cela prend deux minutes et se voit tout de suite.',
        },
      ],
      action: {
        label: 'Repérer ce que l’annonce met en premier',
        href: '/signup',
        note: 'Les exigences sont listées à côté de votre CV, pour choisir la bonne preuve.',
        signedIn: true,
      },
    },
    {
      id: 'titre',
      title: 'Le titre au-dessus',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Mettez l’intitulé exact du poste visé, en gras, au-dessus de l’accroche : « Conseillère clientèle bancaire ». Un recruteur qui cherche dans sa base tape ce mot-là. N’écrivez pas un titre que vous n’avez jamais exercé : « Vers le métier de comptable, titre professionnel en cours » est clair et vrai.',
        },
      ],
    },
    {
      id: 'supprimer',
      title: 'Quand s’en passer',
      symptom: 'Votre CV déborde de trois lignes sur la page 2.',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Si votre dernier poste a le même intitulé que l’offre, l’accroche répète l’évidence. Retirez-la. Elle devient utile en cas de reconversion, de retour après une pause ou de parcours en plusieurs métiers.',
        },
        {
          kind: 'links',
          items: [{ label: 'Vérifier la lecture par un logiciel', href: '/fr/blog/cv-ats' }],
        },
      ],
    },
  ],
  faq: [
    {
      question: 'À la première personne ?',
      answer: 'Sans pronom, en général. « Je » passe dans un mail, moins dans un CV.',
    },
    { question: 'Quelle longueur ?', answer: 'Deux à quatre lignes, soit 40 mots environ.' },
    { question: 'Peut-on y mettre une citation ?', answer: 'Non. Elle prend la place d’un fait.' },
    {
      question: 'Faut-il parler de ses qualités ?',
      answer:
        'Montrez-les par un résultat. « Zéro écart de caisse en deux ans » dit rigoureux mieux que le mot.',
    },
  ],
  sources: [],
  related: ['cv-ats', 'cv-avec-ia', 'cv-sans-experience'],
  queries: ['accroche cv', 'accroche cv exemple', 'phrase d’accroche cv', 'profil cv exemple'],
};
