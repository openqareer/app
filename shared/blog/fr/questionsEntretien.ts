import type { LocalizedGuide } from '../../guides/localized';

/** FR. Marché : France. Sources vérifiées le 21/12/2026. */
export const FR_QUESTIONS_ENTRETIEN: LocalizedGuide = {
  language: 'fr',
  kind: 'blog',
  slug: 'questions-a-poser-en-entretien',
  title: 'Questions à poser en entretien avant de dire oui',
  description:
    'Questions à poser en entretien d’embauche au manager et aux RH : charge de travail, télétravail, convention collective, essai, et comment lire les réponses.',
  h1: 'Questions à poser en entretien avant de dire oui',
  crumb: 'Questions à poser',
  eyebrow: 'Entretien',
  lead: '« Avez-vous des questions ? » arrive à la fin, quand tout le monde est fatigué. C’est pourtant le moment où vous apprenez si le poste vous convient.',
  short: {
    text: 'Préparez six questions et posez-en trois. Au manager : ce qui doit avancer dans les six premiers mois, pourquoi le poste est ouvert, comment on travaille au quotidien. Aux RH : convention collective, classification, télétravail, essai, calendrier. Écoutez les hésitations autant que les réponses, et notez tout en sortant.',
    table: {
      caption: 'La bonne question à la bonne personne',
      head: ['Interlocuteur', 'Demandez-lui'],
      rows: [
        ['Cabinet ou RH au téléphone', 'Fourchette, contrat, étapes'],
        ['Manager', 'Priorités, équipe, critères de réussite'],
        ['Futur collègue', 'Horaires réels, outils, ambiance'],
        ['Direction', 'Projets, stabilité, clients'],
      ],
    },
  },
  publishedAt: '2026-12-21',
  updatedAt: '2026-12-24',
  primaryAction: {
    label: 'Repérer ce que l’annonce ne dit pas',
    href: '/signup',
    note: 'Salaire, lieu, contrat : la lecture de l’offre fait ressortir les blancs à combler.',
    signedIn: true,
  },
  sections: [
    {
      id: 'manager',
      title: 'Au manager',
      blocks: [
        {
          kind: 'list',
          ordered: false,
          items: [
            '« Dans six mois, à quoi verrez-vous que vous avez choisi la bonne personne ? »',
            '« Que faisait la personne précédente, et où est-elle maintenant ? »',
            '« Quelle tâche prend plus de temps qu’on ne l’imagine ? »',
            '« Comment se passe une semaine chargée ? »',
          ],
        },
        {
          kind: 'paragraph',
          text: 'La deuxième est la plus instructive. « Elle a été promue » et « on a eu trois personnes en deux ans » ne racontent pas la même histoire.',
        },
      ],
    },
    {
      id: 'rh',
      title: 'Aux RH',
      symptom: 'Vous avez appris le forfait jours le jour de la signature.',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Demandez la convention collective et la classification proposée. Avec les deux, vous pouvez vérifier le minimum salarial, la durée du préavis et les congés supplémentaires.',
        },
        {
          kind: 'paragraph',
          text: 'Pour l’essai, la loi fixe un maximum pour un CDI : deux mois pour un ouvrier ou un employé, trois pour un agent de maîtrise ou un technicien, quatre pour un cadre. Un renouvellement est possible une fois, seulement si un accord de branche étendu et le contrat le prévoient et si vous l’acceptez.',
          sourceIds: ['essai'],
        },
        {
          kind: 'paragraph',
          text: 'Demandez aussi : « L’essai est-il renouvelable, et dans quel cas l’avez-vous fait récemment ? »',
        },
      ],
    },
    {
      id: 'teletravail',
      title: 'Télétravail : faire préciser',
      blocks: [
        {
          kind: 'table',
          caption: 'Une réponse floue, une relance',
          head: ['On vous dit', 'Demandez'],
          rows: [
            ['Deux jours par semaine', 'Fixes ou au choix ? Dès le premier jour ?'],
            ['C’est souple', 'Combien de jours l’équipe a-t-elle pris le mois dernier ?'],
            ['Après l’essai', 'Est-ce écrit quelque part ?'],
          ],
        },
      ],
      action: {
        label: 'Comparer vos entretiens en cours',
        href: '/signup',
        note: 'Notez les réponses par entreprise, avec la date et la prochaine étape.',
        signedIn: true,
      },
    },
    {
      id: 'lire',
      title: 'Lire les réponses',
      symptom: '« Ici, on ne compte pas ses heures. »',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Une réponse vague mérite une seconde question, posée calmement. Si elle reste vague, posez-la à un futur collègue. Le désaccord entre deux personnes vous en apprend plus que leurs réponses.',
        },
        {
          kind: 'example',
          title: 'Demander à voir l’équipe',
          text: 'Serait-il possible d’échanger un quart d’heure avec quelqu’un de l’équipe avant la suite ? J’aimerais comprendre comment se passe le relais du matin.',
          why: 'Un refus net est aussi une information.',
        },
      ],
    },
    {
      id: 'eviter',
      title: 'Ce qu’il vaut mieux garder pour plus tard',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Au premier échange, évitez les questions dont la réponse est sur le site. Congés et avantages viennent quand l’intérêt est réciproque. Pour le salaire, si personne n’en parle avant la fin de l’échange avec les RH, faites-le.',
        },
        {
          kind: 'paragraph',
          text: 'Terminez par le calendrier : « Quand puis-je espérer un retour ? ». Vous saurez quand relancer.',
        },
        {
          kind: 'links',
          items: [
            {
              label: 'Quand et comment relancer',
              href: '/fr/blog/relance-candidature-sans-reponse',
            },
          ],
        },
      ],
    },
  ],
  faq: [
    {
      question: 'Combien de questions poser ?',
      answer:
        'Trois, en gardant un œil sur l’heure. Mieux vaut une vraie discussion que six réponses éclair.',
    },
    {
      question: 'Puis-je les lire sur une feuille ?',
      answer: 'Oui. Un carnet montre que vous avez préparé.',
    },
    {
      question: 'Et si tout a déjà été dit ?',
      answer:
        'Revenez sur un point : « Vous parliez du déménagement en mai. Qu’est-ce que cela change pour ce poste ? »',
    },
    {
      question: 'Peut-on demander pourquoi je serais refusé ?',
      answer:
        'Oui : « Y a-t-il un point de mon parcours qui vous fait hésiter ? ». Vous pourrez y répondre sur place.',
    },
  ],
  sources: [
    {
      id: 'essai',
      title: 'Période d’essai d’un salarié',
      publisher: 'Service Public',
      url: 'https://www.service-public.gouv.fr/particuliers/vosdroits/F1643',
      date: '2026-12-21',
    },
  ],
  related: ['deuxieme-entretien', 'fin-de-periode-d-essai', 'qualites-et-defauts-en-entretien'],
  queries: [
    'questions à poser entretien d’embauche',
    'questions à poser entretien',
    'entretien d’embauche questions à poser',
  ],
};
