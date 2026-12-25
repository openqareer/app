import type { LocalizedGuide } from '../../guides/localized';

/** FR. Marché : France. Sources vérifiées le 21/12/2026. */
export const FR_MARCHE_CACHE: LocalizedGuide = {
  language: 'fr',
  kind: 'blog',
  slug: 'marche-cache-de-l-emploi',
  title: 'Marché caché de l’emploi : ce que l’on sait vraiment',
  description:
    'Marché caché de l’emploi : d’où vient le « 70 % », ce que montre une étude suisse et comment approcher une entreprise qui n’a rien publié.',
  h1: 'Marché caché de l’emploi : ce qu’on en sait vraiment',
  crumb: 'Marché caché',
  eyebrow: 'Recherche d’emploi',
  lead: '« 70 % des postes ne sont jamais publiés » : la phrase circule partout, presque toujours sans source. L’idée qu’il y a derrière est plus utile que le chiffre.',
  short: {
    text: 'Oui, des postes se pourvoient sans annonce, surtout dans les petites structures. Non, nous n’avons pas trouvé d’étude publique française qui établisse 70 ou 80 %. Répartissez vos efforts : les annonces d’un côté, une liste courte d’entreprises et de contacts de l’autre. Méfiez-vous de qui vend l’accès à des « offres cachées ».',
    table: {
      caption: 'Ce que « caché » recouvre',
      head: ['Cas', 'Comment l’atteindre'],
      rows: [
        ['Poste confié à un proche de l’équipe', 'Contacts dans le métier'],
        ['Besoin pas encore formalisé', 'Candidature spontanée'],
        ['Annonce en interne seulement', 'Un salarié de l’entreprise'],
        ['Mission confiée à un cabinet', 'Profil visible, contact avec le cabinet'],
      ],
    },
  },
  publishedAt: '2026-12-21',
  updatedAt: '2026-12-24',
  primaryAction: {
    label: 'Commencer par les offres visibles',
    href: '/signup',
    note: 'La liste rassemble les annonces, retire les doublons et classe selon votre expérience.',
    signedIn: true,
  },
  sections: [
    {
      id: 'chiffre',
      title: 'D’où vient le « 70 % »',
      symptom: 'Votre conseiller, un article et votre beau-frère disent la même chose.',
      blocks: [
        {
          kind: 'paragraph',
          text: 'En cherchant la source, on tombe surtout sur des guides qui se citent entre eux. Beaucoup mélangent deux choses : le poste jamais annoncé, et le poste annoncé mais pourvu grâce à une recommandation.',
        },
        {
          kind: 'paragraph',
          text: 'Une enquête menée en Suisse en 2017 permet un ordre de grandeur : les canaux informels n’y concernaient qu’environ un poste vacant sur cinq. Ce n’est pas la France, mais c’est loin des 70 %.',
          sourceIds: ['suisse'],
        },
      ],
    },
    {
      id: 'consequence',
      title: 'Ce que ça change pour vous',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Si vous croyez au « 70 % », vous abandonnez les annonces. Si vous n’y croyez pas du tout, vous n’appelez personne. Les deux erreurs coûtent cher.',
        },
        {
          kind: 'paragraph',
          text: 'Un partage raisonnable pour une semaine de dix heures : cinq pour les annonces récentes, trois pour les contacts, deux pour deux entreprises choisies. Ajustez selon ce qui répond.',
        },
      ],
    },
    {
      id: 'approcher',
      title: 'Approcher une entreprise sans annonce',
      symptom: 'Vous ne connaissez personne chez eux.',
      blocks: [
        {
          kind: 'list',
          ordered: true,
          items: [
            'Choisissez dix entreprises où votre métier existe déjà.',
            'Cherchez un signe : nouveau site, gros contrat, départ, embauches récentes.',
            'Trouvez le responsable du service, pas seulement les RH.',
            'Écrivez huit lignes et proposez un échange de quinze minutes.',
          ],
        },
        {
          kind: 'example',
          title: 'Un message après un signe concret',
          text: 'Bonjour Madame Lemoine, j’ai lu que votre laboratoire reprend les analyses d’eau du département en avril. J’ai fait ce type de reprise à Limoges : 2 300 prélèvements par an, avec l’accréditation. Auriez-vous quinze minutes pour m’expliquer comment vous vous organisez ?',
          why: 'Le signe est vérifiable et la demande tient dans un agenda.',
        },
      ],
      action: {
        label: 'Présenter votre expérience en une page',
        href: '/signup',
        note: 'Un CV ajusté au service visé accompagne mieux ce message qu’un CV général.',
        signedIn: true,
      },
    },
    {
      id: 'reseau',
      title: 'Demander sans gêner',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Un contact aide plus volontiers quand la demande est petite. « Qui s’occupe des achats chez vous ? » obtient une réponse. « Fais passer mon CV » met la personne dans l’embarras si elle ne sait pas quoi en dire.',
        },
        {
          kind: 'paragraph',
          text: 'Revenez toujours donner des nouvelles. C’est ce qui fait qu’on pense à vous au mois de juin.',
        },
      ],
    },
    {
      id: 'arnaque',
      title: 'Ceux qui vendent l’accès',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Personne ne détient un fichier secret de postes. Un prestataire peut vous aider à écrire, à cibler et à vous entraîner. S’il vend des « offres exclusives », demandez deux exemples datés avant de payer.',
        },
        {
          kind: 'links',
          items: [
            { label: 'Vérifier une offre douteuse', href: '/fr/blog/arnaque-offre-d-emploi' },
          ],
        },
      ],
    },
  ],
  faq: [
    {
      question: 'Les cadres sont-ils plus concernés ?',
      answer:
        'Les entreprises combinent souvent plusieurs canaux pour eux : annonce, base de CV, réseau, cabinet. Soyez visible sur plusieurs.',
    },
    {
      question: 'Combien de messages avant une réponse ?',
      answer:
        'Très variable. Avec dix messages précis, vous saurez déjà si votre approche intéresse.',
    },
    {
      question: 'Et dans le public ?',
      answer:
        'Les règles de publicité des postes sont plus strictes. Regardez les sites officiels et les bourses de l’emploi public.',
    },
    {
      question: 'LinkedIn suffit-il ?',
      answer:
        'Il aide à trouver le nom. Un appel ou un mail marche souvent mieux dans les petites entreprises.',
    },
  ],
  sources: [
    {
      id: 'suisse',
      title: 'Le marché caché de l’emploi est plutôt restreint en Suisse',
      publisher: 'La Vie économique',
      url: 'https://dievolkswirtschaft.ch/fr/2018/10/buchs-buchmann-11-2018fr/',
      date: '2026-12-21',
    },
  ],
  related: [
    'candidature-spontanee',
    'france-travail-offres-d-emploi',
    'relance-candidature-sans-reponse',
  ],
  queries: [
    'marché caché de l’emploi',
    'marché caché emploi',
    'marché caché france travail',
    'marché caché apec',
  ],
};
