import type { LocalizedGuide } from '../../guides/localized';

/** FR. Marché : France. Sources vérifiées le 21/12/2026. */
export const FR_REFUSER_OFFRE: LocalizedGuide = {
  language: 'fr',
  kind: 'blog',
  slug: 'refuser-une-offre-d-emploi',
  title: 'Refuser une offre d’emploi : par mail, avec ou sans motif',
  description:
    'Refuser une offre d’emploi après un entretien ou une promesse : modèles de mail, ce qui change si vous avez déjà accepté et les règles de France Travail.',
  h1: 'Refuser une offre d’emploi : par mail, avec ou sans motif',
  crumb: 'Refuser une offre',
  eyebrow: 'Décision',
  lead: 'Dire non rapidement rend service à tout le monde, y compris à la personne qui était deuxième sur la liste.',
  short: {
    text: 'Refusez par écrit, dès que votre décision est prise. Trois phrases suffisent : merci, non, une raison courte si vous le souhaitez. Vous n’avez pas à nommer l’autre entreprise. Si vous avez déjà accepté par écrit, le refus peut avoir des conséquences. Si vous êtes inscrit à France Travail, vérifiez d’abord si l’offre est « raisonnable ».',
    table: {
      caption: 'Selon le moment',
      head: ['Où vous en êtes', 'Ce que vous risquez'],
      rows: [
        ['Avant l’offre', 'Rien, prévenez simplement'],
        ['Offre reçue, pas encore acceptée', 'Rien, répondez dans le délai'],
        ['Offre acceptée par écrit', 'Dommages et intérêts possibles'],
        ['Contrat commencé', 'Rupture de l’essai avec prévenance'],
      ],
    },
  },
  publishedAt: '2026-12-21',
  updatedAt: '2026-12-24',
  primaryAction: {
    label: 'Continuer la recherche avec une liste à jour',
    href: '/signup',
    note: 'Archivez les offres refusées et gardez à l’écran celles qui restent ouvertes.',
    signedIn: true,
  },
  sections: [
    {
      id: 'decider',
      title: 'Avant de dire non',
      symptom: 'Le poste vous plaît, sauf le trajet.',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Demandez-vous si le point qui bloque peut bouger. Un trajet de 1 h 20 devient supportable avec trois jours de télétravail. Un salaire peut être revu. Une ambiance, non.',
        },
        {
          kind: 'paragraph',
          text: 'Si une seule condition vous retient, dites-la : « Je signerais avec deux jours à distance. Est-ce envisageable ? » Vous saurez en une journée.',
        },
      ],
    },
    {
      id: 'modeles',
      title: 'Modèles à envoyer',
      blocks: [
        {
          kind: 'example',
          title: 'Refus simple',
          text: 'Bonjour Madame Tessier,\nMerci pour votre proposition et pour le temps que vous m’avez accordé. Après réflexion, je ne donnerai pas suite : j’ai accepté un autre poste.\nJe vous souhaite de trouver vite la bonne personne.\nCordialement, Hugo Lambert',
          why: 'La raison est vraie et ne demande aucun détail.',
        },
        {
          kind: 'example',
          title: 'Refus à cause du salaire',
          text: 'Bonjour Monsieur Koné,\nMerci pour l’offre. À 29 000 €, je ne peux pas l’accepter, même si l’équipe m’a beaucoup plu. Si le budget évolue, je serai contente d’en reparler.\nBien cordialement, Sonia Weber',
          why: 'Laisse la porte ouverte sur un point précis.',
        },
        {
          kind: 'example',
          title: 'Se retirer avant la fin',
          text: 'Bonjour Lucas, je préfère vous prévenir avant l’entretien de vendredi : je retire ma candidature, le poste demande plus de déplacements que je ne peux en faire. Merci pour nos échanges.',
          why: 'Le recruteur récupère son créneau.',
        },
      ],
    },
    {
      id: 'accepte',
      title: 'Si vous aviez déjà dit oui',
      symptom: 'Une meilleure offre arrive trois jours après.',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Quand un candidat accepte une offre puis change d’avis, l’entreprise peut demander des dommages et intérêts si elle prouve un préjudice.',
          sourceIds: ['prom'],
        },
        {
          kind: 'paragraph',
          text: 'Appelez, puis confirmez par écrit le jour même. Plus vous attendez, plus le tort est réel : matériel commandé, autres candidats prévenus, client informé.',
        },
        {
          kind: 'links',
          items: [
            { label: 'Offre ou promesse : la différence', href: '/fr/blog/promesse-d-embauche' },
          ],
        },
      ],
    },
    {
      id: 'francetravail',
      title: 'Si vous êtes inscrit à France Travail',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Votre contrat d’engagement décrit l’emploi recherché, la zone et le salaire. Refuser deux fois, sans motif légitime, une offre qui y correspond peut entraîner une radiation.',
          sourceIds: ['ore'],
        },
        {
          kind: 'paragraph',
          text: 'Une offre à un salaire inférieur à ce qui se pratique dans la région, ou à temps partiel alors que vous cherchez un temps plein, n’entre pas dans ce cadre. Gardez l’annonce et votre réponse.',
        },
      ],
      action: {
        label: 'Comparer deux propositions point par point',
        href: '/signup',
        note: 'Salaire, primes, format de travail et avantages de vos offres, côte à côte.',
        signedIn: true,
      },
    },
    {
      id: 'apres',
      title: 'Rester en bons termes',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Ne critiquez ni le manager ni le salaire des autres. Dans un métier où tout le monde se croise, la personne à qui vous dites non aujourd’hui sera peut-être votre cliente l’an prochain. Si quelqu’un de votre entourage convient au poste, proposez son nom avec son accord.',
        },
      ],
    },
  ],
  faq: [
    {
      question: 'Faut-il téléphoner ?',
      answer:
        'Après plusieurs entretiens, c’est plus élégant. Envoyez tout de même un mail ensuite.',
    },
    {
      question: 'Peut-on revenir sur un refus ?',
      answer: 'On peut demander. Si le poste est encore libre, dites ce qui a changé.',
    },
    {
      question: 'Combien de temps ai-je pour répondre ?',
      answer: 'Le délai écrit dans l’offre. S’il n’y en a pas, demandez-le et proposez une date.',
    },
    {
      question: 'Puis-je refuser une promotion interne ?',
      answer:
        'Oui. Expliquez ce que vous voulez garder, et demandez quand le sujet pourra revenir.',
    },
  ],
  sources: [
    {
      id: 'prom',
      title: 'Rédiger une offre ou une promesse de contrat de travail',
      publisher: 'Entreprendre.Service-Public',
      url: 'https://entreprendre.service-public.gouv.fr/vosdroits/F39588',
      date: '2026-12-21',
    },
    {
      id: 'ore',
      title: 'Offre raisonnable d’emploi : qu’est-ce que c’est ?',
      publisher: 'Service Public',
      url: 'https://www.service-public.gouv.fr/particuliers/actualites/A18203',
      date: '2026-12-21',
    },
  ],
  related: ['promesse-d-embauche', 'negocier-son-salaire', 'france-travail-offres-d-emploi'],
  queries: [
    'refuser une offre d’emploi',
    'refuser une offre d’emploi après entretien',
    'refuser une offre d’emploi mail',
  ],
};
