import type { LocalizedGuide } from '../../guides/localized';

/** FR. Marché : France. Sources vérifiées le 21/12/2026. */
export const FR_ARNAQUE: LocalizedGuide = {
  language: 'fr',
  kind: 'blog',
  slug: 'arnaque-offre-d-emploi',
  title: 'Fausse offre d’emploi : vérifier avant d’envoyer ses papiers',
  description:
    'Arnaque à l’offre d’emploi : six signes d’alerte, la vérification en cinq minutes, les papiers à ne pas envoyer et les démarches si c’est trop tard.',
  h1: 'Fausse offre d’emploi : vérifier avant d’envoyer ses papiers',
  crumb: 'Arnaques',
  eyebrow: 'Sécurité',
  lead: 'Le faux recruteur est poli, rapide et enthousiaste. Il embauche sans vous avoir vu, et c’est justement le problème.',
  short: {
    text: 'Un employeur ne demande ni argent, ni avance de matériel, ni passage de fonds par votre compte. Vérifiez l’entreprise dans un annuaire officiel, puis appelez le numéro trouvé ailleurs que dans l’annonce. N’envoyez ni RIB ni pièce d’identité avant une vraie rencontre et un contrat. Si vous avez payé, appelez votre banque tout de suite.',
    table: {
      caption: 'Les détails qui doivent alerter',
      head: ['Détail', 'Suspect'],
      rows: [
        ['Adresse mail', 'Gratuite, ou nom de domaine presque identique'],
        ['Entretien', 'Uniquement par messagerie, en dix minutes'],
        ['Salaire', 'Très élevé pour une tâche vague'],
        ['Demande', 'Coupons, virement, achat de matériel'],
      ],
    },
  },
  publishedAt: '2026-12-21',
  updatedAt: '2026-12-24',
  primaryAction: {
    label: 'Chercher des offres avec un lien vers la source',
    href: '/signup',
    note: 'Chaque annonce renvoie à la page où elle a été publiée. Contrôlez-y l’employeur.',
    signedIn: true,
  },
  sections: [
    {
      id: 'verifier',
      title: 'Vérifier en cinq minutes',
      symptom: 'Une recruteuse vous propose 2 900 € par mois sur WhatsApp.',
      blocks: [
        {
          kind: 'list',
          ordered: true,
          items: [
            'Cherchez l’entreprise dans l’Annuaire des entreprises, avec son numéro Siret.',
            'Ouvrez son site en tapant l’adresse vous-même.',
            'Regardez si l’offre figure sur sa page de recrutement.',
            'Appelez le standard et demandez la personne qui vous écrit.',
            'Collez une phrase de l’annonce dans un moteur de recherche.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'Un vrai recruteur ne s’agace pas d’une vérification. S’il insiste pour rester sur la messagerie, vous avez votre réponse.',
        },
      ],
    },
    {
      id: 'scenarios',
      title: 'Quatre scénarios fréquents',
      blocks: [
        {
          kind: 'list',
          ordered: false,
          items: [
            'Le chèque ou le virement « pour acheter votre ordinateur ». Il est rejeté après que vous avez dépensé l’argent.',
            'Les tâches rémunérées : mettre des avis, liker des vidéos. On vous paie 20 €, puis on vous demande d’avancer 200.',
            'Le compte à ouvrir « pour la paie ». Il sert ensuite à un crédit à votre nom.',
            'Les colis à réexpédier de chez vous. La marchandise est volée ou payée avec des cartes volées.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'Dans tous ces cas, Cybermalveillance.gouv.fr, le service public d’aide aux victimes, conseille de ne verser aucune somme à un employeur potentiel.',
          sourceIds: ['cyber'],
        },
      ],
    },
    {
      id: 'papiers',
      title: 'Quels papiers, à quel moment',
      blocks: [
        {
          kind: 'table',
          caption: 'Le bon ordre',
          head: ['Étape', 'Ce que l’on peut vous demander'],
          rows: [
            ['Candidature', 'CV, lettre, adresse mail'],
            ['Entretien', 'Diplômes, références, portfolio'],
            ['Embauche confirmée', 'Pièce d’identité, numéro de sécurité sociale, RIB'],
          ],
        },
        {
          kind: 'paragraph',
          text: 'Si vous transmettez une copie de pièce d’identité, barrez-la avec la date, le nom de l’entreprise et « pour embauche uniquement ». La copie devient plus difficile à réutiliser.',
        },
      ],
      action: {
        label: 'Suivre vos candidatures au même endroit',
        href: '/signup',
        note: 'Quand un inconnu vous écrit, vous vérifiez vite si vous aviez postulé.',
        signedIn: true,
      },
    },
    {
      id: 'victime',
      title: 'Si vous avez déjà répondu',
      symptom: 'Vous avez envoyé votre carte d’identité hier soir.',
      blocks: [
        {
          kind: 'list',
          ordered: true,
          items: [
            'Coupez le contact et gardez les messages, sans rien effacer.',
            'Si de l’argent ou un RIB est en jeu, appelez la banque.',
            'Portez plainte, au commissariat ou à la gendarmerie.',
            'Signalez l’annonce au site et à la plateforme Pharos.',
            'Prévenez l’entreprise dont le nom a été utilisé.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'Le numéro gratuit Info Escroqueries, 0 805 805 817, conseille les victimes en semaine de 9 h à 18 h 30.',
          sourceIds: ['cyber'],
        },
      ],
    },
    {
      id: 'apres',
      title: 'Les semaines suivantes',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Surveillez vos relevés et le courrier. Une lettre d’une société de crédit que vous ne connaissez pas est un signal d’alerte. Avec le récépissé de la plainte, vous pourrez contester. Changez aussi le mot de passe de votre messagerie si vous l’aviez donné ou réutilisé.',
        },
      ],
    },
  ],
  faq: [
    {
      question: 'Une annonce sur un grand site est-elle sûre ?',
      answer:
        'Non, pas toujours. Des fraudeurs copient de vraies annonces. Refaites la vérification.',
    },
    {
      question: 'Peut-on me faire payer une formation ?',
      answer:
        'Un employeur ne fait pas payer l’accès à un poste. Si une formation est obligatoire, demandez le contrat et vérifiez l’organisme.',
    },
    {
      question: 'Je n’ai envoyé que mon CV. Est-ce grave ?',
      answer:
        'Le risque est faible, mais attendez-vous à des appels suspects. Retirez votre adresse complète des prochains CV.',
    },
    {
      question: 'L’offre était fausse mais je n’ai rien perdu. Faut-il signaler ?',
      answer: 'Oui, cela protège les suivants et prend quelques minutes.',
    },
  ],
  sources: [
    {
      id: 'cyber',
      title: 'Fausse annonce d’emploi, que faire ?',
      publisher: 'Cybermalveillance.gouv.fr',
      url: 'https://www.cybermalveillance.gouv.fr/tous-nos-contenus/fiches-reflexes/fausses-offres-demploi-creees-par-des-fraudeurs',
      date: '2026-12-21',
    },
  ],
  related: ['france-travail-offres-d-emploi', 'promesse-d-embauche', 'marche-cache-de-l-emploi'],
  queries: [
    'arnaque offre emploi',
    'fausse offre d’emploi',
    'arnaque offre emploi whatsapp',
    'fausse annonce d emploi',
  ],
};
