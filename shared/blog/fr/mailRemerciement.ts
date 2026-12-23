import type { LocalizedGuide } from '../../guides/localized';

/** FR. Marché : France. Sources vérifiées le 21/12/2026. */
export const FR_MAIL_REMERCIEMENT: LocalizedGuide = {
  language: 'fr',
  kind: 'blog',
  slug: 'mail-de-remerciement',
  title: 'Mail de remerciement après un entretien : 4 exemples',
  description:
    'Mail de remerciement après un entretien : quand l’envoyer, quoi y mettre, quatre exemples courts et le cas où il vaut mieux ne rien écrire.',
  h1: 'Mail de remerciement après un entretien',
  crumb: 'Mail de remerciement',
  eyebrow: 'Entretien',
  lead: 'Un merci seul s’oublie. Un merci accompagné d’une réponse que vous n’aviez pas eue sur le moment, beaucoup moins.',
  short: {
    text: 'Envoyez-le le jour même ou le lendemain, en cinq lignes. Remerciez, rappelez un point précis de l’échange, ajoutez une information utile et confirmez votre intérêt. Une copie du même texte pour trois interlocuteurs se remarque : changez au moins une phrase. Si vous n’avez rien à ajouter, deux lignes suffisent.',
    table: {
      caption: 'Ce que contient un bon mail',
      head: ['Partie', 'Exemple'],
      rows: [
        ['Objet', 'Merci pour l’échange de mardi, poste de magasinier'],
        ['Point précis', 'Vous parliez des retours du lundi'],
        ['Information', 'Voici le modèle de tableau évoqué'],
        ['Suite', 'Je suis disponible jeudi pour rencontrer l’équipe'],
      ],
    },
  },
  publishedAt: '2026-12-21',
  updatedAt: '2026-12-21',
  primaryAction: {
    label: 'Garder la trace de chaque entretien',
    href: '/signup',
    note: 'La date, les personnes rencontrées et la suite prévue restent au même endroit.',
    signedIn: true,
  },
  sections: [
    {
      id: 'quand',
      title: 'Quand l’envoyer',
      symptom: 'Il est 22 h, vous hésitez à écrire tout de suite.',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Le soir même passe très bien, le lendemain matin aussi. Au-delà de deux jours, le mail ressemble à une relance. Si le recruteur a annoncé une décision pour ce soir, écrivez avant.',
        },
        {
          kind: 'paragraph',
          text: 'L’adresse vous manque ? Répondez à la convocation et demandez de transmettre aux autres personnes.',
        },
      ],
    },
    {
      id: 'exemples',
      title: 'Quatre exemples',
      blocks: [
        {
          kind: 'example',
          title: 'Après un entretien classique',
          text: 'Bonjour Madame Pinson,\nMerci pour votre accueil ce matin. Votre remarque sur les dossiers incomplets m’a fait réfléchir : dans mon service, une liste de cinq pièces envoyée avant le rendez-vous avait réglé la moitié du problème.\nLe poste m’intéresse toujours autant. À bientôt, Yanis Mercier',
          why: 'On prolonge la conversation avec une expérience réelle.',
        },
        {
          kind: 'example',
          title: 'Après une réponse ratée',
          text: 'Bonjour Paul,\nMerci pour l’échange. Vous m’avez demandé un exemple de conflit avec un fournisseur et je suis resté vague. En mars, un transporteur refusait une palette abîmée ; j’ai envoyé les photos prises au départ et obtenu un avoir de 1 200 €.\nBonne fin de journée, Marc',
          why: 'La réponse manquante arrive en deux phrases, sans excuses.',
        },
        {
          kind: 'example',
          title: 'À une future collègue',
          text: 'Bonjour Aïcha,\nMerci d’avoir pris une demi-heure pour me montrer l’atelier. Je comprends mieux pourquoi l’équipe du matin commence par les petites séries.\nAu plaisir de vous revoir, Claire',
          why: 'Un ton plus simple, un détail vu sur place.',
        },
        {
          kind: 'example',
          title: 'Après un échange téléphonique',
          text: 'Bonjour, merci pour votre appel. Je vous confirme mes disponibilités : lundi après 16 h ou mercredi matin. Bien à vous, Inès Colin',
          why: 'Court et utile pour l’organisation.',
        },
      ],
    },
    {
      id: 'eviter',
      title: 'Ce qui dessert',
      blocks: [
        {
          kind: 'compare',
          weak: 'Je tiens à vous exprimer ma profonde gratitude pour cet échange extrêmement enrichissant.',
          strong: 'Merci pour votre temps. J’ai aimé la façon dont vous formez les nouveaux.',
        },
        {
          kind: 'list',
          ordered: false,
          items: [
            'Une question de salaire glissée à la fin.',
            'Trois pièces jointes que personne n’a demandées.',
            'Un message sur un réseau social si l’échange s’est fait par mail.',
          ],
        },
      ],
      action: {
        label: 'Préparer la prochaine étape',
        href: '/signup',
        note: 'Relisez l’offre et repérez les points que l’on n’a pas encore abordés.',
        signedIn: true,
      },
    },
    {
      id: 'silence',
      title: 'Et si personne ne répond',
      symptom: 'Deux jours, puis cinq, puis plus rien.',
      blocks: [
        {
          kind: 'paragraph',
          text: 'C’est fréquent, et cela ne dit rien de la décision. Attendez la date annoncée. Ensuite, envoyez une vraie relance, avec une question sur le calendrier.',
        },
        {
          kind: 'links',
          items: [
            {
              label: 'Relancer après un silence',
              href: '/fr/blog/relance-candidature-sans-reponse',
            },
          ],
        },
      ],
    },
    {
      id: 'refus',
      title: 'Répondre à un refus',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Une ligne suffit : « Merci de m’avoir prévenue. Si un poste au service après-vente s’ouvre, je serai heureuse d’en reparler. » Le premier choix ne reste pas toujours, et l’on rappelle volontiers une personne correcte.',
        },
      ],
    },
  ],
  faq: [
    {
      question: 'Est-ce obligatoire ?',
      answer:
        'Non. Son absence élimine rarement un bon candidat. Il aide surtout quand vous avez quelque chose à compléter.',
    },
    { question: 'Mail ou LinkedIn ?', answer: 'Le canal que le recruteur utilise avec vous.' },
    {
      question: 'Peut-on corriger une erreur dite en entretien ?',
      answer:
        'Oui, et il vaut mieux le faire. Une phrase factuelle : « Je me suis trompé, j’ai quitté ce poste en 2022. »',
    },
    {
      question: 'Faut-il remercier un cabinet de recrutement ?',
      answer:
        'Oui, en ajoutant votre impression du poste. Le consultant s’en sert pour parler de vous.',
    },
  ],
  sources: [],
  related: [
    'deuxieme-entretien',
    'relance-candidature-sans-reponse',
    'questions-a-poser-en-entretien',
  ],
  queries: [
    'mail de remerciement entretien',
    'mail de remerciement après entretien',
    'message de remerciement entretien',
  ],
};
