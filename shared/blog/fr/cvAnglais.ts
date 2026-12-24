import type { LocalizedGuide } from '../../guides/localized';

/** FR. Lecteurs francophones ; règles du Royaume-Uni citées avec leur pays. Sources vérifiées le 21/12/2026. */
export const FR_CV_ANGLAIS: LocalizedGuide = {
  language: 'fr',
  kind: 'blog',
  slug: 'cv-en-anglais',
  title: 'CV en anglais : le refaire plutôt que le traduire',
  description:
    'CV en anglais pour francophones : rubriques à renommer, diplômes français à expliquer, faux amis, verbes d’action et exemple avant et après.',
  h1: 'CV en anglais : le refaire plutôt que le traduire',
  crumb: 'CV en anglais',
  eyebrow: 'CV',
  lead: 'Un CV français traduit mot à mot se reconnaît en deux secondes : date de naissance, « BAC+5 » et « responsible for » à chaque ligne.',
  short: {
    text: 'Changez les rubriques avant les mots. Retirez photo, âge et situation de famille. Commencez chaque ligne par un verbe au passé et ajoutez un résultat. Expliquez les diplômes français au lieu de les traduire. Indiquez votre droit de travailler dans le pays si vous l’avez. « Resume » aux États-Unis, « CV » au Royaume-Uni.',
    table: {
      caption: 'Rubriques à renommer',
      head: ['En français', 'En anglais'],
      rows: [
        ['Accroche', 'Profile ou Summary'],
        ['Expérience professionnelle', 'Work experience'],
        ['Formation', 'Education'],
        ['Compétences', 'Skills'],
        ['Centres d’intérêt', 'Interests, facultatif'],
      ],
    },
  },
  publishedAt: '2026-12-21',
  updatedAt: '2026-12-24',
  primaryAction: {
    label: 'Adapter le CV à une offre en anglais',
    href: '/signup',
    note: 'Vos faits restent les mêmes, l’ordre et les mots suivent l’annonce.',
    signedIn: true,
  },
  sections: [
    {
      id: 'enlever',
      title: 'Ce qu’il faut enlever',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Au Royaume-Uni, le service public National Careers Service conseille de ne mettre ni l’âge, ni la date de naissance, ni la situation maritale, ni la nationalité.',
          sourceIds: ['ncs'],
        },
        {
          kind: 'paragraph',
          text: 'Retirez aussi la mention « Permis B », sauf pour un poste qui demande de conduire, et l’adresse complète. La ville suffit.',
        },
      ],
    },
    {
      id: 'diplomes',
      title: 'Expliquer les diplômes',
      symptom: 'Pour un recruteur anglophone, « BTS » évoque surtout un groupe de K-pop.',
      blocks: [
        {
          kind: 'table',
          caption: 'Des équivalences prudentes',
          head: ['Diplôme', 'Comment l’écrire'],
          rows: [
            ['BTS', 'BTS (two-year vocational degree), Accounting'],
            ['Licence', 'Bachelor’s degree in History'],
            ['Master', 'Master’s degree in Economics'],
            ['CAP', 'CAP (vocational certificate), Bakery'],
            ['Diplôme d’ingénieur', 'Engineering degree (five-year programme)'],
          ],
        },
        {
          kind: 'paragraph',
          text: 'Gardez le nom français et ajoutez l’explication entre parenthèses. Une équivalence officielle se demande à un organisme spécialisé, ne l’inventez pas.',
        },
      ],
    },
    {
      id: 'verbes',
      title: 'Un verbe, une action, un résultat',
      blocks: [
        {
          kind: 'compare',
          weak: 'Responsible of the stock and in charge of the team.',
          strong: 'Managed stock for 3 shops and led a team of 5. Cut missing items from 4% to 1%.',
        },
        {
          kind: 'compare',
          weak: 'Participation to the realisation of the new website.',
          strong: 'Wrote 40 product pages for the new website.',
        },
        {
          kind: 'list',
          ordered: false,
          items: [
            'Pour gérer : managed, ran, led.',
            'Pour créer : built, set up, launched.',
            'Pour améliorer : cut, reduced, increased.',
            'Pour aider : supported, trained, advised.',
          ],
        },
      ],
      action: {
        label: 'Comparer votre CV aux exigences d’une annonce anglaise',
        href: '/signup',
        note: 'Les exigences de l’offre absentes de votre CV sont listées.',
        signedIn: true,
      },
    },
    {
      id: 'faux-amis',
      title: 'Les faux amis',
      symptom: 'Vous avez « formé » des collègues et écrit « formed ».',
      blocks: [
        {
          kind: 'table',
          caption: 'Le mot qui trompe',
          head: ['Vous voulez dire', 'N’écrivez pas', 'Écrivez'],
          rows: [
            ['Former quelqu’un', 'Formed', 'Trained'],
            ['Stage', 'Stage', 'Internship'],
            ['Actuellement', 'Actually', 'Currently'],
            ['Assister à une réunion', 'Assisted', 'Attended'],
            ['Un cadre', 'Cadre', 'Manager ou Professional'],
            ['Réaliser un projet', 'Realised', 'Delivered'],
          ],
        },
      ],
    },
    {
      id: 'anglais',
      title: 'Choisir une seule version',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Pour Londres, « organised » et « 14 June ». Pour New York, « organized » et « June 14 ». Pour une entreprise internationale à Paris, prenez l’orthographe de l’annonce. Le mélange se voit.',
        },
        {
          kind: 'paragraph',
          text: 'Précisez votre niveau sans détour : « French native, English C1 ». Si vous écrivez « fluent », attendez-vous à ce que l’entretien commence en anglais.',
        },
        {
          kind: 'links',
          items: [{ label: 'Faut-il laisser la photo ?', href: '/fr/blog/photo-sur-le-cv' }],
        },
      ],
    },
  ],
  faq: [
    {
      question: 'Peut-on utiliser un traducteur automatique ?',
      answer:
        'Pour un premier jet. Vérifiez ensuite les titres de postes en lisant dix annonces du pays visé.',
    },
    {
      question: 'Une ou deux pages ?',
      answer:
        'Deux conviennent au Royaume-Uni. Aux États-Unis, une page est fréquente en début de carrière.',
    },
    {
      question: 'Faut-il convertir son salaire ?',
      answer:
        'Un CV ne mentionne pas de salaire. Convertissez les chiffres d’affaires si le lecteur ne connaît pas l’euro.',
    },
    {
      question: 'Comment écrire « CDI » ?',
      answer: '« Permanent contract ». Pour un CDD, « fixed-term contract ».',
    },
  ],
  sources: [
    {
      id: 'ncs',
      title: 'How to write a CV',
      publisher: 'National Careers Service',
      url: 'https://nationalcareers.service.gov.uk/careers-advice/cv-sections',
      date: '2026-12-21',
    },
  ],
  related: ['photo-sur-le-cv', 'cv-avec-ia', 'travailler-en-suisse'],
  queries: [
    'cv en anglais',
    'cv en anglais exemple',
    'cv en anglais ou français',
    'cv anglais modèle',
  ],
};
