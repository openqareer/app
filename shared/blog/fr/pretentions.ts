import type { LocalizedGuide } from '../../guides/localized';

/** FR. Marché : France. Sources vérifiées le 21/12/2026. */
export const FR_PRETENTIONS_SALARIALES: LocalizedGuide = {
  language: 'fr',
  kind: 'blog',
  slug: 'pretentions-salariales',
  title: 'Prétentions salariales : fourchette, brut annuel, réponse',
  description:
    'Prétentions salariales : calculer sa fourchette en brut annuel, tenir compte du 13e mois et du variable, et répondre dans un mail ou en entretien.',
  h1: 'Prétentions salariales : fourchette, brut annuel, formule',
  crumb: 'Prétentions salariales',
  eyebrow: 'Salaire',
  lead: 'En France, on parle en brut annuel. Une réponse en net mensuel crée un malentendu de plusieurs milliers d’euros.',
  short: {
    text: 'Donnez une fourchette en brut annuel, avec un bas que vous accepteriez et un haut défendable. Précisez si le 13e mois et la part variable sont compris. Appuyez-vous sur des annonces récentes pour le même poste et la même ville. Si l’on vous demande votre salaire actuel, vous pouvez répondre avec votre fourchette pour ce poste.',
    table: {
      caption: 'Convertir sans se tromper',
      head: ['Ce qu’on vous dit', 'Ce qu’il faut demander'],
      rows: [
        ['2 500 € par mois', 'Brut ou net ? Sur 12 ou 13 mois ?'],
        ['38 K€', 'Fixe seul, ou variable compris ?'],
        ['40 K€ package', 'Quelle part est garantie ?'],
        ['15 € de l’heure', '35 ou 39 heures ?'],
      ],
    },
  },
  publishedAt: '2026-12-21',
  updatedAt: '2026-12-24',
  primaryAction: {
    label: 'Chercher des offres dans votre fourchette',
    href: '/signup',
    note: 'Quand l’annonce donne un salaire, il s’affiche avec elle, et le lien mène à la source.',
    signedIn: true,
  },
  sections: [
    {
      id: 'calcul',
      title: 'Du mensuel au brut annuel',
      symptom: 'Vous connaissez votre net, au centime près.',
      blocks: [
        {
          kind: 'example',
          title: 'Une infirmière coordinatrice à 2 650 € brut sur 13 mois',
          text: '2 650 × 13 = 34 450 € brut par an.\nUne offre à 2 800 € sur 12 mois fait 33 600 €.\nL’offre paraît meilleure chaque mois et rapporte 850 € de moins par an.',
          why: 'Comparez toujours des années entières.',
        },
        {
          kind: 'paragraph',
          text: 'Pour passer du net au brut, prenez votre bulletin de paie : les deux montants y figurent. Le rapport varie selon le statut, cadre ou non, et selon la mutuelle.',
        },
      ],
    },
    {
      id: 'fourchette',
      title: 'Construire la fourchette',
      blocks: [
        {
          kind: 'list',
          ordered: true,
          items: [
            'Relevez dix annonces du même poste, dans la même zone, avec un salaire affiché.',
            'Écartez les deux extrêmes.',
            'Placez-vous selon votre expérience et ce que l’annonce exige.',
            'Vérifiez le minimum de la convention collective.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'Gardez un écart d’environ 10 % entre le bas et le haut. Avec « entre 35 et 50 K€ », l’employeur entend 35.',
        },
      ],
    },
    {
      id: 'repondre',
      title: 'Répondre par écrit et à l’oral',
      blocks: [
        {
          kind: 'example',
          title: 'Dans un mail',
          text: 'Mes prétentions se situent entre 34 et 37 K€ brut annuel, 13e mois compris, selon la part de déplacements.',
          why: 'Une ligne, une unité, une condition.',
        },
        {
          kind: 'example',
          title: 'En entretien',
          text: 'J’ai regardé les postes de chargée de paie à Rennes. Je me situe entre 32 et 35 K€. Est-ce cohérent avec votre budget ?',
          why: 'La question oblige l’autre à dévoiler un repère.',
        },
      ],
      action: {
        label: 'Préparer cette réponse avant l’entretien',
        href: '/signup',
        note: 'L’entraînement avec le coach IA, inclus dans les formules payantes, reprend l’offre de votre choix.',
        signedIn: true,
      },
    },
    {
      id: 'actuel',
      title: '« Combien gagnez-vous aujourd’hui ? »',
      symptom: 'La question arrive avant même la présentation du poste.',
      blocks: [
        {
          kind: 'paragraph',
          text: 'La directive européenne sur la transparence des rémunérations prévoit d’interdire à l’employeur de demander l’historique de rémunération. Le projet de loi français qui la transpose, déposé au Sénat en septembre 2026, n’était pas adopté à la mi-décembre. En attendant, vous pouvez dire : « Je préfère parler de ce poste. Je vise 33 à 36 K€. »',
          sourceIds: ['senat'],
        },
        {
          kind: 'paragraph',
          text: 'Si vous donnez un chiffre, donnez le vrai. Un bulletin de paie peut être demandé plus tard, et un écart fait mauvais effet.',
        },
        {
          kind: 'links',
          items: [
            {
              label: 'Ce que la transparence salariale va changer',
              href: '/fr/blog/transparence-salariale',
            },
          ],
        },
      ],
    },
    {
      id: 'autres',
      title: 'Le salaire n’est pas tout',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Renseignez-vous sur la mutuelle, les titres-restaurant, le nombre de jours de RTT, le télétravail et la prise en charge des transports. Dix jours de RTT valent deux semaines de vacances en plus. Mettez-les dans la comparaison avant de dire non à 1 000 €.',
        },
      ],
    },
  ],
  faq: [
    {
      question: 'Faut-il répondre si le champ est obligatoire ?',
      answer:
        'Oui, avec le milieu de votre fourchette. Si le site n’accepte qu’un nombre, précisez le reste dans la lettre.',
    },
    {
      question: 'Et pour un premier emploi ?',
      answer:
        'Regardez les annonces pour débutants et la grille de la branche. La marge est mince, mais elle existe.',
    },
    {
      question: 'Net ou brut ?',
      answer:
        'Brut annuel, sauf si l’employeur parle autrement. Répétez l’unité dans votre réponse.',
    },
    {
      question: 'Puis-je changer d’avis après l’entretien ?',
      answer: 'Oui, si le poste se révèle plus large que l’annonce. Expliquez ce qui a changé.',
    },
  ],
  sources: [
    {
      id: 'senat',
      title: 'Projet de loi n° 944 sur la transparence des rémunérations',
      publisher: 'Sénat',
      url: 'https://www.senat.fr/dossier-legislatif/pjl25-944.html',
      date: '2026-12-21',
    },
  ],
  related: ['negocier-son-salaire', 'transparence-salariale', 'questions-a-poser-en-entretien'],
  queries: [
    'prétentions salariales',
    'prétentions salariales brut annuel',
    'prétentions salariales réponse',
    'prétentions salariales en net mensuel',
  ],
};
