import type { LocalizedGuide } from '../../guides/localized';

/** FR. Marché : France. Sources vérifiées le 24/12/2026. */
export const FR_AI_JOB_SEARCH_TOOLS: LocalizedGuide = {
  language: 'fr',
  kind: 'blog',
  slug: 'outils-ia-recherche-emploi',
  title: 'Outils IA pour chercher un emploi et postuler : comparatif',
  description:
    'ChatGPT, Claude, Gemini, Jobbyn, MotivAI, JobXpress, Huntr, LoopCV : ce que fait chaque outil pour votre candidature, à quel prix et pour quel besoin.',
  h1: 'Outils IA pour chercher un emploi et envoyer ses candidatures',
  crumb: 'Outils IA',
  eyebrow: 'Recherche d’emploi',
  lead: 'Un assistant général, un générateur de lettres, un tableau de suivi et un outil d’envoi automatique ne rendent pas le même service. Commencez par la tâche qui vous prend le plus de temps.',
  short: {
    text: 'Pour rédiger et vous préparer, un assistant général comme ChatGPT, Claude ou Gemini a une formule gratuite. Pour suivre vos envois, Jobbyn est gratuit et Huntr propose aussi une formule Pro payante. Pour adapter CV et lettre à chaque offre, regardez les outils spécialisés et relisez ce qu’ils écrivent avant d’envoyer.',
    table: {
      caption: 'Quel outil pour quel besoin',
      head: ['Besoin', 'Outils', 'Prix de départ'],
      rows: [
        ['Rédiger, réviser', 'ChatGPT, Claude, Gemini', 'Gratuit'],
        ['Lettre et CV', 'MotivAI, JobXpress', 'Gratuit, puis payant'],
        ['Suivre les envois', 'Jobbyn, Huntr', 'Gratuit'],
        ['Remplir les formulaires', 'Simplify Copilot', 'Gratuit'],
        ['Envoi automatique', 'LoopCV', 'Gratuit, puis payant'],
      ],
    },
  },
  publishedAt: '2026-12-24',
  updatedAt: '2026-12-24',
  primaryAction: {
    label: 'Préparer une candidature à partir de votre parcours',
    href: '/signup',
    note: 'CV et lettre adaptés à une offre, que vous relisez avant tout envoi.',
    signedIn: true,
  },
  sections: [
    {
      id: 'assistants',
      title: 'Les assistants généraux',
      symptom: 'Vous voulez reformuler un CV ou répéter un entretien.',
      blocks: [
        {
          kind: 'table',
          caption: 'Formules pour les particuliers',
          head: ['Assistant', 'Gratuit', 'Payant, par mois'],
          rows: [
            ['ChatGPT', 'Oui', 'Go 8 €, Plus 23 €'],
            ['Claude', 'Oui, usage limité', 'Pro 20 $'],
            ['Gemini', 'Oui', 'Plus 4,99 €, Pro 21,99 €'],
          ],
        },
        {
          kind: 'paragraph',
          text: 'La formule gratuite de ChatGPT inclut des conversations écrites illimitées, sous réserve des mesures contre les abus, avec des limites sur les pièces jointes et la recherche approfondie.',
          sourceIds: ['chatgpt'],
        },
        {
          kind: 'paragraph',
          text: 'La version gratuite de Claude a des limites d’usage par tranches de cinq heures et par semaine. L’abonnement Pro revient à 17 $ par mois s’il est payé à l’année, soit 200 $ d’avance.',
          sourceIds: ['claude'],
        },
        {
          kind: 'paragraph',
          text: 'Gemini est accessible sans frais avec un compte Google, puis en formules Google AI Plus et AI Pro qui augmentent les limites d’utilisation.',
          sourceIds: ['gemini'],
        },
        {
          kind: 'paragraph',
          text: 'Leur force est la liberté : vous demandez ce que vous voulez, dans la langue de votre choix, y compris un entraînement à l’entretien. La qualité dépend des faits que vous donnez. Pour les consignes et les données à ne pas coller, voyez notre article sur le CV et l’IA.',
        },
        {
          kind: 'links',
          items: [{ label: 'CV et IA : consignes et vérifications', href: '/fr/blog/cv-avec-ia' }],
        },
      ],
    },
    {
      id: 'redaction',
      title: 'Lettre et CV : les outils spécialisés',
      blocks: [
        {
          kind: 'paragraph',
          text: 'MotivAI rédige des lettres de motivation et optimise le CV. Une lettre à l’unité coûte 2 €, la formule Standard 15 € par mois pour 40 lettres et analyses de CV, la formule Illimité 25 € par mois.',
          sourceIds: ['motivai'],
        },
        {
          kind: 'paragraph',
          text: 'JobXpress réunit analyse d’offres, score de compatibilité avec le CV et lettres personnalisées. Il affiche une formule gratuite, puis Starter à 9,99 € et Pro à 24,99 € par mois.',
          sourceIds: ['jobxpress'],
        },
        {
          kind: 'paragraph',
          text: 'Leur atout : une interface pensée pour la candidature, sans consigne à rédiger. Un assistant général reste plus souple si vous voulez discuter du fond.',
        },
      ],
      action: {
        label: 'Vérifier votre CV',
        href: '/fr/tools/resume',
        note: 'Vérifiez qu’un logiciel de recrutement lit bien votre CV.',
        signedIn: false,
      },
    },
    {
      id: 'suivi',
      title: 'Suivre ses candidatures et remplir les formulaires',
      symptom: 'Vous ne savez plus à qui vous avez écrit ni quand relancer.',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Jobbyn est un suivi de candidatures en français, gratuit, avec tableau par étapes, relances, notes et CV. Il permet aussi de chercher des offres France Travail, Jooble et Adzuna sans quitter l’application. C’est un bon choix si vous voulez surtout de l’ordre, sans abonnement.',
          sourceIds: ['jobbyn'],
        },
        {
          kind: 'paragraph',
          text: 'Huntr propose une offre gratuite et une formule Pro à 40 $ par mois en paiement mensuel, ou 30 $ par mois en paiement trimestriel.',
          sourceIds: ['huntr'],
        },
        {
          kind: 'paragraph',
          text: 'Simplify Copilot, extension de navigateur en anglais, remplit les formulaires pris en charge sur des sites carrière comme Workday, Greenhouse ou Lever. Vous relisez les réponses et envoyez vous-même.',
          sourceIds: ['simplify'],
        },
      ],
    },
    {
      id: 'envoi',
      title: 'L’envoi automatique',
      blocks: [
        {
          kind: 'paragraph',
          text: 'LoopCV postule automatiquement, chaque jour, à des offres qui correspondent à votre profil. Il a une offre gratuite sans carte bancaire et des formules payantes, et couvre plus de 20 sites d’emploi. Si vous cherchez avant tout du volume sans intervenir, il convient mieux que nous.',
          sourceIds: ['loopcv'],
        },
        {
          kind: 'checklist',
          title: 'Avant de confier l’envoi à un outil',
          items: [
            'Voyez-vous chaque texte avant qu’il parte ?',
            'Pouvez-vous exclure votre employeur actuel ?',
            'Gardez-vous la liste des entreprises contactées ?',
            'Savez-vous comment arrêter l’abonnement ?',
          ],
        },
      ],
    },
    {
      id: 'openqareer',
      title: 'Ce qu’ajoute OpenQareer',
      blocks: [
        {
          kind: 'paragraph',
          text: 'OpenQareer part d’un catalogue de plus de 2 millions d’offres issues des outils de recrutement des entreprises, de flux ouverts et d’autres sources. Les doublons sont réunis en une fiche qui indique la source et la date à laquelle l’offre a été repérée.',
          sourceIds: ['oq'],
        },
        {
          kind: 'list',
          ordered: false,
          items: [
            'Pour les offres qu’OpenQareer sélectionne pour votre poste : ce que votre CV couvre et ce qui manque.',
            'CV, lettre et réponses au formulaire rédigés uniquement à partir des faits de votre parcours.',
            'Vous relisez, cliquez une fois, et l’application Mac ou Windows envoie. Rien ne part sans ce clic.',
            'Éditeur de CV avec contrôle ATS, chemin vers des contacts dans l’entreprise, entraînement STAR.',
          ],
        },
        {
          kind: 'table',
          caption: 'Nos formules, par mois',
          head: ['Formule', 'Prix', 'CV et lettres'],
          rows: [
            ['Free', '0 $', '2 par mois'],
            ['Standard', '19 $', '30 par mois'],
            ['Pro', '39 $', '150 par mois'],
            ['Max', '79 $', 'Illimités'],
          ],
        },
        {
          kind: 'paragraph',
          text: 'La formule gratuite couvre aussi la compatibilité pour un poste et 3 conversations par mois avec le coach IA. Standard couvre 3 postes, Pro tous les postes.',
          sourceIds: ['oq'],
        },
        { kind: 'links', items: [{ label: 'Voir les tarifs', href: '/fr/tariffs' }] },
      ],
      action: {
        label: 'Créer un compte gratuit',
        href: '/signup',
        note: 'Comparez votre CV à des offres réelles et relisez la candidature préparée.',
        signedIn: true,
      },
    },
  ],
  faq: [
    {
      question: 'Quel outil IA choisir pour commencer ?',
      answer:
        'Celui qui répond à votre blocage. Pour écrire, un assistant général suffit souvent. Pour ne rien oublier, un tableau de suivi.',
    },
    {
      question: 'Peut-on chercher un emploi avec l’IA sans payer ?',
      answer:
        'Oui : ChatGPT, Claude, Gemini, Jobbyn et les formules gratuites d’autres outils permettent de démarrer. Chacune a ses limites.',
    },
    {
      question: 'Faut-il relire les textes générés ?',
      answer:
        'Oui. Vérifiez les dates, les chiffres et les intitulés : on vous interrogera sur chaque ligne.',
    },
  ],
  sources: [
    {
      id: 'chatgpt',
      title: 'Forfaits et tarifs',
      publisher: 'ChatGPT',
      url: 'https://chatgpt.com/fr-FR/pricing/',
      date: '2026-12-24',
    },
    {
      id: 'claude',
      title: 'Plans et tarifs',
      publisher: 'Claude',
      url: 'https://claude.com/pricing',
      date: '2026-12-24',
    },
    {
      id: 'gemini',
      title: 'Abonnements Google AI',
      publisher: 'Gemini',
      url: 'https://gemini.google/fr/subscriptions/',
      date: '2026-12-24',
    },
    {
      id: 'motivai',
      title: 'Lettre et CV avec IA',
      publisher: 'MotivAI',
      url: 'https://motiva-i.com/',
      date: '2026-12-24',
    },
    {
      id: 'jobxpress',
      title: 'Recherche d’emploi IA',
      publisher: 'JobXpress',
      url: 'https://jobxpress.fr/',
      date: '2026-12-24',
    },
    {
      id: 'jobbyn',
      title: 'Suivi de candidatures',
      publisher: 'Jobbyn',
      url: 'https://jobbyn.fr/',
      date: '2026-12-24',
    },
    {
      id: 'huntr',
      title: 'Tarifs Huntr',
      publisher: 'Huntr',
      url: 'https://huntr.co/pricing',
      date: '2026-12-24',
    },
    {
      id: 'simplify',
      title: 'Simplify Copilot',
      publisher: 'Simplify',
      url: 'https://simplify.jobs/copilot',
      date: '2026-12-24',
    },
    {
      id: 'loopcv',
      title: 'Tarifs LoopCV',
      publisher: 'LoopCV',
      url: 'https://www.loopcv.pro/pricing/',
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
  related: ['sites-d-emploi-en-france', 'cv-avec-ia', 'relance-candidature-sans-reponse'],
  queries: [
    'ia recherche d’emploi',
    'outil ia candidature',
    'ia pour postuler',
    'candidature automatique ia',
  ],
};
