import type { LocalizedGuide } from '../../guides/localized';

/** FR. Marché : France. Sources vérifiées le 21/12/2026. */
export const FR_LETTRE_DEMISSION: LocalizedGuide = {
  language: 'fr',
  kind: 'blog',
  slug: 'lettre-de-demission',
  title: 'Lettre de démission : modèle, préavis et remise',
  description:
    'Lettre de démission en CDI : modèle court avec ou sans dispense de préavis, remise en main propre ou recommandé, et papiers à récupérer le dernier jour.',
  h1: 'Lettre de démission : modèle, préavis et remise',
  crumb: 'Lettre de démission',
  eyebrow: 'Fin de contrat',
  lead: 'Quatre lignes suffisent. Tout ce que vous ajoutez, critique ou justification, restera dans le dossier après votre départ.',
  short: {
    text: 'La loi n’impose pas de forme, mais un écrit daté évite les discussions. Indiquez que vous démissionnez, de quel poste, et votre date de départ selon le préavis. Remettez la lettre en main propre contre décharge ou envoyez-la en recommandé. Vous n’avez pas à donner de motif, et l’employeur ne peut pas refuser.',
    table: {
      caption: 'Comment la remettre',
      head: ['Moyen', 'Preuve'],
      rows: [
        ['En main propre', 'Double signé et daté par l’employeur'],
        ['Recommandé avec avis de réception', 'Avis de réception'],
        ['Mail', 'Réponse écrite de l’employeur'],
      ],
    },
  },
  publishedAt: '2026-12-21',
  updatedAt: '2026-12-24',
  primaryAction: {
    label: 'Avoir le poste suivant avant d’écrire',
    href: '/signup',
    note: 'Une promesse écrite d’abord, la démission ensuite. Suivez vos candidatures ici.',
    signedIn: true,
  },
  sections: [
    {
      id: 'modele',
      title: 'Le modèle simple',
      blocks: [
        {
          kind: 'example',
          title: 'Avec préavis',
          text: 'Océane Brun\n12 rue des Tilleuls, 44000 Nantes\n\nNantes, le 5 janvier 2027\n\nObjet : démission\n\nMadame la directrice,\nJe vous informe de ma décision de démissionner de mon poste de préparatrice en pharmacie, occupé depuis le 2 mai 2022.\nMon préavis étant d’un mois, mon contrat prendra fin le 4 février 2027 au soir.\nCordialement,\nOcéane Brun',
          why: 'Poste, date d’entrée, préavis, date de fin. Rien d’autre n’est nécessaire.',
        },
        {
          kind: 'example',
          title: 'Avec demande de dispense',
          text: 'Je vous demande de bien vouloir me dispenser d’une partie de mon préavis, afin que mon contrat se termine le 15 janvier 2027. Merci de me confirmer votre réponse par écrit.',
          why: 'Un paragraphe à ajouter, pas une décision que vous prenez seul.',
        },
      ],
    },
    {
      id: 'preavis',
      title: 'Quel préavis ?',
      symptom: 'Votre contrat ne dit rien, et la nouvelle entreprise vous attend.',
      blocks: [
        {
          kind: 'paragraph',
          text: 'La durée vient en général de la convention collective, sinon du contrat ou de l’usage. La loi la fixe pour quelques cas, comme les journalistes, les VRP ou l’Alsace-Moselle. Le nom de votre convention figure sur votre bulletin de paie.',
        },
        {
          kind: 'paragraph',
          text: 'Si vous demandez la dispense et que l’employeur accepte, les semaines non travaillées ne sont pas payées. Si c’est lui qui vous dispense, il vous verse l’indemnité correspondante. Partir sans accord peut vous coûter une indemnité.',
          sourceIds: ['dem'],
        },
        {
          kind: 'paragraph',
          text: 'Certaines conventions accordent des heures pour chercher un emploi pendant le préavis. La loi n’en prévoit pas.',
        },
      ],
    },
    {
      id: 'annoncer',
      title: 'Annoncer avant d’écrire',
      symptom: 'Vous répétez la phrase dans la voiture.',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Parlez d’abord à votre responsable, en tête à tête, puis remettez la lettre. « J’ai accepté un autre poste. Mon dernier jour serait le 4 février. Je voudrais organiser la passation avec toi. » Cela prend cinq minutes.',
        },
        {
          kind: 'compare',
          weak: 'Je quitte cette entreprise où mon travail n’a jamais été reconnu.',
          strong: 'Je vous informe de ma décision de démissionner de mon poste de technicien.',
        },
        {
          kind: 'paragraph',
          text: 'Si vous partez à cause de faits graves, salaires impayés ou harcèlement, ne signez pas une démission ordinaire. Demandez conseil avant : les conséquences sur vos droits ne sont pas les mêmes.',
        },
      ],
    },
    {
      id: 'dernier-jour',
      title: 'Le dernier jour',
      blocks: [
        {
          kind: 'checklist',
          title: 'À récupérer',
          items: [
            'Le certificat de travail.',
            'L’attestation destinée à France Travail.',
            'Le reçu pour solde de tout compte.',
            'Vos documents personnels et vos contacts, sans fichiers de l’entreprise.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'Demandez aussi à votre responsable s’il accepte d’être cité comme référence. C’est plus facile à obtenir ce jour-là que six mois après.',
        },
      ],
      action: {
        label: 'Mettre à jour le CV pendant que tout est frais',
        href: '/signup',
        note: 'Notez les volumes et les résultats de ce poste avant de perdre l’accès aux dossiers.',
        signedIn: true,
      },
    },
    {
      id: 'chomage',
      title: 'Et le chômage ?',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Une démission n’ouvre en principe pas de droits, avec des exceptions définies. Vérifiez votre cas avant d’envoyer la lettre, car elle ne se retire qu’avec l’accord de l’employeur.',
        },
        {
          kind: 'links',
          items: [
            {
              label: 'Les démissions qui ouvrent des droits',
              href: '/fr/blog/demission-et-chomage',
            },
          ],
        },
      ],
    },
  ],
  faq: [
    {
      question: 'Faut-il donner la raison ?',
      answer: 'Non. « Raisons personnelles » n’est même pas nécessaire.',
    },
    {
      question: 'L’employeur refuse de signer la décharge. Que faire ?',
      answer:
        'Envoyez la lettre en recommandé le jour même. Le préavis court à partir de la première présentation du courrier par La Poste.',
    },
    {
      question: 'Peut-on démissionner pendant un arrêt maladie ?',
      answer:
        'Oui. En cas de maladie ordinaire, le préavis suit en général son cours. Un accident du travail survenu pendant le préavis le suspend.',
    },
    {
      question: 'Et en CDD ?',
      answer:
        'Les règles sont différentes. Un CDD se rompt avant terme dans des cas limités, par exemple si vous avez trouvé un CDI.',
    },
  ],
  sources: [
    {
      id: 'dem',
      title: 'Démission d’un salarié',
      publisher: 'Service Public',
      url: 'https://www.service-public.gouv.fr/particuliers/vosdroits/F2883',
      date: '2026-12-21',
    },
  ],
  related: ['promesse-d-embauche', 'demission-et-chomage', 'rupture-conventionnelle'],
  queries: [
    'lettre de démission',
    'lettre de démission cdi',
    'lettre de démission préavis',
    'lettre de démission sans préavis',
  ],
};
