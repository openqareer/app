import type { LocalizedGuide } from '../../guides/localized';

/** FR. Marché : France. Sources vérifiées le 21/12/2026. */
export const FR_NEGOCIER_SALAIRE: LocalizedGuide = {
  language: 'fr',
  kind: 'blog',
  slug: 'negocier-son-salaire',
  title: 'Négocier son salaire à l’embauche : avant et après l’offre',
  description:
    'Négocier son salaire à l’embauche : le bon moment, l’argument qui porte, un mail prêt à adapter et ce qui se négocie quand le fixe est bloqué.',
  h1: 'Négocier son salaire à l’embauche : avant et après l’offre',
  crumb: 'Négocier son salaire',
  eyebrow: 'Salaire',
  lead: 'La marge est la plus grande entre le moment où l’on vous choisit et celui où vous signez. Elle dure souvent moins d’une semaine.',
  short: {
    text: 'Pendant les entretiens, annoncez une fourchette et parlez du travail. Une fois l’offre reçue, remerciez, demandez l’écrit et prenez un ou deux jours. Revenez avec un chiffre, une raison liée au poste et votre accord si c’est oui. Si le fixe ne bouge pas, négociez une révision datée, des jours de télétravail ou la reprise d’ancienneté.',
    table: {
      caption: 'Ce qui se négocie',
      head: ['Élément', 'À demander'],
      rows: [
        ['Salaire fixe', 'Un montant en brut annuel'],
        ['Part variable', 'Un montant garanti la première année'],
        ['Classification', 'Le coefficient et le minimum associé'],
        ['RTT et télétravail', 'Le nombre de jours, par écrit'],
        ['Révision', 'Une date et des critères'],
      ],
    },
  },
  publishedAt: '2026-12-21',
  updatedAt: '2026-12-21',
  primaryAction: {
    label: 'Garder d’autres pistes ouvertes',
    href: '/signup',
    note: 'On négocie plus tranquillement avec un second entretien prévu. Regardez ce qui vient de paraître.',
    signedIn: true,
  },
  sections: [
    {
      id: 'avant',
      title: 'Avant l’offre : ne pas se fermer la porte',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Au premier échange, une fourchette suffit. Si le recruteur annonce un budget plus bas, ne dites pas non tout de suite : « C’est sous ma fourchette. Parlons du poste, et on verra si on peut se rapprocher. »',
        },
        {
          kind: 'paragraph',
          text: 'Notez tout ce qui dépasse l’annonce : astreintes, équipe à gérer, déplacements. Ce sont vos arguments pour la suite.',
        },
      ],
    },
    {
      id: 'apres',
      title: 'Après l’offre : un chiffre et une raison',
      symptom: 'Ils proposent 36 000 €. Vous espériez 40.',
      blocks: [
        {
          kind: 'example',
          title: 'Mail de négociation',
          text: 'Bonjour Monsieur Vasseur,\nMerci pour votre proposition, le poste me plaît et j’ai envie de le prendre.\nDepuis l’annonce, l’astreinte d’une semaine sur quatre s’est ajoutée. Pour cette raison, je vous propose 39 000 € brut annuel.\nSi c’est possible, je signe cette semaine et j’arrive le 1er février.',
          why: 'L’argument est un fait nouveau que l’employeur a lui-même annoncé.',
        },
        {
          kind: 'paragraph',
          text: 'Restez dans une demande de 5 à 10 % au-dessus de l’offre, sauf si elle est clairement hors marché. Ce repère vient de l’usage, pas d’une règle.',
        },
      ],
    },
    {
      id: 'arguments',
      title: 'Les raisons qui portent',
      blocks: [
        {
          kind: 'list',
          ordered: false,
          items: [
            'Une compétence exigée par l’annonce que vous avez et que d’autres n’ont pas.',
            'Une responsabilité apparue pendant les entretiens.',
            'Trois annonces comparables avec leur salaire.',
            'Le minimum conventionnel de la classification proposée.',
          ],
        },
        {
          kind: 'compare',
          weak: 'J’ai un crédit et deux enfants.',
          strong:
            'Vous cherchez depuis cinq mois quelqu’un qui connaît SAP et la douane. J’ai fait les deux pendant quatre ans.',
        },
      ],
      action: {
        label: 'Appuyer la demande sur vos résultats',
        href: '/signup',
        note: 'Votre profil rassemble les chiffres et les tâches confirmés, prêts à être cités.',
        signedIn: true,
      },
    },
    {
      id: 'bloque',
      title: 'Quand le fixe est bloqué',
      symptom: '« La grille ne nous permet pas d’aller plus haut. »',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Demandez à voir la classification. La convention collective fixe un minimum par niveau, et passer au niveau suivant débloque parfois ce qu’une prime ne débloque pas.',
        },
        {
          kind: 'example',
          title: 'Proposer une étape',
          text: 'Je comprends pour la grille. Pouvons-nous écrire dans le contrat un point de salaire au 1er septembre, avec deux objectifs que nous fixons ensemble en février ?',
          why: 'Le manager peut dire oui sans déroger aujourd’hui.',
        },
        {
          kind: 'paragraph',
          text: 'Une promesse orale de révision se perd avec le premier changement de chef. Il faut une ligne dans le contrat ou dans un mail.',
        },
      ],
    },
    {
      id: 'signer',
      title: 'Avant de signer',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Relisez le montant, l’unité, la durée du travail, le lieu, la période d’essai et la clause de non-concurrence. Ne démissionnez qu’avec un écrit accepté des deux côtés. Une fois une offre acceptée, l’employeur qui se rétracte s’expose aux conséquences d’un licenciement injustifié.',
          sourceIds: ['promesse'],
        },
        {
          kind: 'links',
          items: [
            { label: 'Ce que vaut une promesse d’embauche', href: '/fr/blog/promesse-d-embauche' },
          ],
        },
      ],
    },
  ],
  faq: [
    {
      question: 'Risque-t-on de perdre l’offre ?',
      answer:
        'Une demande polie et motivée est banale. L’ultimatum et les allers-retours répétés sont plus risqués.',
    },
    {
      question: 'Peut-on négocier après avoir accepté ?',
      answer: 'C’est mal pris. Il faut un élément nouveau, comme un horaire changé.',
    },
    {
      question: 'Mon employeur actuel surenchérit. Que faire ?',
      answer:
        'Demandez-vous pourquoi vous cherchiez. L’argent règle rarement un problème d’organisation.',
    },
    {
      question: 'Et dans une petite entreprise ?',
      answer:
        'Le gérant décide seul, donc plus vite. Parlez du coût total et proposez une solution simple.',
    },
  ],
  sources: [
    {
      id: 'promesse',
      title: 'Rédiger une offre ou une promesse de contrat de travail',
      publisher: 'Entreprendre.Service-Public',
      url: 'https://entreprendre.service-public.gouv.fr/vosdroits/F39588',
      date: '2026-12-21',
    },
  ],
  related: ['pretentions-salariales', 'promesse-d-embauche', 'refuser-une-offre-d-emploi'],
  queries: [
    'négocier salaire embauche',
    'negocier salaire entretien d embauche',
    'negocier salaire apres proposition',
    'négocier salaire',
  ],
};
