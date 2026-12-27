import type { LocalizedGuide } from '../../guides/localized';

/** FR. Marché : France. Sources vérifiées le 21/12/2026. */
export const FR_PROMESSE_EMBAUCHE: LocalizedGuide = {
  language: 'fr',
  kind: 'blog',
  slug: 'promesse-d-embauche',
  title: 'Promesse d’embauche : ce qu’elle vaut avant le contrat',
  description:
    'Promesse d’embauche ou offre de contrat : la différence depuis 2017, les mentions à vérifier, le mail qui compte et quand on peut démissionner.',
  h1: 'Promesse d’embauche : ce qu’elle vaut avant le contrat',
  crumb: 'Promesse d’embauche',
  eyebrow: 'Contrat',
  lead: '« C’est bon pour nous, on vous envoie les papiers. » Entre cette phrase et un écrit complet, il y a toute la distance qui sépare un espoir d’un engagement.',
  short: {
    text: 'On appelle « promesse d’embauche » deux documents différents. L’offre de contrat propose un poste et n’engage pleinement l’employeur qu’une fois acceptée. La promesse unilatérale vaut déjà contrat : il ne manque que votre accord. Dans les deux cas, il faut un écrit avec le poste, le salaire et la date de début. Ne démissionnez pas avant.',
    table: {
      caption: 'Offre ou promesse unilatérale',
      head: ['Question', 'Offre de contrat', 'Promesse unilatérale'],
      rows: [
        [
          'L’employeur peut-il se retirer ?',
          'Oui, tant que vous n’avez pas accepté ; si vous l’aviez reçue, des dommages et intérêts sont possibles',
          'Non',
        ],
        [
          'S’il se retire après votre accord ?',
          'Licenciement injustifié',
          'Licenciement injustifié',
        ],
        ['Et vous ?', 'Libre avant d’accepter', 'Libre avant d’accepter'],
      ],
    },
  },
  publishedAt: '2026-12-21',
  updatedAt: '2026-12-24',
  primaryAction: {
    label: 'Suivre une candidature jusqu’à la signature',
    href: '/signup',
    note: 'Notez la date de l’écrit, le délai de réponse et le jour de prise de poste.',
    signedIn: true,
  },
  sections: [
    {
      id: 'difference',
      title: 'La différence, avec un exemple',
      symptom: 'Le mail dit « nous sommes heureux de vous proposer le poste ».',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Une boulangerie écrit : « Nous vous proposons le poste de vendeuse, 1 950 € brut, à partir du 3 mars. Dites-nous d’ici vendredi si cela vous convient. » C’est une offre. Si vous répondez oui, le contrat est formé.',
        },
        {
          kind: 'paragraph',
          text: 'Une autre écrit : « Nous nous engageons à vous embaucher comme vendeuse au 3 mars, à 1 950 € brut. Vous avez jusqu’à vendredi pour vous décider. » C’est plutôt une promesse unilatérale. L’employeur ne peut plus se retirer pendant ce délai.',
        },
        {
          kind: 'paragraph',
          text: 'Cette distinction vient d’une décision de la Cour de cassation du 21 septembre 2017. En cas de litige, le juge regarde l’intention réelle, pas seulement le titre du document.',
          sourceIds: ['prom', 'cass'],
        },
      ],
    },
    {
      id: 'contenu',
      title: 'Ce que l’écrit doit contenir',
      blocks: [
        {
          kind: 'checklist',
          title: 'À vérifier avant de répondre oui',
          items: [
            'L’intitulé du poste et la classification.',
            'La rémunération brute, avec l’unité et le nombre de mois.',
            'La date de début et le lieu.',
            'La durée du travail et le type de contrat.',
            'Le délai pour répondre.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'S’il manque un élément, demandez-le dans la réponse. Un simple mail compte comme écrit.',
        },
        {
          kind: 'example',
          title: 'Demander l’écrit complet',
          text: 'Bonjour Madame Lopez, merci pour votre appel, c’est une très bonne nouvelle. Pour prévenir mon employeur, pouvez-vous m’envoyer un mail avec l’intitulé, le salaire brut annuel, la date de début et la durée de l’essai ? Je vous réponds dans la journée.',
          why: 'Une demande que tout service RH reçoit plusieurs fois par mois.',
        },
      ],
    },
    {
      id: 'demission',
      title: 'Quand démissionner',
      symptom: 'Votre préavis est de trois mois et le nouveau poste commence dans trois mois.',
      blocks: [
        {
          kind: 'list',
          ordered: true,
          items: [
            'Recevez l’écrit et relisez-le.',
            'Acceptez par écrit et gardez les deux messages.',
            'Vérifiez votre préavis dans la convention collective.',
            'Remettez votre démission.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'Dans cet ordre, même si l’on vous presse. Une démission ne se reprend pas sans l’accord de l’employeur.',
        },
        {
          kind: 'links',
          items: [{ label: 'Écrire la lettre', href: '/fr/blog/lettre-de-demission' }],
        },
      ],
    },
    {
      id: 'retrait',
      title: 'Si l’employeur se rétracte',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Une fois l’offre acceptée ou la promesse reçue, son retrait est traité comme un licenciement sans cause réelle et sérieuse. Rassemblez les mails, les dates et ce que vous avez perdu, par exemple un poste quitté. Si une offre est retirée avant votre acceptation, vous pouvez seulement demander des dommages et intérêts, à condition de prouver un préjudice. Un avocat, un syndicat ou un point-justice peut vous dire s’il faut saisir le conseil de prud’hommes.',
        },
      ],
      action: {
        label: 'Garder d’autres candidatures actives',
        href: '/signup',
        note: 'Jusqu’à la signature, laissez vos autres pistes ouvertes et prévenez-les ensuite.',
        signedIn: true,
      },
    },
    {
      id: 'vous',
      title: 'Et si vous changez d’avis',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Avant d’accepter, vous êtes libre. Après, l’entreprise peut réclamer des dommages et intérêts si elle a subi un préjudice. Prévenez tout de suite et par écrit.',
        },
      ],
    },
  ],
  faq: [
    {
      question: 'Un accord oral vaut-il quelque chose ?',
      answer:
        'Il peut compter, mais il faut le prouver. Demandez une confirmation par mail le jour même.',
    },
    {
      question: 'La promesse remplace-t-elle le contrat ?',
      answer: 'Non. Elle comporte l’essentiel, et le contrat vient ensuite préciser le reste.',
    },
    {
      question: 'L’employeur est-il obligé d’en donner une ?',
      answer:
        'Non. Beaucoup envoient directement le contrat. Vous pouvez la demander si la prise de poste est lointaine.',
    },
    {
      question: 'Peut-on négocier après l’avoir reçue ?',
      answer:
        'Oui, avant de l’accepter. Si vous proposez d’autres conditions, attendez un nouvel écrit.',
    },
  ],
  sources: [
    {
      id: 'prom',
      title: 'Rédiger une offre ou une promesse de contrat de travail',
      publisher: 'Entreprendre.Service-Public',
      url: 'https://entreprendre.service-public.gouv.fr/vosdroits/F39588',
      date: '2026-12-21',
    },
    {
      id: 'cass',
      title: 'Chambre sociale, 21 septembre 2017, n° 16-20.103',
      publisher: 'Légifrance',
      url: 'https://www.legifrance.gouv.fr/juri/id/JURITEXT000035616989/',
      date: '2026-12-21',
    },
  ],
  related: ['lettre-de-demission', 'refuser-une-offre-d-emploi', 'fin-de-periode-d-essai'],
  queries: [
    'promesse d’embauche',
    'promesse d’embauche ou contrat de travail',
    'promesse d’embauche valeur',
    'promesse d’embauche mail',
  ],
};
