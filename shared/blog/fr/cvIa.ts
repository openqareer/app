import type { LocalizedGuide } from '../../guides/localized';

/** FR. Marché : France. Sources vérifiées le 21/12/2026. */
export const FR_CV_IA: LocalizedGuide = {
  language: 'fr',
  kind: 'blog',
  slug: 'cv-avec-ia',
  title: 'CV et IA : ce qu’on peut confier, ce qu’il faut vérifier',
  description:
    'Faire son CV avec l’IA sans se tromper : consignes à copier, données à ne pas coller, erreurs fréquentes et contrôle en dix minutes avant d’envoyer.',
  h1: 'CV et IA : ce qu’on peut lui confier, ce qu’il faut vérifier',
  crumb: 'CV et IA',
  eyebrow: 'CV',
  lead: 'Un outil d’IA reformule vite et invente avec le même aplomb. Le CV reste signé de votre nom, et c’est vous qu’on interrogera sur chaque ligne.',
  short: {
    text: 'Confiez à l’IA la reformulation, le tri et la relecture. Gardez pour vous les faits, les chiffres et le choix de ce qui compte. Retirez adresse, téléphone, date de naissance et noms de clients avant de coller un texte. Relisez ligne par ligne : si vous ne pouvez pas raconter une phrase, supprimez-la.',
    table: {
      caption: 'Qui fait quoi',
      head: ['Tâche', 'IA ou vous'],
      rows: [
        ['Raccourcir une phrase', 'IA, puis vous relisez'],
        ['Repérer les mots de l’annonce absents du CV', 'IA'],
        ['Donner un chiffre de résultat', 'Vous'],
        ['Choisir trois expériences à développer', 'Vous'],
        ['Corriger l’orthographe', 'IA, avec un œil sur les noms propres'],
      ],
    },
  },
  publishedAt: '2026-12-21',
  updatedAt: '2026-12-24',
  primaryAction: {
    label: 'Adapter son CV en gardant ses faits',
    href: '/signup',
    note: 'Chaque proposition part de ce que vous avez confirmé, et vous l’acceptez ou non.',
    signedIn: true,
  },
  sections: [
    {
      id: 'consignes',
      title: 'Trois consignes à copier',
      symptom: 'Vous avez écrit « fais-moi un beau CV ».',
      blocks: [
        {
          kind: 'example',
          title: 'Pour questionner avant d’écrire',
          text: 'Voici mon poste actuel en vrac. Ne rédige rien. Pose-moi huit questions courtes pour obtenir des volumes, des délais et des résultats que je peux prouver.',
          why: 'L’outil sert d’intervieweur, donc la matière reste la vôtre.',
        },
        {
          kind: 'example',
          title: 'Pour raccourcir',
          text: 'Réécris ces cinq lignes en trois, sans ajouter de fait ni d’adjectif. Garde les nombres tels quels. Signale ce qui manque entre crochets.',
          why: 'Les crochets montrent les trous que l’outil comblerait sinon tout seul.',
        },
        {
          kind: 'example',
          title: 'Pour comparer à une annonce',
          text: 'Fais deux listes : ce que l’annonce demande et que mon CV montre, ce qu’elle demande et que mon CV ne montre pas. Ne propose pas de texte.',
          why: 'Vous décidez ensuite si le manque est un oubli ou une vraie lacune.',
        },
      ],
    },
    {
      id: 'donnees',
      title: 'Ce qu’il ne faut pas coller',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Un CV contient des données personnelles, et parfois celles des autres. Remplacez votre nom par des initiales. Enlevez les coordonnées, le nom des patients, des élèves ou des clients, et tout chiffre couvert par une clause de confidentialité.',
        },
        {
          kind: 'paragraph',
          text: 'Regardez aussi si le service réutilise vos textes pour s’entraîner et si l’on peut le refuser dans les réglages.',
        },
      ],
    },
    {
      id: 'erreurs',
      title: 'Les erreurs typiques',
      symptom: 'Le CV annonce « 15 ans d’expérience ». Vous en avez neuf.',
      blocks: [
        {
          kind: 'paragraph',
          text: 'La CNIL le rappelle : ces outils produisent le résultat le plus probable, qui peut être faux tout en paraissant plausible.',
          sourceIds: ['cnil'],
        },
        {
          kind: 'list',
          ordered: false,
          items: [
            'Un diplôme traduit ou renommé.',
            'Un logiciel ajouté parce qu’il va souvent avec le métier.',
            'Un résultat en pourcentage sorti de nulle part.',
            '« Piloté » à la place de « participé ».',
          ],
        },
        {
          kind: 'compare',
          weak: 'Pilotage stratégique de projets transverses à forte valeur ajoutée.',
          strong: 'Coordination de trois chantiers de rénovation d’écoles, de 80 000 à 210 000 €.',
        },
      ],
      action: {
        label: 'Comparer votre CV à une annonce',
        href: '/signup',
        note: 'Vous voyez les exigences couvertes et celles qui ne le sont pas, avant de réécrire.',
        signedIn: true,
      },
    },
    {
      id: 'controle',
      title: 'Dix minutes de contrôle',
      blocks: [
        {
          kind: 'checklist',
          title: 'Avant l’envoi',
          items: [
            'Chaque date correspond à un document que vous possédez.',
            'Vous pouvez justifier chaque chiffre, de mémoire ou avec un document.',
            'Aucun mot que vous ne diriez pas à voix haute.',
            'Le texte se copie bien depuis le PDF.',
            'Le CV et LinkedIn racontent la même chose.',
          ],
        },
        {
          kind: 'links',
          items: [{ label: 'Tester la lecture par un logiciel', href: '/fr/blog/cv-ats' }],
        },
      ],
    },
  ],
  faq: [
    {
      question: 'Le recruteur verra-t-il que j’ai utilisé l’IA ?',
      answer: 'Il verra surtout un texte vague. Des faits précis règlent le problème.',
    },
    {
      question: 'Faut-il le signaler ?',
      answer:
        'Rien ne l’impose pour une aide à la rédaction. Si une annonce demande un travail sans IA, respectez-le.',
    },
    {
      question: 'Un générateur gratuit suffit-il ?',
      answer:
        'Pour la mise en page, souvent. Vérifiez que l’export est gratuit et que le texte reste sélectionnable.',
    },
    {
      question: 'Peut-on utiliser une photo créée par IA ?',
      answer:
        'Mieux vaut l’éviter. Si le visage ne ressemble pas au vôtre le jour de l’entretien, la confiance baisse.',
    },
  ],
  sources: [
    {
      id: 'cnil',
      title: 'Questions-réponses sur l’utilisation d’un système d’IA générative',
      publisher: 'CNIL',
      url: 'https://www.cnil.fr/fr/les-questions-reponses-de-la-cnil-sur-lutilisation-dun-systeme-dia-generative',
      date: '2026-12-21',
    },
  ],
  related: ['cv-ats', 'accroche-de-cv', 'photo-sur-le-cv'],
  queries: ['cv ia', 'cv ia gratuit', 'chatgpt cv prompt', 'lettre de motivation ia'],
};
