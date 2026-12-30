import type { LocalizedGuide } from '../localized';

export const FR_GUIDE_CADRES_DIRIGEANTS: LocalizedGuide = {
  language: 'fr',
  kind: 'guides',
  slug: 'recherche-emploi-cadre-dirigeant',
  title: 'Recherche d’emploi des cadres dirigeants : la méthode',
  description:
    'Cadre dirigeant en recherche de poste : définir sa cible, chiffrer son périmètre, activer réseau et cabinets, suivre les offres et préparer l’entretien.',
  h1: 'Cadre dirigeant : organiser sa recherche de poste',
  crumb: 'Cadres dirigeants',
  eyebrow: 'Direction',
  lead: 'À ce niveau, les postes publiés ne sont qu’une partie du marché. La recherche avance quand la cible est nette et que plusieurs canaux travaillent en même temps.',
  short: {
    text: 'Définissez deux ou trois cibles : fonction, taille d’entreprise, secteur, situation à traiter. Résumez votre périmètre et vos résultats sur la première page du CV. Menez de front le réseau, les cabinets de chasse, les offres publiées et l’approche directe, puis suivez chaque contact avec une date de relance.',
  },
  publishedAt: '2026-12-30',
  updatedAt: '2026-12-30',
  primaryAction: {
    label: 'Voir les offres qui correspondent à votre profil',
    href: '/signup',
    note: 'Envoyez votre CV, confirmez vos faits et consultez les offres sélectionnées pour le poste visé.',
    signedIn: true,
  },
  sections: [
    {
      id: 'cible',
      title: 'Définir la cible avant de contacter qui que ce soit',
      symptom: 'Vous vous dites ouvert à tout, et personne ne sait pour quoi vous recommander.',
      blocks: [
        {
          kind: 'list',
          ordered: false,
          items: [
            'La fonction : direction générale, finance, opérations, commerce, technique, ressources humaines.',
            'La situation : croissance, redressement, transmission, intégration après un rachat.',
            'La taille et l’actionnariat : PME familiale, groupe, entreprise détenue par un fonds.',
            'La zone et le mode de travail.',
            'La rémunération acceptable, fixe et variable.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'Une cible tient en une phrase que votre interlocuteur peut répéter à un tiers.',
        },
      ],
    },
    {
      id: 'dossier',
      title: 'Un CV qui montre le périmètre et les décisions',
      symptom: 'Votre CV énumère des responsabilités sans dire ce que vous avez changé.',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Indiquez pour chaque poste le budget, l’effectif, les pays et le rattachement, dans la limite de vos obligations de confidentialité. Décrivez ensuite la situation trouvée, la décision prise et le résultat.',
        },
        {
          kind: 'compare',
          weak: 'Pilotage de la stratégie commerciale.',
          strong:
            'Refonte de l’organisation commerciale après l’intégration d’une filiale : une seule équipe grands comptes et des règles de tarification communes.',
        },
        {
          kind: 'links',
          items: [
            { label: 'Préparer son CV', href: '/fr/tools/resume' },
            {
              label: 'Trouver un emploi après 50 ans',
              href: '/fr/blog/trouver-un-emploi-apres-50-ans',
            },
          ],
        },
      ],
    },
    {
      id: 'canaux',
      title: 'Quatre canaux à mener ensemble',
      blocks: [
        {
          kind: 'table',
          caption: 'Les canaux et l’action utile',
          head: ['Canal', 'Action utile'],
          rows: [
            ['Réseau', 'Demander un avis sur un sujet précis, pas un poste'],
            ['Cabinets de chasse', 'Envoyer la cible et le périmètre, donner des nouvelles'],
            ['Offres publiées', 'Répondre avec un CV ajusté'],
            ['Approche directe', 'Écrire au décideur à propos de son enjeu'],
          ],
        },
        {
          kind: 'links',
          items: [
            { label: 'Le marché caché de l’emploi', href: '/fr/blog/marche-cache-de-l-emploi' },
            { label: 'Portage salarial pour une mission', href: '/fr/blog/portage-salarial' },
          ],
        },
      ],
      action: {
        label: 'Suivre ses candidatures',
        href: '/signup',
        note: 'Offres, CV et lettres restent au même endroit, et chaque candidature part à votre initiative.',
        signedIn: true,
      },
    },
    {
      id: 'entretiens',
      title: 'Entretiens et offre',
      blocks: [
        {
          kind: 'list',
          ordered: false,
          items: [
            'Préparez trois situations : un redressement, un désaccord au comité de direction, une décision difficile sur une équipe.',
            'Demandez ce qui doit avoir changé au bout d’un an.',
            'Clarifiez le mandat, les moyens et le rattachement avant de parler chiffres.',
            'Relisez par écrit le variable, la période d’essai, la clause de non-concurrence et les conditions de départ.',
          ],
        },
        {
          kind: 'links',
          items: [
            { label: 'Négocier son salaire', href: '/fr/blog/negocier-son-salaire' },
            { label: 'Ce que vaut une promesse d’embauche', href: '/fr/blog/promesse-d-embauche' },
          ],
        },
      ],
    },
  ],
  faq: [
    {
      question: 'Faut-il signaler publiquement que l’on cherche ?',
      answer:
        'Seulement si votre situation le permet. En poste, contactez d’abord des personnes de confiance et précisez la confidentialité.',
    },
    {
      question: 'Que dire d’un départ négocié ?',
      answer:
        'Une phrase factuelle sur le contexte, puis ce que vous cherchez. Respectez les engagements signés.',
    },
    {
      question: 'Le management de transition est-il une option ?',
      answer:
        'Oui si une mission limitée dans le temps vous convient. Elle demande de montrer des interventions concrètes.',
    },
    {
      question: 'Quand parler de rémunération ?',
      answer:
        'Vérifiez tôt que les ordres de grandeur concordent, puis négociez une fois le périmètre connu.',
    },
  ],
  sources: [],
  related: ['marche-cache-de-l-emploi', 'negocier-son-salaire', 'trouver-un-emploi-apres-50-ans'],
  queries: ['recherche emploi cadre dirigeant', 'trouver un poste de directeur'],
};
