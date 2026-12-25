import type { LocalizedGuide } from '../../guides/localized';

/** FR. Marché : France. Sources vérifiées le 21/12/2026. */
export const FR_DEUXIEME_ENTRETIEN: LocalizedGuide = {
  language: 'fr',
  kind: 'blog',
  slug: 'deuxieme-entretien',
  title: 'Deuxième entretien d’embauche : ce qui change',
  description:
    'Deuxième entretien d’embauche avec le manager ou le directeur : est-ce bon signe, comment se préparer, que dire sur le salaire et quelles questions garder.',
  h1: 'Deuxième entretien d’embauche : ce qui change',
  crumb: 'Deuxième entretien',
  eyebrow: 'Entretien',
  lead: 'On ne vous rappelle pas pour réentendre votre parcours. On veut maintenant savoir si vous saurez faire ce travail, avec ces gens.',
  short: {
    text: 'Oui, c’est bon signe : votre profil convient sur le papier. Il reste souvent deux à quatre candidats. Demandez qui vous rencontrerez et combien de temps. Relisez vos notes du premier entretien, préparez un cas concret lié à leurs besoins et votre réponse sur le salaire. Ne changez pas de version entre les deux.',
    table: {
      caption: 'Premier et deuxième entretien',
      head: ['Sujet', 'La première fois', 'La deuxième'],
      rows: [
        ['Interlocuteur', 'RH ou cabinet', 'Manager, direction'],
        ['Questions', 'Parcours, motivation', 'Situations, méthode'],
        ['Salaire', 'Fourchette', 'Montant et composition'],
        ['Vos questions', 'Contrat, étapes', 'Priorités, équipe'],
      ],
    },
  },
  publishedAt: '2026-12-21',
  updatedAt: '2026-12-24',
  primaryAction: {
    label: 'Se préparer avec les exigences de l’offre',
    href: '/signup',
    note: 'Relisez ce que le poste demande et choisissez une preuve pour chaque point.',
    signedIn: true,
  },
  sections: [
    {
      id: 'avant',
      title: 'Avant d’y aller',
      symptom: 'L’invitation tient en une ligne : « jeudi, 14 h, au siège ».',
      blocks: [
        {
          kind: 'example',
          title: 'Demander ce qu’il faut savoir',
          text: 'Bonjour Élodie, merci, jeudi 14 h me convient. Pouvez-vous me dire qui je rencontrerai et s’il y aura une mise en situation ? Je viendrai mieux préparé.',
          why: 'Une question normale, à laquelle on répond presque toujours.',
        },
        {
          kind: 'list',
          ordered: true,
          items: [
            'Relisez vos notes : quel problème est revenu deux fois ?',
            'Cherchez les personnes citées et leur rôle.',
            'Préparez un cas qui ressemble à ce problème.',
            'Relevez ce que vous n’aviez pas su dire la première fois.',
          ],
        },
      ],
    },
    {
      id: 'manager',
      title: 'Avec le futur manager',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Il se demande si vous allez lui faire gagner du temps. Parlez méthode : par quoi vous commencez, à qui vous demandez, comment vous prévenez quand ça dérape.',
        },
        {
          kind: 'example',
          title: '« Que feriez-vous le premier mois ? »',
          text: 'La première semaine, je suivrais les tournées avec deux chauffeurs. Ensuite je regarderais les dix livraisons les plus en retard, pour voir si la cause est l’itinéraire ou le quai. Je vous proposerais une seule modification avant la fin du mois.',
          why: 'Observer, chercher la cause, proposer peu : on s’y projette.',
        },
      ],
      action: {
        label: 'Répéter une mise en situation',
        href: '/signup',
        note: 'L’entraînement avec le coach IA, inclus dans les formules payantes, s’appuie sur l’offre choisie.',
        signedIn: true,
      },
    },
    {
      id: 'directeur',
      title: 'Avec le directeur',
      symptom: 'Vous ne l’avez vu qu’en photo sur le site.',
      blocks: [
        {
          kind: 'paragraph',
          text: 'L’échange est souvent plus court et moins technique. Il vérifie que vous comprenez l’activité et que vous resterez. Préparez une phrase sur l’entreprise qui ne vienne pas de sa page d’accueil : un client, un chantier, un choix qui vous a surpris.',
        },
        {
          kind: 'paragraph',
          text: 'Gardez une question pour lui : « Qu’est-ce qui vous ferait dire dans un an que ce service a progressé ? ».',
        },
      ],
    },
    {
      id: 'salaire',
      title: 'Le salaire revient',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Reprenez la fourchette donnée au premier entretien. Si le poste s’est élargi, dites-le : « Avec l’équipe de quatre personnes, je me situe en haut de la fourchette ». Une hausse sans explication donne l’impression que vous aviez mal lu l’annonce.',
        },
        {
          kind: 'links',
          items: [{ label: 'Préparer cette discussion', href: '/fr/blog/negocier-son-salaire' }],
        },
      ],
    },
    {
      id: 'tests',
      title: 'Tests et cas pratiques',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Vous devez être informé des méthodes d’évaluation avant qu’elles soient utilisées, et les résultats restent confidentiels, selon le Code du travail. Demandez la durée et le but.',
          sourceIds: ['l1221'],
        },
        {
          kind: 'paragraph',
          text: 'Un exercice d’une heure est courant. Un travail complet, utilisable tel quel par l’entreprise, mérite une question sur la rémunération ou une version réduite.',
        },
      ],
    },
  ],
  faq: [
    {
      question: 'Un deuxième entretien veut-il dire que je suis pris ?',
      answer: 'Non. Vous êtes dans la dernière sélection, et l’écart entre candidats est faible.',
    },
    {
      question: 'Faut-il s’habiller autrement ?',
      answer: 'Non, sauf si vous avez vu qu’on s’habille autrement sur place.',
    },
    {
      question: 'Que faire si l’on me repose la même question ?',
      answer:
        'Répondez pareil, en plus court, et ajoutez un détail nouveau. Les interlocuteurs comparent leurs notes.',
    },
    {
      question: 'Combien de temps attendre ensuite ?',
      answer: 'Le délai annoncé, plus deux jours ouvrés. Puis une relance de trois lignes.',
    },
  ],
  sources: [
    {
      id: 'l1221',
      title: 'Code du travail, articles L1221-8 et L1221-9',
      publisher: 'Légifrance',
      url: 'https://www.legifrance.gouv.fr/codes/id/LEGISCTA000006189415',
      date: '2026-12-21',
    },
  ],
  related: ['questions-a-poser-en-entretien', 'mail-de-remerciement', 'negocier-son-salaire'],
  queries: [
    'deuxième entretien d’embauche',
    'deuxième entretien d’embauche bon signe',
    'deuxième entretien d’embauche avec le directeur',
  ],
};
