import type { LocalizedGuide } from '../../guides/localized';

export const FR_CV_ATS: LocalizedGuide = {
  language: 'fr',
  kind: 'blog',
  translationOf: 'resume-for-ats',
  slug: 'cv-ats',
  title: 'CV ATS : comment le préparer et le tester soi-même',
  description:
    'Rendre un CV lisible par un logiciel de recrutement : test en texte brut, mise en page simple, mots de l’offre et idées reçues à écarter.',
  h1: 'CV ATS : préparer et tester son CV avant de postuler',
  crumb: 'CV ATS',
  eyebrow: 'CV',
  lead: 'Un logiciel de recrutement enregistre et classe les candidatures. Il doit pouvoir lire votre CV, et la personne qui cherche dedans doit y trouver ce qu’elle attend. Les deux se vérifient chez soi.',
  short: {
    text: 'Copiez tout le texte du fichier dans un éditeur simple. Si le nom, les dates, les titres et les puces apparaissent dans le bon ordre, un logiciel le lira probablement aussi. Comparez ensuite vos mots avec ceux de l’offre. Une colonne, des titres habituels et du texte réel plutôt que des images aident.',
    table: {
      caption: 'Cinq vérifications avant l’envoi',
      head: ['Vérification', 'Bon signe', 'Sinon'],
      rows: [
        ['Copie en texte brut', 'Ordre conservé', 'Retirez colonnes et zones de texte'],
        ['Coordonnées', 'Dans le corps de la page', 'Sortez-les de l’en-tête'],
        ['Titres', 'Expérience, Formation, Compétences', 'Remplacez les titres originaux'],
        ['Mots de l’offre', 'Ceux que vous maîtrisez', 'Citez-les là où vous les avez utilisés'],
        ['Fichier', 'Le format demandé', 'Exportez à nouveau'],
      ],
    },
  },
  publishedAt: '2026-12-17',
  updatedAt: '2026-12-24',
  primaryAction: {
    label: 'Vérifier votre CV',
    href: '/fr/tools/resume',
    note: 'Sans inscription, l’éditeur vérifie la structure, les dates et le format pour les ATS, et compare votre CV à une offre.',
    signedIn: false,
  },
  sections: [
    {
      id: 'lisibilite',
      title: 'Vérifier que le texte est lisible',
      symptom: 'Le modèle est joli, mais vous ignorez ce que voit le logiciel.',
      blocks: [
        {
          kind: 'list',
          ordered: true,
          items: [
            'Ouvrez le fichier exporté, sélectionnez tout et copiez.',
            'Collez dans un éditeur de texte brut.',
            'Contrôlez nom, coordonnées, postes et dates.',
            'Cherchez les mots collés et les rubriques manquantes.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'Les logiciels diffèrent, le test ne garantit donc rien. Il révèle toutefois les défauts courants : texte en image, colonnes mélangées, coordonnées disparues avec l’en-tête.',
        },
      ],
    },
    {
      id: 'mise-en-page',
      title: 'Une mise en page sans piège',
      symptom: 'Votre modèle a une barre latérale, des icônes et des jauges.',
      blocks: [
        {
          kind: 'list',
          ordered: false,
          items: [
            'Une seule colonne.',
            'Des titres de rubrique habituels.',
            'Les langues et compétences écrites en toutes lettres, avec le niveau.',
            'Des dates au même format partout.',
          ],
        },
      ],
    },
    {
      id: 'mots',
      title: 'Reprendre les mots de l’offre sans inventer',
      symptom: 'Vous décrivez le bon travail avec votre propre vocabulaire.',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Repérez les outils, compétences et certifications cités. Quand ils vous concernent, employez les mêmes termes à l’intérieur d’un résultat.',
        },
        {
          kind: 'compare',
          weak: 'En charge des données clients et des rapports.',
          strong:
            'Création de rapports Power BI hebdomadaires à partir de requêtes SQL pour l’équipe commerciale.',
        },
      ],
      action: {
        label: 'Comparer son expérience à une offre',
        href: '/signup',
        note: 'Le service indique le degré de correspondance et les exigences manquantes.',
        signedIn: true,
      },
    },
    {
      id: 'idees-recues',
      title: 'Les idées reçues à laisser de côté',
      symptom: 'On vous a dit qu’un robot écarte presque tous les CV.',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Les pourcentages précis publiés par les vendeurs de modèles citent rarement une étude. Chaque entreprise règle son outil à sa façon. Le texte blanc caché rempli de mots-clés peut devenir visible une fois le fichier analysé.',
        },
      ],
    },
  ],
  faq: [
    {
      question: 'PDF ou Word ?',
      answer:
        'Le format demandé par l’offre. À défaut, un PDF au texte sélectionnable convient souvent.',
    },
    {
      question: 'Faut-il un CV par offre ?',
      answer:
        'Gardez une version complète et ajustez le titre, l’accroche et l’ordre des résultats pour les offres qui comptent.',
    },
    {
      question: 'Que vaut un score ATS donné par un site ?',
      answer: 'C’est l’estimation de ce site. L’employeur ne la voit pas.',
    },
  ],
  sources: [],
  related: ['relance-candidature-sans-reponse', 'parlez-moi-de-vous-entretien'],
  queries: ['cv ats', "cv ats c'est quoi", 'cv ats test'],
};
