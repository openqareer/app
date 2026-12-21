import type { LocalizedGuide } from '../../guides/localized';

/** FR. Marché : France. Sources vérifiées le 21/12/2026. */
export const FR_LETTRE_MOTIVATION: LocalizedGuide = {
  language: 'fr',
  kind: 'blog',
  slug: 'lettre-de-motivation-obligatoire',
  title: 'Lettre de motivation : obligatoire ou pas en 2026 ?',
  description:
    'Lettre de motivation obligatoire ou pas : ce que disent les recruteurs, les cas où elle aide, ceux où l’on s’en passe et un modèle court à adapter.',
  h1: 'La lettre de motivation est-elle encore obligatoire ?',
  crumb: 'Lettre de motivation',
  eyebrow: 'Candidature',
  lead: 'Aucune loi ne l’impose. Certaines entreprises la réclament, d’autres ne l’ouvrent pas, et l’annonce ne dit pas toujours laquelle vous avez en face.',
  short: {
    text: 'Envoyez une lettre si l’annonce la demande, si votre parcours a besoin d’une explication ou si vous écrivez sans annonce. Sinon, un mail de cinq lignes suffit. Selon l’Apec, environ une entreprise sur deux en a demandé une pour ses recrutements de cadres en 2025. Une lettre passe-partout fait moins bien que pas de lettre.',
    table: {
      caption: 'Lettre, mail ou rien',
      head: ['Situation', 'Que faire'],
      rows: [
        ['L’annonce demande une lettre', 'L’envoyer, une page maximum'],
        ['Champ facultatif sur le site', 'Cinq lignes précises'],
        ['Candidature par mail', 'Le mail fait office de lettre'],
        ['Reconversion ou retour à l’emploi', 'Oui, pour expliquer le lien'],
        ['Concours ou admission', 'Suivre la consigne à la lettre'],
      ],
    },
  },
  publishedAt: '2026-12-21',
  updatedAt: '2026-12-21',
  primaryAction: {
    label: 'Rédiger une lettre à partir de votre CV',
    href: '/signup',
    note: 'Le brouillon reprend vos faits confirmés et ceux de l’annonce. Vous gardez la main sur chaque phrase.',
    signedIn: true,
  },
  sections: [
    {
      id: 'chiffres',
      title: 'Ce que l’on sait',
      blocks: [
        {
          kind: 'paragraph',
          text: 'L’Apec interroge chaque année les entreprises qui recrutent des cadres. Celles qui ont demandé une lettre étaient 69 % en 2019, et environ la moitié pour les recrutements de 2025.',
          sourceIds: ['apec'],
        },
        {
          kind: 'paragraph',
          text: 'Ces chiffres portent sur les cadres. Pour un poste de vendeur ou de préparateur de commandes, le téléphone et la disponibilité pèsent souvent davantage.',
        },
      ],
    },
    {
      id: 'utile',
      title: 'Les trois cas où elle change quelque chose',
      symptom: 'Vous hésitez entre vingt minutes de lettre et une autre candidature.',
      blocks: [
        {
          kind: 'list',
          ordered: false,
          items: [
            'Votre CV pose une question : autre métier, autre région, interruption.',
            'Vous connaissez l’entreprise par le travail : client, fournisseur, ancien stagiaire.',
            'Le poste demande d’écrire. La lettre est alors votre premier échantillon.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'Si aucun de ces cas n’est le vôtre et que rien n’est exigé, passez à l’annonce suivante.',
        },
      ],
    },
    {
      id: 'modele',
      title: 'Un modèle simple et court',
      blocks: [
        {
          kind: 'example',
          title: 'Lettre de cinq phrases',
          text: 'Madame Roussel,\n\nVotre annonce pour l’accueil de la clinique vétérinaire précise deux samedis par mois : c’est mon rythme depuis trois ans chez un dentiste.\nJ’y gère quarante appels par jour, les devis et les impayés, passés de 6 % à 2 % depuis que je relance à dix jours.\nJ’ai aussi deux ans de bénévolat en refuge, donc un chien inquiet dans la salle d’attente ne me surprend pas.\nJe peux venir vous rencontrer un mercredi ou après 17 h.\n\nCordialement,\nNadia Ferrand',
          why: 'Chaque phrase répond à une ligne de l’annonce ou à une crainte de l’employeur.',
        },
      ],
      action: {
        label: 'Vérifier que la lettre et le CV disent la même chose',
        href: '/signup',
        note: 'Dates, intitulés et chiffres doivent concorder d’un document à l’autre.',
        signedIn: true,
      },
    },
    {
      id: 'couper',
      title: 'Ce qu’il faut couper',
      symptom: '« Actuellement à la recherche d’un nouveau défi... »',
      blocks: [
        {
          kind: 'compare',
          weak: 'Votre entreprise, leader dans son domaine, correspond parfaitement à mes aspirations.',
          strong:
            'Vous ouvrez un second atelier à Cholet. J’ai participé à une ouverture comparable en 2024.',
        },
        {
          kind: 'paragraph',
          text: 'Coupez aussi le résumé du CV, les compliments et la formule de politesse de trois lignes. « Cordialement » convient dans un mail.',
        },
      ],
    },
    {
      id: 'envoi',
      title: 'Où la mettre',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Par mail, collez le texte dans le message et joignez seulement le CV. Sur un site qui demande un fichier, faites un PDF d’une page avec votre nom. Dans un champ libre, supprimez l’en-tête et les adresses.',
        },
        {
          kind: 'links',
          items: [{ label: 'Écrire sans annonce', href: '/fr/blog/candidature-spontanee' }],
        },
      ],
    },
  ],
  faq: [
    {
      question: 'Peut-on être écarté faute de lettre ?',
      answer: 'Oui, quand l’annonce la demande. Sinon, c’est rare.',
    },
    {
      question: 'Manuscrite ou dactylographiée ?',
      answer: 'Dactylographiée, sauf demande écrite de l’employeur.',
    },
    {
      question: 'À qui l’adresser sans nom ?',
      answer: '« Madame, Monsieur » reste correct. Un appel au standard donne parfois le nom.',
    },
    {
      question: 'L’IA peut-elle l’écrire ?',
      answer:
        'Elle peut proposer un plan. Le lien avec l’entreprise et le chiffre viennent de vous.',
    },
  ],
  sources: [
    {
      id: 'apec',
      title: 'Pratiques de recrutement de cadres 2026',
      publisher: 'Apec',
      url: 'https://corporate.apec.fr/files/live/sites/corporate/files/Nos%20etudes/PDF/Pratiques%20de%20recrutement%20de%20cadres%202026.pdf',
      date: '2026-12-21',
    },
  ],
  related: ['candidature-spontanee', 'cv-avec-ia', 'accroche-de-cv'],
  queries: [
    'lettre de motivation obligatoire',
    'lettre de motivation obligatoire ou pas',
    'lettre de motivation exemple',
    'lettre de motivation simple et courte',
  ],
};
