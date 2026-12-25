import type { LocalizedGuide } from '../../guides/localized';

/** FR. Marché : France. Sources vérifiées le 21/12/2026. */
export const FR_PORTAGE_SALARIAL: LocalizedGuide = {
  language: 'fr',
  kind: 'blog',
  slug: 'portage-salarial',
  title: 'Portage salarial : conditions, calcul et cas où l’éviter',
  description:
    'Portage salarial : qui peut l’utiliser, salaire minimum en 2026, exemple de calcul, comparaison avec la micro-entreprise et questions à la société.',
  h1: 'Portage salarial : conditions, calcul et limites',
  crumb: 'Portage salarial',
  eyebrow: 'Indépendants',
  lead: 'Vous trouvez le client et fixez le prix, une société vous salarie. Entre les deux passent des frais et des cotisations qu’il faut chiffrer avant de dire oui.',
  short: {
    text: 'Le portage convient aux personnes qualifiées et autonomes qui ont déjà un client. Il faut un diplôme de niveau bac+2 ou trois ans d’expérience dans le domaine. Vous gardez un statut de salarié, avec une fiche de paie. En échange, la société prélève des frais de gestion et les cotisations pèsent lourd. Sans client, il n’y a pas de salaire.',
    table: {
      caption: 'Portage ou micro-entreprise',
      head: ['Point', 'Portage', 'Micro-entreprise'],
      rows: [
        ['Statut', 'Salarié', 'Indépendant'],
        ['Démarches', 'La société s’en charge', 'À votre charge'],
        ['Revenu net', 'Plus faible à chiffre d’affaires égal', 'Plus élevé'],
        ['Chômage', 'Cotisations versées', 'Pas de cotisation'],
      ],
    },
  },
  publishedAt: '2026-12-21',
  updatedAt: '2026-12-24',
  primaryAction: {
    label: 'Repérer des missions proches de votre métier',
    href: '/signup',
    note: 'Les annonces de missions et de CDD donnent une idée des besoins et des tarifs.',
    signedIn: true,
  },
  sections: [
    {
      id: 'fonctionnement',
      title: 'Comment ça marche',
      symptom: 'Un ancien client vous propose six mois de mission.',
      blocks: [
        {
          kind: 'list',
          ordered: true,
          items: [
            'Vous négociez la mission, la durée et le tarif.',
            'La société de portage signe avec le client.',
            'Elle signe avec vous un CDD ou un CDI.',
            'Le client la paie, elle vous verse un salaire.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'Une mission chez un même client ne peut pas dépasser 36 mois. Le portage sert à des prestations ponctuelles ou à une expertise que l’entreprise n’a pas.',
        },
      ],
    },
    {
      id: 'conditions',
      title: 'Les minimums en 2026',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Pour un temps plein, la rémunération brute mensuelle totale ne peut pas être inférieure à 2 517,13 €. Ce total réunit le salaire garanti pendant les missions et une réserve financière de 10 % pour les périodes sans mission. Le salaire garanti, qui comprend les congés payés et la prime d’apport d’affaires de 5 %, est de 2 288,30 € pour un junior, 2 451,75 € pour un senior et 2 778,65 € au forfait jours.',
          sourceIds: ['port'],
        },
        {
          kind: 'paragraph',
          text: 'Concrètement, une mission à 180 € par jour passe difficilement. Les frais et les cotisations ne laissent pas de quoi atteindre le minimum.',
        },
      ],
    },
    {
      id: 'calcul',
      title: 'Un exemple de calcul',
      symptom: 'On vous annonce « 50 % du chiffre d’affaires ».',
      blocks: [
        {
          kind: 'example',
          title: '18 jours à 400 € dans le mois',
          text: 'Facturé : 7 200 €.\nFrais de gestion à 7 % : 504 €. Il reste 6 696 €.\nCotisations patronales et salariales, puis une réserve éventuelle, sont retirées de cette somme.\nDemandez à la société le net avant impôt, ligne par ligne.',
          why: 'Les frais de 7 % sont une hypothèse : chaque société a les siens.',
        },
        {
          kind: 'paragraph',
          text: 'Demandez deux simulations, l’une avec 18 jours et l’autre avec 10. La seconde ressemble davantage à un mois ordinaire.',
        },
      ],
    },
    {
      id: 'choisir',
      title: 'Questions à la société de portage',
      blocks: [
        {
          kind: 'checklist',
          title: 'Avant de signer',
          items: [
            'Les frais portent-ils sur le total facturé, frais de déplacement compris ?',
            'Que se passe-t-il si le client paie en retard ?',
            'Quelle garantie financière couvre les salaires ?',
            'Comment la réserve est-elle restituée ?',
            'Y a-t-il des frais d’entrée ou de sortie ?',
          ],
        },
      ],
      action: {
        label: 'Mettre vos missions en valeur sur le CV',
        href: '/signup',
        note: 'Un client, un problème, un résultat : la même forme que pour un emploi.',
        signedIn: true,
      },
    },
    {
      id: 'eviter',
      title: 'Quand l’éviter',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Le portage convient mal aux petits tarifs, à la vente d’objets et aux services à la personne, qui en sont exclus. Il ne protège pas non plus du vide : entre deux missions, la société ne vous paie pas.',
        },
        {
          kind: 'paragraph',
          text: 'Si l’entreprise cliente impose les horaires, le bureau et le chef, demandez-vous pourquoi elle ne vous embauche pas. Un CDD serait plus clair.',
        },
        {
          kind: 'links',
          items: [
            {
              label: 'Vendre son expérience après 50 ans',
              href: '/fr/blog/trouver-un-emploi-apres-50-ans',
            },
          ],
        },
      ],
    },
  ],
  faq: [
    {
      question: 'Faut-il avoir un client avant ?',
      answer: 'Oui, en pratique. La société de portage n’est pas chargée de vous en trouver.',
    },
    {
      question: 'Ai-je droit au chômage ensuite ?',
      answer:
        'Vous cotisez comme salarié. Les droits dépendent de la durée travaillée et de la fin du contrat.',
    },
    {
      question: 'Peut-on cumuler avec un emploi ?',
      answer: 'Souvent, si votre contrat de travail le permet. Relisez la clause d’exclusivité.',
    },
    {
      question: 'Le portage convient-il aux débutants ?',
      answer: 'Rarement. Il faut une qualification et un client qui vous choisit.',
    },
  ],
  sources: [
    {
      id: 'port',
      title: 'Portage salarial : règles et rémunération',
      publisher: 'Entreprendre.Service-Public',
      url: 'https://entreprendre.service-public.gouv.fr/vosdroits/F31620',
      date: '2026-12-21',
    },
  ],
  related: ['trouver-un-emploi-apres-50-ans', 'negocier-son-salaire', 'demission-et-chomage'],
  queries: [
    'portage salarial',
    'portage salarial c’est quoi',
    'portage salarial avantages et inconvénients',
    'portage salarial ou micro entreprise',
  ],
};
