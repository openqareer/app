import type { LocalizedGuide } from '../../guides/localized';

/** FR. Résidents français ; règles suisses citées avec leur pays. Sources vérifiées le 21/12/2026. */
export const FR_TRAVAILLER_SUISSE: LocalizedGuide = {
  language: 'fr',
  kind: 'blog',
  slug: 'travailler-en-suisse',
  title: 'Travailler en Suisse en habitant en France : le guide',
  description:
    'Travailler en Suisse et habiter en France : permis G, choix de l’assurance maladie en trois mois, télétravail, chômage et comparaison des salaires.',
  h1: 'Travailler en Suisse en habitant en France',
  crumb: 'Travailler en Suisse',
  eyebrow: 'Frontaliers',
  lead: 'Le salaire se compare après l’assurance maladie, le trajet et la semaine de travail plus longue. L’écart reste souvent intéressant, mais ce n’est pas celui de l’annonce.',
  short: {
    text: 'Avec un contrat en Suisse et un domicile en France, un citoyen de l’Union européenne demande un permis G par l’intermédiaire de l’employeur. Il rentre chez lui au moins une fois par semaine. Il a trois mois pour choisir son assurance maladie, et ce choix est définitif. En cas de chômage complet, c’est la France qui indemnise.',
    table: {
      caption: 'Les démarches dans l’ordre',
      head: ['Quand', 'Quoi'],
      rows: [
        ['Avant de signer', 'Salaire net réel, canton, télétravail'],
        ['À l’embauche', 'Demande de permis G'],
        ['Dans les 3 mois', 'Choix de l’assurance maladie'],
        ['Chaque année', 'Déclaration des revenus en France'],
      ],
    },
  },
  publishedAt: '2026-12-21',
  updatedAt: '2026-12-24',
  primaryAction: {
    label: 'Adapter votre CV aux attentes de l’annonce',
    href: '/signup',
    note: 'Reprenez les outils, normes et langues demandés, s’ils sont vrais pour vous.',
    signedIn: true,
  },
  sections: [
    {
      id: 'permis',
      title: 'Le permis G',
      symptom: 'L’employeur vous demande si vous « avez déjà le permis ».',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Il concerne les ressortissants de l’Union européenne et de l’AELE qui travaillent en Suisse et rentrent à leur domicile à l’étranger chaque jour, ou au moins une fois par semaine. Il ouvre l’accès au travail dans toute la Suisse, plus seulement en zone frontalière.',
          sourceIds: ['sem'],
        },
        {
          kind: 'paragraph',
          text: 'Pour un contrat à durée indéterminée ou de plus d’un an, il est valable cinq ans. Pour un contrat de plus de trois mois et de moins d’un an, il dure autant que le contrat. Vous n’avez pas besoin de l’obtenir avant de chercher.',
        },
        {
          kind: 'paragraph',
          text: 'Pour une nationalité hors de l’Union européenne, les conditions sont différentes et plus strictes. Renseignez-vous auprès du canton.',
        },
      ],
    },
    {
      id: 'sante',
      title: 'L’assurance maladie : trois mois pour choisir',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Vous pouvez rester au régime français ou prendre l’assurance suisse, dite LAMal. Il faut se manifester dans les trois mois qui suivent la prise de poste. Sans choix de votre part, c’est le système suisse qui s’applique.',
          sourceIds: ['cleiss'],
        },
        {
          kind: 'table',
          caption: 'Ce qui les distingue',
          head: ['Point', 'Régime français', 'LAMal'],
          rows: [
            ['Cotisation', 'Selon le revenu', 'Prime par personne'],
            ['Famille', 'À vérifier selon la situation du conjoint', 'Une prime par membre assuré'],
            [
              'Choix',
              'Définitif sauf changement de situation',
              'Définitif sauf changement de situation',
            ],
          ],
        },
        {
          kind: 'paragraph',
          text: 'Faites les deux calculs avant de signer, avec le nombre d’enfants et le salaire réel. Une personne seule et une famille de quatre n’arrivent pas à la même réponse.',
        },
      ],
    },
    {
      id: 'salaire',
      title: 'Lire un salaire suisse',
      symptom: '5 200 francs, sur le papier, c’est le double.',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Demandez le nombre de versements, 12 ou 13, et la durée de la semaine. En Suisse, 40 à 42 heures sont courantes, contre 35 en France.',
        },
        {
          kind: 'paragraph',
          text: 'Il n’existe pas de salaire minimum national en Suisse, mais certains cantons en ont un. À Genève, il passe à 24,73 francs de l’heure au 1er janvier 2027. Une offre plus basse dans ce canton mérite une question.',
          sourceIds: ['ge'],
        },
        {
          kind: 'example',
          title: 'Comparer à l’heure',
          text: 'Offre A, Annecy : 2 600 € brut, 35 heures, soit environ 17,10 € de l’heure.\nOffre B, Genève : 4 900 CHF brut, 41 heures, soit environ 27,60 CHF de l’heure.\nPour B, comptez aussi l’assurance maladie, 90 minutes de trajet par jour et le stationnement.',
          why: 'L’écart horaire est le bon point de départ, pas le montant mensuel.',
        },
      ],
    },
    {
      id: 'chercher',
      title: 'Chercher et postuler',
      blocks: [
        {
          kind: 'list',
          ordered: false,
          items: [
            'Joignez le CV, la lettre, les diplômes et les certificats de travail : les employeurs suisses demandent souvent un dossier complet.',
            'Indiquez votre commune et votre temps de trajet.',
            'Précisez votre niveau d’allemand ou d’anglais, même pour un poste à Lausanne.',
            'Mentionnez votre droit au permis G en une ligne.',
          ],
        },
      ],
      action: {
        label: 'Voir si votre profil correspond à une offre',
        href: '/signup',
        note: 'Les exigences de l’annonce et ce que montre votre CV, point par point.',
        signedIn: true,
      },
    },
    {
      id: 'teletravail',
      title: 'Télétravail et chômage',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Travailler depuis la France a des effets sur l’impôt et sur la sécurité sociale, avec des seuils distincts. Demandez à l’employeur combien de jours il accepte et qui vérifie ces seuils. Faites-le écrire.',
        },
        {
          kind: 'paragraph',
          text: 'Si vous perdez complètement votre emploi en Suisse, vous vous inscrivez à France Travail, qui tient compte des périodes travaillées là-bas. Demandez le formulaire U1 à la caisse suisse, sans attendre pour vous inscrire.',
          sourceIds: ['ft'],
        },
        {
          kind: 'links',
          items: [
            { label: 'Préparer la discussion salariale', href: '/fr/blog/pretentions-salariales' },
          ],
        },
      ],
    },
  ],
  faq: [
    {
      question: 'Dois-je habiter près de la frontière ?',
      answer:
        'Non, plus pour un citoyen de l’Union européenne. La règle est le retour au domicile au moins une fois par semaine.',
    },
    {
      question: 'Où paie-t-on ses impôts ?',
      answer:
        'Cela dépend du canton. À Genève, l’impôt est retenu en Suisse ; d’autres cantons appliquent un accord différent avec la France. Vérifiez avant de comparer les salaires.',
    },
    {
      question: 'Un CDI suisse protège-t-il comme un CDI français ?',
      answer: 'Non. Le contrat peut être rompu plus facilement. Regardez le délai de congé.',
    },
    {
      question: 'Puis-je changer d’employeur avec le même permis ?',
      answer:
        'Oui en général, mais le changement doit être annoncé. Demandez la procédure du canton.',
    },
  ],
  sources: [
    {
      id: 'sem',
      title: 'Permis G UE/AELE (autorisation frontalière)',
      publisher: 'Secrétariat d’État aux migrations',
      url: 'https://www.sem.admin.ch/fr/permis-g-ue-aele-autorisation-frontaliere',
      date: '2026-12-21',
    },
    {
      id: 'cleiss',
      title: 'Droit d’option des frontaliers France-Suisse',
      publisher: 'CLEISS',
      url: 'https://www.cleiss.fr/faq/droit_d_option_des_frontaliers_france-suisse.html',
      date: '2026-12-21',
    },
    {
      id: 'ge',
      title: 'Montant et calcul du salaire minimum',
      publisher: 'République et canton de Genève',
      url: 'https://www.ge.ch/appliquer-salaire-minimum-genevois/montant-calcul-du-salaire-minimum',
      date: '2026-12-21',
    },
    {
      id: 'ft',
      title: 'Je suis travailleur frontalier au sein de l’Europe',
      publisher: 'France Travail',
      url: 'https://www.francetravail.fr/candidat/mes-droits-aux-aides-et-allocati/lallocation-chomage-a-letranger/je-suis-travailleur-frontalier-a.html',
      date: '2026-12-21',
    },
  ],
  related: ['pretentions-salariales', 'cv-en-anglais', 'promesse-d-embauche'],
  queries: [
    'travailler en suisse',
    'travailler en suisse et habiter en france',
    'travailler en suisse frontalier',
    'travailler en suisse en étant français',
  ],
};
