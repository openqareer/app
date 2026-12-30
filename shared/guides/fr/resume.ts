import type { LocalizedGuide } from '../localized';

export const FR_GUIDE_CV: LocalizedGuide = {
  language: 'fr',
  kind: 'guides',
  slug: 'faire-un-cv',
  title: 'Faire un CV : plan, résultats et version pour chaque offre',
  description:
    'Faire un CV qui se lit vite : ordre des rubriques, accroche, résultats à la place des tâches, adaptation à l’offre et contrôle avant l’envoi.',
  h1: 'Faire un CV : le plan, les résultats et l’adaptation à l’offre',
  crumb: 'Faire un CV',
  eyebrow: 'CV',
  lead: 'Un bon CV répond vite à une question : que savez-vous faire pour ce poste ? Voici comment l’organiser, quoi écrire sous chaque emploi et comment l’ajuster à l’offre.',
  short: {
    text: 'Placez en haut le poste visé, vos coordonnées et une accroche de trois lignes. Décrivez ensuite l’expérience, du plus récent au plus ancien, avec des résultats plutôt que des tâches. Ajoutez compétences, langues et formation. Avant chaque envoi, reprenez les mots de l’offre qui correspondent à ce que vous faites réellement.',
  },
  publishedAt: '2026-12-30',
  updatedAt: '2026-12-30',
  primaryAction: {
    label: 'Préparer votre CV',
    href: '/fr/tools/resume',
    note: 'Sans inscription, l’éditeur vérifie la structure, les dates et le format pour les ATS, et compare votre CV à une offre.',
    signedIn: false,
  },
  sections: [
    {
      id: 'plan',
      title: 'Les rubriques, dans le bon ordre',
      symptom: 'Vous avez tout écrit, mais l’essentiel arrive en bas de page.',
      blocks: [
        {
          kind: 'list',
          ordered: true,
          items: [
            'Le titre : le poste visé, dans les termes de l’offre.',
            'Les coordonnées : téléphone, e-mail, ville, profil en ligne.',
            'L’accroche : votre métier, votre périmètre, ce que vous cherchez.',
            'L’expérience : poste, employeur, dates, puis trois à cinq résultats.',
            'Les compétences et les langues, avec le niveau en toutes lettres.',
            'La formation et les certifications utiles au poste.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'Une page suffit souvent en début de carrière. Avec une longue expérience, deux pages sont tout à fait lisibles si la première dit l’essentiel. La photo reste facultative.',
        },
        {
          kind: 'links',
          items: [
            { label: 'Accroche de CV', href: '/fr/blog/accroche-de-cv' },
            { label: 'Photo sur le CV', href: '/fr/blog/photo-sur-le-cv' },
          ],
        },
      ],
    },
    {
      id: 'resultats',
      title: 'Écrire des résultats plutôt que des tâches',
      symptom: 'Vos lignes commencent par « en charge de » ou « participation à ».',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Une ligne utile réunit une action, un périmètre et ce qui a changé. Si vous n’avez pas de chiffre sûr, décrivez l’échelle : l’équipe, les sites, la fréquence, le type de clients.',
        },
        {
          kind: 'compare',
          weak: 'En charge de la clôture comptable.',
          strong:
            'Réorganisation de la clôture mensuelle de trois filiales : calendrier commun et contrôles faits avant la fin du mois.',
        },
        {
          kind: 'paragraph',
          text: 'N’écrivez que ce que vous pouvez raconter en entretien. Chaque ligne peut devenir une question.',
        },
      ],
      action: {
        label: 'Formuler ses résultats',
        href: '/signup',
        note: 'Vous racontez ce que vous avez fait, le service aide à le formuler sans rien ajouter.',
        signedIn: true,
      },
    },
    {
      id: 'adapter',
      title: 'Adapter le CV à l’offre',
      symptom: 'Vous envoyez le même fichier partout.',
      blocks: [
        {
          kind: 'list',
          ordered: true,
          items: [
            'Surlignez dans l’offre les missions, outils et certifications demandés.',
            'Reprenez ces termes là où ils décrivent votre travail.',
            'Remontez les résultats les plus proches du poste.',
            'Ajustez le titre et l’accroche.',
          ],
        },
      ],
      action: {
        label: 'Comparer son CV à une offre',
        href: '/fr/tools/resume',
        note: 'Vous voyez les exigences couvertes et celles qui ne le sont pas, avant de réécrire.',
        signedIn: false,
      },
    },
    {
      id: 'controle',
      title: 'Le contrôle avant l’envoi',
      blocks: [
        {
          kind: 'checklist',
          title: 'Avant de joindre le fichier',
          items: [
            'Une seule colonne et des titres de rubrique habituels.',
            'Des dates au même format.',
            'Un texte que l’on peut sélectionner et copier.',
            'Un nom de fichier avec votre nom et le poste.',
            'Une relecture par une autre personne.',
          ],
        },
        {
          kind: 'links',
          items: [
            { label: 'Tester son CV face à un ATS', href: '/fr/blog/cv-ats' },
            { label: 'Expliquer un trou dans le CV', href: '/fr/blog/trou-dans-le-cv' },
          ],
        },
      ],
    },
  ],
  faq: [
    {
      question: 'Quelle différence entre un CV et un résumé de carrière ?',
      answer:
        'Le CV détaille votre parcours. L’accroche en tête de page en donne le résumé en quelques lignes.',
    },
    {
      question: 'Faut-il indiquer son âge et sa situation familiale ?',
      answer: 'Non. Ces informations ne sont pas nécessaires pour juger vos compétences.',
    },
    {
      question: 'Quel format de fichier envoyer ?',
      answer: 'Celui que demande l’offre. À défaut, un PDF au texte sélectionnable.',
    },
    {
      question: 'Jusqu’où remonter dans son expérience ?',
      answer:
        'Détaillez les postes récents et proches de celui que vous visez, résumez les plus anciens en une ligne.',
    },
  ],
  sources: [],
  related: ['cv-ats', 'accroche-de-cv', 'lettre-de-motivation-obligatoire'],
  queries: ['faire un cv', 'comment faire un cv', 'cv exemple'],
};
