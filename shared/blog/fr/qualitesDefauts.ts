import type { LocalizedGuide } from '../../guides/localized';

/** FR. Marché : France. Sources vérifiées le 21/12/2026. */
export const FR_QUALITES_DEFAUTS: LocalizedGuide = {
  language: 'fr',
  kind: 'blog',
  slug: 'qualites-et-defauts-en-entretien',
  title: 'Qualités et défauts en entretien : répondre par des faits',
  description:
    'Qualités et défauts en entretien d’embauche : en choisir deux ou trois, les prouver, avouer un vrai défaut sans se nuire et éviter le « perfectionniste ».',
  h1: 'Qualités et défauts en entretien : répondre par des faits',
  crumb: 'Qualités et défauts',
  eyebrow: 'Entretien',
  lead: 'La question paraît scolaire. Elle sert surtout à voir si vous vous connaissez et si vous pouvez parler d’une limite sans vous effondrer ni tricher.',
  short: {
    text: 'Prenez deux qualités utiles au poste et racontez pour chacune une scène de travail. Pour le défaut, choisissez-en un vrai, sans danger pour ce métier. Dites ce qu’il a provoqué et ce que vous avez changé. Tenez en deux minutes. « Perfectionniste » et « trop gentil » ne trompent plus personne.',
    table: {
      caption: 'Un défaut possible selon le métier',
      head: ['Métier', 'Acceptable', 'À éviter'],
      rows: [
        ['Comptable', 'Peu à l’aise en public', 'Inattentif'],
        ['Vendeur', 'Prise de notes désordonnée', 'Impatient avec les clients'],
        ['Infirmière', 'Du mal à dire non aux échanges de garde', 'Oublis'],
        ['Développeur', 'Documentation écrite trop tard', 'Refus de la critique'],
      ],
    },
  },
  publishedAt: '2026-12-21',
  updatedAt: '2026-12-24',
  primaryAction: {
    label: 'S’exercer sur l’offre que vous visez',
    href: '/signup',
    note: 'L’entraînement avec le coach IA, inclus dans les formules payantes, pose cette question parmi d’autres.',
    signedIn: true,
  },
  sections: [
    {
      id: 'qualites',
      title: 'Une qualité, une scène',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Le mot seul ne vaut rien. « Organisée » devient crédible quand on voit le tableau sur le mur.',
        },
        {
          kind: 'example',
          title: 'Organisée, version racontée',
          text: 'À la crèche, trois enfants avaient des allergies différentes. J’ai collé une fiche couleur sur chaque plateau. En deux ans, aucune erreur, et la crèche voisine a repris les fiches.',
          why: 'La qualité n’est même plus nommée, on l’a comprise.',
        },
        {
          kind: 'paragraph',
          text: 'Pour trouver les vôtres, relisez l’annonce et soulignez deux exigences. Puis demandez-vous quand vous les avez montrées la dernière fois.',
        },
      ],
    },
    {
      id: 'defaut',
      title: 'Le défaut en trois temps',
      symptom: 'Vous préparez « je suis trop investi ».',
      blocks: [
        {
          kind: 'list',
          ordered: true,
          items: [
            'Nommez-le simplement.',
            'Racontez une fois où il a coûté du temps ou créé une gêne.',
            'Dites votre parade, et depuis quand elle fonctionne.',
          ],
        },
        {
          kind: 'example',
          title: 'Un défaut assumé',
          text: 'Je réponds trop vite aux mails. Au printemps, j’ai promis une livraison sans vérifier le stock et j’ai dû rappeler le client. Maintenant, tout ce qui contient une date attend que j’aie ouvert le planning.',
          why: 'L’erreur est petite, réelle, et la parade est vérifiable.',
        },
      ],
    },
    {
      id: 'pieges',
      title: 'Trois pièges classiques',
      blocks: [
        {
          kind: 'compare',
          weak: 'Mon défaut, c’est que je ne sais pas m’arrêter de travailler.',
          strong:
            'J’ai du mal à déléguer. Depuis janvier, je confie la commande du lundi à l’apprentie et je relis seulement le total.',
        },
        {
          kind: 'paragraph',
          text: 'Autre piège : la liste. Cinq qualités d’affilée donnent l’impression d’une récitation. Et ne parlez pas de vie privée. Une maladie, une grossesse ou une situation familiale ne sont pas des défauts et n’ont pas à entrer dans la réponse.',
        },
        {
          kind: 'paragraph',
          text: 'Les questions doivent servir à apprécier votre capacité à occuper l’emploi, selon le Code du travail. Vous pouvez donc ramener la discussion au poste.',
          sourceIds: ['l1221'],
        },
      ],
    },
    {
      id: 'variantes',
      title: 'Les autres façons de le demander',
      symptom: '« Que dirait votre ancien manager ? »',
      blocks: [
        {
          kind: 'list',
          ordered: false,
          items: [
            '« Sur quoi voulez-vous progresser ? » : le même défaut, présenté côté parade.',
            '« Quel reproche vous fait-on ? » : un reproche entendu, avec ce que vous en avez fait.',
            '« Donnez-moi trois qualités » : deux suffisent, puis proposez un exemple.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'Si l’on évoque votre ancien responsable, ne lui prêtez pas de mots. On peut l’appeler.',
        },
      ],
      action: {
        label: 'Retrouver des exemples dans votre parcours',
        href: '/signup',
        note: 'Les résultats que vous avez confirmés servent de réserve pour ces réponses.',
        signedIn: true,
      },
    },
    {
      id: 'ton',
      title: 'Le ton compte',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Vouvoyez, même si l’on vous tutoie au début, puis suivez l’usage de la maison. Regardez la personne en parlant du défaut. Un sourire bref aide, une excuse non.',
        },
        {
          kind: 'links',
          items: [
            {
              label: 'Répondre à « parlez-moi de vous »',
              href: '/fr/blog/parlez-moi-de-vous-entretien',
            },
          ],
        },
      ],
    },
  ],
  faq: [
    {
      question: 'Puis-je dire que je n’ai pas de défaut ?',
      answer: 'Non. On entendra « je ne me connais pas » ou « je cache quelque chose ».',
    },
    {
      question: 'Le stress est-il un bon défaut ?',
      answer:
        'Seulement avec un fait. « Je parle trop vite devant un groupe, alors j’imprime mes trois points » tient debout.',
    },
    {
      question: 'Faut-il citer le même défaut partout ?',
      answer: 'Oui, s’il n’est jamais au cœur du poste. Vous le raconterez mieux.',
    },
    {
      question: 'Et si l’on me coince avec une autre faiblesse ?',
      answer:
        'Prenez cinq secondes. Par exemple : « Je n’ai jamais géré de budget, j’ai suivi des dépenses de 30 000 €. »',
    },
  ],
  sources: [
    {
      id: 'l1221',
      title: 'Code du travail, articles L1221-6 à L1221-9 : recrutement',
      publisher: 'Légifrance',
      url: 'https://www.legifrance.gouv.fr/codes/id/LEGISCTA000006189415',
      date: '2026-12-21',
    },
  ],
  related: ['parlez-moi-de-vous-entretien', 'questions-a-poser-en-entretien', 'deuxieme-entretien'],
  queries: [
    'qualités et défauts entretien',
    'qualités et défauts entretien d’embauche',
    'défauts entretien d’embauche',
  ],
};
