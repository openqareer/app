import type { LocalizedGuide } from '../../guides/localized';

export const FR_RELANCE_CANDIDATURE: LocalizedGuide = {
  language: 'fr',
  kind: 'blog',
  translationOf: 'no-replies-to-applications',
  slug: 'relance-candidature-sans-reponse',
  title: 'Relance de candidature sans réponse : quand et comment',
  description:
    'Quand relancer après une candidature restée sans réponse, un modèle de mail court, et quoi vérifier si le silence se répète.',
  h1: 'Relancer une candidature restée sans réponse',
  crumb: 'Relance candidature',
  eyebrow: 'Recherche d’emploi',
  lead: 'Le silence après une candidature ne dit pas grand-chose à lui seul. Une relance courte lève le doute, et un suivi montre si le problème vient d’ailleurs.',
  short: {
    text: 'Respectez le délai annoncé par l’entreprise. Sinon, une à deux semaines est un repère raisonnable pour un mail bref qui rappelle le poste, la date et votre intérêt. Une relance suffit le plus souvent. Si le silence se répète, vérifiez le CV, le choix des offres et le message.',
    table: {
      caption: 'Où se perd une candidature',
      head: ['Étape', 'Signe', 'À changer'],
      rows: [
        ['Tri du CV', 'Refus rapide ou rien', 'Intitulé, compétences, mise en page'],
        [
          'Choix de l’offre',
          'Silence hors de votre expérience',
          'Viser les offres dont vous remplissez l’essentiel',
        ],
        ['Message', 'Profil adapté, peu de retours', 'Un mot court avec un fait précis'],
        ['Délai', 'Poste déjà pourvu', 'Postuler tôt'],
      ],
    },
  },
  publishedAt: '2026-12-17',
  updatedAt: '2026-12-17',
  primaryAction: {
    label: 'Voir les postes que votre expérience justifie',
    href: '/signup',
    note: 'Le service lit votre CV et le compare aux offres. Il ne promet aucun entretien.',
    signedIn: true,
  },
  sections: [
    {
      id: 'modele',
      title: 'Un mail de relance court',
      symptom: 'Vous craignez d’insister.',
      blocks: [
        {
          kind: 'example',
          title: 'Modèle à adapter',
          text: 'Objet : Suivi de ma candidature au poste de [intitulé]. Bonjour Madame/Monsieur [Nom], j’ai postulé le [date] au poste de [intitulé]. Ce poste m’intéresse toujours ; pouvez-vous me dire où en est le recrutement ? Je reste disponible pour tout complément. Cordialement',
          why: 'Le rappel, une question simple, aucun reproche.',
        },
      ],
    },
    {
      id: 'verifier',
      title: 'Si le silence se répète',
      symptom: 'Vous envoyez beaucoup et ne recevez rien.',
      blocks: [
        {
          kind: 'checklist',
          title: 'Notez pour chaque candidature',
          items: [
            'la date d’envoi et de publication ;',
            'le poste, l’entreprise et le lien ;',
            'la version du CV ;',
            'la réponse, le refus ou le silence.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'Après une dizaine de lignes, on voit si le silence concerne un seul type d’offre ou toutes.',
        },
      ],
      action: {
        label: 'Préparer un CV et une lettre pour l’offre',
        href: '/signup',
        note: 'Le service les rédige à partir de faits confirmés. Vous relisez et envoyez vous-même.',
        signedIn: true,
      },
    },
    {
      id: 'offres',
      title: 'Viser les bonnes offres',
      symptom: 'Vous postulez à tout ce qui ressemble à votre métier.',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Classez les offres en trois groupes : l’essentiel est rempli, il manque un point secondaire, il manque l’essentiel. Concentrez vos efforts sur les deux premiers.',
        },
      ],
      action: {
        label: 'Voir les offres avec un score de correspondance',
        href: '/signup',
        note: 'Le service réunit des offres, fusionne les doublons et montre ce qui manque.',
        signedIn: true,
      },
    },
  ],
  faq: [
    {
      question: 'Au bout de combien de temps relancer ?',
      answer:
        'Après le délai annoncé. Sans indication, une à deux semaines est un repère raisonnable.',
    },
    {
      question: 'Par mail ou par téléphone ?',
      answer: 'Par le canal utilisé pour postuler, ou par téléphone si l’offre donne un numéro.',
    },
    {
      question: 'Combien de relances ?',
      answer: 'Une, parfois deux bien espacées. Ensuite, passez aux candidatures suivantes.',
    },
  ],
  sources: [],
  related: ['cv-ats', 'parlez-moi-de-vous-entretien'],
  queries: [
    'relance candidature sans réponse',
    'relance candidature mail',
    'pas de retour candidature',
  ],
};
