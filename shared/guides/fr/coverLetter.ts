import type { LocalizedGuide } from '../localized';

export const FR_GUIDE_LETTRE: LocalizedGuide = {
  language: 'fr',
  kind: 'guides',
  slug: 'lettre-de-motivation',
  title: 'Lettre de motivation : structure, exemples et erreurs',
  description:
    'Rédiger une lettre de motivation précise : quatre paragraphes, exemples avant et après, cas du changement de métier et version courte par e-mail.',
  h1: 'Lettre de motivation : quatre paragraphes qui parlent du poste',
  crumb: 'Lettre de motivation',
  eyebrow: 'Candidature',
  lead: 'Une lettre utile ne répète pas le CV. Elle relie un fait de votre parcours à un besoin de l’employeur, en quelques phrases nettes.',
  short: {
    text: 'Quatre paragraphes suffisent : le poste et votre atout principal, une situation que vous avez traitée, la raison de votre intérêt pour cette entreprise, puis la suite proposée. Tenez sur une page au plus. Par e-mail ou dans un formulaire, une version de quelques phrases convient souvent mieux.',
  },
  publishedAt: '2026-12-30',
  updatedAt: '2026-12-30',
  primaryAction: {
    label: 'Préparer une lettre pour votre offre',
    href: '/signup',
    note: 'La lettre part de l’annonce et de votre expérience confirmée. Vous la relisez avant de l’envoyer.',
    signedIn: true,
  },
  sections: [
    {
      id: 'structure',
      title: 'La structure en quatre paragraphes',
      symptom: 'Vous restez bloqué après « Madame, Monsieur ».',
      blocks: [
        {
          kind: 'list',
          ordered: true,
          items: [
            'Vous : le poste visé et ce que vous apportez de plus pertinent.',
            'La preuve : un contexte, votre action, ce qui a changé.',
            'L’entreprise : un élément précis qui ne vaut que pour elle.',
            'La suite : votre disponibilité et la proposition d’un échange.',
          ],
        },
        {
          kind: 'compare',
          weak: 'Dynamique et motivé, je souhaite intégrer votre prestigieuse entreprise.',
          strong:
            'Responsable d’exploitation sur deux sites logistiques, je candidate au poste ouvert à Lyon, où vous regroupez vos entrepôts.',
        },
      ],
    },
    {
      id: 'entreprise',
      title: 'Parler de l’entreprise sans flatterie',
      symptom: 'Votre paragraphe pourrait partir chez n’importe quel employeur.',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Cherchez un fait récent : un site ouvert, une offre lancée, une réorganisation annoncée, une difficulté que décrit l’annonce. Dites ensuite ce que vous avez déjà fait dans une situation proche.',
        },
        {
          kind: 'paragraph',
          text: 'Si vous changez de métier ou de secteur, expliquez-le en une phrase, puis montrez la compétence qui se transporte.',
        },
        {
          kind: 'links',
          items: [
            { label: 'Reconversion à 40 ans', href: '/fr/blog/reconversion-a-40-ans' },
            { label: 'Candidature spontanée', href: '/fr/blog/candidature-spontanee' },
          ],
        },
      ],
    },
    {
      id: 'format',
      title: 'Lettre jointe, e-mail ou formulaire',
      blocks: [
        {
          kind: 'table',
          caption: 'Quelle longueur selon le canal',
          head: ['Canal', 'Forme'],
          rows: [
            ['Lettre demandée par l’offre', 'Une page, en PDF'],
            ['Candidature par e-mail', 'Quelques phrases dans le message'],
            ['Champ facultatif d’un formulaire', 'Deux phrases sur votre atout principal'],
          ],
        },
        {
          kind: 'links',
          items: [
            {
              label: 'La lettre est-elle obligatoire ?',
              href: '/fr/blog/lettre-de-motivation-obligatoire',
            },
          ],
        },
      ],
      action: {
        label: 'Rédiger à partir de l’annonce',
        href: '/signup',
        note: 'Vos faits restent les mêmes, l’ordre et les mots suivent l’annonce.',
        signedIn: true,
      },
    },
    {
      id: 'relecture',
      title: 'Relire avant d’envoyer',
      blocks: [
        {
          kind: 'checklist',
          title: 'Cinq points à contrôler',
          items: [
            'Le nom de l’entreprise et l’intitulé du poste sont exacts.',
            'La première phrase dit quelque chose de vous.',
            'Au moins un fait ne figure pas tel quel dans le CV.',
            'Aucune formule que vous ne diriez pas à voix haute.',
            'La suite proposée est claire.',
          ],
        },
      ],
    },
  ],
  faq: [
    {
      question: 'Comment commencer sa lettre de motivation ?',
      answer: 'Par le poste visé et votre atout le plus proche du besoin, sans préambule.',
    },
    {
      question: 'Quelle formule de politesse choisir ?',
      answer:
        'Une formule courte : « Je vous prie d’agréer, Madame, Monsieur, mes salutations distinguées. » Dans un e-mail, « Cordialement » suffit.',
    },
    {
      question: 'Peut-on utiliser l’IA pour l’écrire ?',
      answer:
        'Oui pour un premier jet. Vérifiez chaque fait et remplacez les phrases générales par les vôtres.',
    },
    {
      question: 'Quand relancer sans réponse ?',
      answer:
        'À la date annoncée par l’employeur, sinon après une à deux semaines, avec un message court.',
    },
  ],
  sources: [],
  related: [
    'lettre-de-motivation-obligatoire',
    'candidature-spontanee',
    'relance-candidature-sans-reponse',
  ],
  queries: ['lettre de motivation', 'lettre de motivation exemple'],
};
