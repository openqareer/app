import type { LocalizedGuide } from '../../guides/localized';

/** FR. Marché : France. Sources vérifiées le 24/12/2026. */
export const FR_JOB_BOARDS: LocalizedGuide = {
  language: 'fr',
  kind: 'blog',
  slug: 'sites-d-emploi-en-france',
  title: 'Sites d’emploi en France : lequel choisir selon votre profil',
  description:
    'Indeed, LinkedIn, France Travail, Apec, Hellowork et des sites spécialisés : à qui chacun s’adresse et comment les combiner dans votre recherche.',
  h1: 'Sites d’emploi en France : lequel convient à votre profil',
  crumb: 'Sites d’emploi',
  eyebrow: 'Recherche d’emploi',
  lead: 'Un site généraliste, un site spécialisé et les pages carrière des employeurs ne montrent pas les mêmes offres. Choisissez-les selon votre profil.',
  short: {
    text: 'Gardez un généraliste, ajoutez un site de votre secteur ou de votre statut, puis surveillez les pages des employeurs visés ; études, alternance, fonction publique territoriale et culture ont leurs sites dédiés. Une alerte par intitulé de poste vaut mieux qu’une seule recherche large.',
    table: {
      caption: 'Quel site pour qui',
      head: ['Votre profil', 'Sites'],
      rows: [
        ['Tous profils', 'Indeed, Hellowork, France Travail'],
        ['Recherche large', 'Meteojob, Jobijoba'],
        ['Par le réseau', 'LinkedIn'],
        ['Cadres', 'Apec'],
        ['Étudiants, alternants', 'JobTeaser, La bonne alternance'],
        ['Culture, médias', 'ProfilCulture'],
        ['Collectivités', 'Emploi Territorial'],
        ['Culture d’entreprise', 'Welcome to the Jungle'],
      ],
    },
  },
  publishedAt: '2026-12-24',
  updatedAt: '2026-12-24',
  primaryAction: {
    label: 'Comparer votre CV aux offres',
    href: '/signup',
    note: 'Pour les offres qu’OpenQareer sélectionne pour votre poste : ce que votre expérience couvre et ce qui manque.',
    signedIn: true,
  },
  sections: [
    {
      id: 'generalistes',
      title: 'Les généralistes',
      symptom: 'Vous cherchez dans plusieurs métiers ou plusieurs villes.',
      blocks: [
        {
          kind: 'paragraph',
          text: 'L’application Hellowork propose des offres partout en France, pour tous les types de contrat : CDI, CDD, intérim, alternance et stage. Elle affiche un salaire réel ou estimé pour la majorité des offres, permet de rendre son CV visible aux recruteurs, de suivre ses candidatures et de postuler en un clic.',
          sourceIds: ['hw'],
        },
        {
          kind: 'paragraph',
          text: 'Indeed est une application gratuite dont la recherche inclut des offres publiées sur d’autres sites d’emploi. On peut y importer ou créer son CV, suivre ses candidatures et être prévenu quand un employeur les a lues sur Indeed. Elle donne aussi accès à des avis sur les entreprises et à des salaires.',
          sourceIds: ['indeed'],
        },
        {
          kind: 'paragraph',
          text: 'LinkedIn sert de CV en ligne : recherche avec filtres, alertes sur les nouvelles offres, recommandations de votre réseau et candidature avec votre profil ou votre CV.',
          sourceIds: ['linkedin'],
        },
        {
          kind: 'paragraph',
          text: 'Côté service public, l’application Parcours Emploi de France Travail permet de chercher des offres, de créer des alertes, de recevoir des suggestions adaptées au profil, de postuler avec son CV et de suivre ses candidatures. Nous consacrons un article à France Travail : réglage de la recherche, lecture d’une annonce et profil.',
          sourceIds: ['ft'],
        },
        {
          kind: 'paragraph',
          text: 'Meteojob s’appuie sur un système de rapprochement entre profils et annonces, avec dépôt de CV. Sa page d’accueil affichait 286 633 offres au moment de notre consultation.',
          sourceIds: ['meteo'],
        },
        {
          kind: 'paragraph',
          text: 'Jobijoba regroupe les offres de centaines de sites d’emploi et propose des alertes et une estimation de salaire. Utile pour balayer large, en vérifiant le site d’origine de chaque annonce.',
          sourceIds: ['jobijoba'],
        },
        {
          kind: 'links',
          items: [
            {
              label: 'Offres France Travail : bien chercher',
              href: '/fr/blog/france-travail-offres-d-emploi',
            },
          ],
        },
      ],
    },
    {
      id: 'profils',
      title: 'Selon votre situation',
      blocks: [
        {
          kind: 'paragraph',
          text: 'L’Apec s’adresse aux cadres, en poste ou en recherche, et aux jeunes diplômés à partir de bac+3. Son application filtre les offres par métier, salaire et type de contrat, permet de postuler en un clic et de suivre ses candidatures. L’Apec annonce aussi l’accompagnement gratuit de ses 500 consultants, dans 50 centres.',
          sourceIds: ['apec'],
        },
        {
          kind: 'paragraph',
          text: 'JobTeaser s’adresse aux étudiants et jeunes diplômés, pour un stage, une alternance ou un premier emploi, avec des informations sur les entreprises.',
          sourceIds: ['jobteaser'],
        },
        {
          kind: 'paragraph',
          text: 'La bonne alternance est un service public gratuit : offres d’alternance et formations, recherche par métier et ville, candidature en ligne ou spontanée.',
          sourceIds: ['lba'],
        },
        {
          kind: 'paragraph',
          text: 'ProfilCulture se consacre aux métiers de la culture et des médias : audiovisuel, spectacle vivant, édition, design, patrimoine et autres. Offres, stages, alternance et alerte par e-mail.',
          sourceIds: ['profil'],
        },
        {
          kind: 'paragraph',
          text: 'Emploi Territorial est le portail des Centres de gestion et du CNFPT pour les postes dans les collectivités. Vous pouvez y recevoir des alertes et déposer un CV auprès des employeurs territoriaux.',
          sourceIds: ['territorial'],
        },
      ],
    },
    {
      id: 'culture',
      title: 'Choisir d’après l’entreprise',
      symptom: 'Vous tenez autant à l’équipe qu’à l’intitulé.',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Welcome to the Jungle met en avant les entreprises et leur marque employeur, pour trouver un poste qui correspond à vos valeurs. C’est sa force face à une simple liste d’annonces.',
          sourceIds: ['wttj'],
        },
        {
          kind: 'paragraph',
          text: 'Pour les employeurs que vous visez, consultez aussi leur page de recrutement. Et quand aucune annonce ne paraît, une candidature spontanée reste possible.',
        },
        {
          kind: 'links',
          items: [
            { label: 'Le marché caché de l’emploi', href: '/fr/blog/marche-cache-de-l-emploi' },
          ],
        },
      ],
      action: {
        label: 'Préparer une candidature',
        href: '/signup',
        note: 'CV et lettre adaptés à l’offre à partir de vos faits, relus par vous avant l’envoi.',
        signedIn: true,
      },
    },
    {
      id: 'methode',
      title: 'Combiner sans se disperser',
      blocks: [
        {
          kind: 'checklist',
          title: 'Une routine courte',
          items: [
            'Deux ou trois sites suivis, pas dix.',
            'Une alerte par intitulé de poste.',
            'La date et l’origine de l’annonce vérifiées avant d’écrire.',
            'Un tableau avec l’employeur, la date et la relance.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'La même offre peut paraître sur plusieurs sites. N’y postulez qu’une fois, de préférence sur le site de l’employeur.',
        },
      ],
    },
    {
      id: 'openqareer',
      title: 'Ce qu’ajoute OpenQareer',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Notre catalogue rassemble plus de 2 millions d’offres venant des outils de recrutement des entreprises, de flux ouverts et d’autres sources. Les répétitions sont réunies en une fiche, avec la source et la date à laquelle l’offre a été repérée.',
          sourceIds: ['oq'],
        },
        {
          kind: 'paragraph',
          text: 'Les sites ci-dessus restent plus forts sur leur terrain : secteur culturel, fonction publique territoriale, alternance ou fiches d’entreprises.',
        },
        {
          kind: 'paragraph',
          text: 'La formule gratuite (0 $) couvre un poste, 2 CV adaptés avec lettre par mois et 3 conversations avec le coach IA. Standard coûte 19 $, Pro 39 $ et Max 79 $ par mois.',
          sourceIds: ['oq'],
        },
        { kind: 'links', items: [{ label: 'Voir les tarifs', href: '/fr/tariffs' }] },
      ],
    },
  ],
  faq: [
    {
      question: 'Quel est le premier site à consulter ?',
      answer:
        'Cela dépend de votre profil : un généraliste pour une recherche large, un site dédié pour l’alternance, la culture ou les collectivités.',
    },
    {
      question: 'Un agrégateur suffit-il ?',
      answer:
        'Il fait gagner du temps pour repérer. Ouvrez ensuite l’annonce à sa source pour vérifier la date et la manière de postuler.',
    },
    {
      question: 'Faut-il déposer son CV sur tous les sites ?',
      answer:
        'Non. Choisissez-en peu et tenez-les à jour. Retirez votre CV une fois le poste trouvé.',
    },
  ],
  sources: [
    {
      id: 'hw',
      title: "Hellowork : Recherche d'Emploi",
      publisher: 'App Store, HelloWork',
      url: 'https://apps.apple.com/fr/app/hellowork-recherche-demploi/id408615037',
      date: '2026-12-24',
    },
    {
      id: 'indeed',
      title: 'Indeed: Recherche d’Emploi',
      publisher: 'App Store, Indeed',
      url: 'https://apps.apple.com/fr/app/indeed-recherche-demploi/id309735670',
      date: '2026-12-24',
    },
    {
      id: 'linkedin',
      title: "LinkedIn : Recherche d'emploi",
      publisher: 'App Store, LinkedIn',
      url: 'https://apps.apple.com/fr/app/linkedin-recherche-demploi/id288429040',
      date: '2026-12-24',
    },
    {
      id: 'ft',
      title: 'Parcours Emploi France Travail',
      publisher: 'App Store, France Travail',
      url: 'https://apps.apple.com/fr/app/parcours-emploi-france-travail/id563863597',
      date: '2026-12-24',
    },
    {
      id: 'apec',
      title: 'Apec : offres d’emploi cadres',
      publisher: 'App Store, APEC',
      url: 'https://apps.apple.com/fr/app/apec-offres-demploi-cadres/id387689033',
      date: '2026-12-24',
    },
    {
      id: 'meteo',
      title: 'Offres d’emploi et recrutement',
      publisher: 'Meteojob',
      url: 'https://www.meteojob.com/',
      date: '2026-12-24',
    },
    {
      id: 'jobijoba',
      title: 'Offres d’emploi en France',
      publisher: 'Jobijoba',
      url: 'https://www.jobijoba.com/fr/',
      date: '2026-12-24',
    },
    {
      id: 'jobteaser',
      title: 'Stage, alternance, premier emploi',
      publisher: 'JobTeaser',
      url: 'https://www.jobteaser.com/fr',
      date: '2026-12-24',
    },
    {
      id: 'lba',
      title: 'Alternance, formation et emploi',
      publisher: 'La bonne alternance',
      url: 'https://labonnealternance.apprentissage.beta.gouv.fr/',
      date: '2026-12-24',
    },
    {
      id: 'profil',
      title: 'Emploi culture et médias',
      publisher: 'ProfilCulture',
      url: 'https://www.profilculture.com/',
      date: '2026-12-24',
    },
    {
      id: 'territorial',
      title: 'Les collectivités recrutent',
      publisher: 'emploi-territorial.fr',
      url: 'https://www.emploi-territorial.fr/',
      date: '2026-12-24',
    },
    {
      id: 'wttj',
      title: 'About Welcome to the Jungle',
      publisher: 'Welcome to the Jungle',
      url: 'https://about.welcometothejungle.com/',
      date: '2026-12-24',
    },
    {
      id: 'oq',
      title: 'Tarifs OpenQareer',
      publisher: 'OpenQareer',
      url: 'https://openqareer.com/fr/tariffs',
      date: '2026-12-24',
    },
  ],
  related: [
    'outils-ia-recherche-emploi',
    'france-travail-offres-d-emploi',
    'marche-cache-de-l-emploi',
  ],
  queries: [
    'sites d’emploi en france',
    'meilleur site de recherche d’emploi',
    'site emploi cadre alternance',
    'où chercher un emploi',
  ],
};
