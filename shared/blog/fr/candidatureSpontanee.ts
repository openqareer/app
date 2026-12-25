import type { LocalizedGuide } from '../../guides/localized';

/** FR. Marché : France. Sources vérifiées le 21/12/2026. */
export const FR_CANDIDATURE_SPONTANEE: LocalizedGuide = {
  language: 'fr',
  kind: 'blog',
  slug: 'candidature-spontanee',
  title: 'Candidature spontanée : à qui écrire et quoi dire',
  description:
    'Candidature spontanée : trouver la bonne entreprise et la bonne personne, objet du mail, trois exemples à adapter et le moment où relancer.',
  h1: 'Candidature spontanée : à qui écrire et quoi dire',
  crumb: 'Candidature spontanée',
  eyebrow: 'Candidature',
  lead: 'Une candidature spontanée arrive sans être attendue. Elle doit donc dire dès l’objet pourquoi quelqu’un a intérêt à l’ouvrir.',
  short: {
    text: 'Choisissez une entreprise où votre métier existe et cherchez le nom du responsable. Écrivez huit lignes : ce que vous faites, une preuve, le lien avec eux, une demande simple. Joignez le CV. Relancez une fois au bout de dix jours. Dix envois préparés valent mieux que cent copies identiques.',
    table: {
      caption: 'Un objet qui donne envie d’ouvrir',
      head: ['À éviter', 'Mieux'],
      rows: [
        ['Candidature spontanée', 'Électricienne habilitée B2V, disponible en février'],
        ['Recherche emploi', 'Comptable, clôtures pour 12 restaurants'],
        ['CV', 'Soudeur TIG, ancien intérimaire chez vous'],
      ],
    },
  },
  publishedAt: '2026-12-21',
  updatedAt: '2026-12-24',
  primaryAction: {
    label: 'Ajuster le CV à l’entreprise visée',
    href: '/signup',
    note: 'Une version par type de poste, à partir des mêmes faits confirmés.',
    signedIn: true,
  },
  sections: [
    {
      id: 'cible',
      title: 'Choisir où écrire',
      blocks: [
        {
          kind: 'paragraph',
          text: 'France Travail propose La Bonne Boîte : vous entrez un métier et une ville, et le service affiche des entreprises susceptibles de recruter, d’après les embauches passées. C’est un bon point de départ, à croiser avec ce que vous savez du secteur.',
          sourceIds: ['lbb'],
        },
        {
          kind: 'paragraph',
          text: 'Ajoutez celles où vous avez déjà mis les pieds : client, livreur, stagiaire, patient. Vous aurez quelque chose à dire que les autres n’ont pas.',
        },
      ],
    },
    {
      id: 'personne',
      title: 'Trouver le nom',
      symptom: 'Il n’y a que contact@ sur le site.',
      blocks: [
        {
          kind: 'list',
          ordered: false,
          items: [
            'Appelez le standard : « À qui adresser un CV pour l’atelier ? »',
            'Regardez les pages équipe et les profils publics.',
            'Dans une entreprise de moins de vingt salariés, écrivez au gérant.',
            'Dans une grande, au responsable du service, avec les RH en copie.',
          ],
        },
      ],
    },
    {
      id: 'exemples',
      title: 'Trois mails à adapter',
      symptom: 'Vous relisez votre mail et vous le trouvez interchangeable.',
      blocks: [
        {
          kind: 'example',
          title: 'Métier manuel, petite entreprise',
          text: 'Objet : Couvreur zingueur, libre au 1er mars\n\nBonjour Monsieur Le Goff,\nJe suis couvreur depuis neuf ans, ardoise et zinc. J’ai refait la toiture de l’école de Plouay avec l’équipe Morvan.\nJe déménage à Quimper en février et on voit votre camion sur la moitié des chantiers de ma rue.\nAvez-vous besoin de bras au printemps ? Je peux passer un matin avant 8 h. 06 00 00 00 00.',
          why: 'Une réalisation que le gérant peut aller voir.',
        },
        {
          kind: 'example',
          title: 'Fonction support',
          text: 'Objet : Clôtures en retard ? Comptable en reprise\n\nBonjour Madame Haddad,\nVotre groupe a repris trois hôtels cette année. J’ai intégré deux sociétés rachetées dans les comptes d’une chaîne de boulangeries, avec une clôture passée de 15 à 8 jours.\nSi ce sujet vous occupe, je vous raconte comment en vingt minutes.',
          why: 'Part du problème probable de l’entreprise.',
        },
        {
          kind: 'example',
          title: 'Premier emploi',
          text: 'Objet : Vendeuse en jardinerie, week-ends et vacances\n\nBonjour,\nJe suis en BTS horticole à Angers et je connais vos rayons : j’y achète pour ma grand-mère depuis des années.\nJe peux travailler tous les samedis à partir de mars, quand vous manquez de monde aux caisses.',
          why: 'Répond à un besoin saisonnier connu.',
        },
      ],
    },
    {
      id: 'contenu',
      title: 'Ce qu’il faut laisser de côté',
      blocks: [
        {
          kind: 'compare',
          weak: 'Je me permets de vous adresser ma candidature spontanée pour tout poste correspondant à mon profil.',
          strong:
            'Je cherche un poste de magasinier. Je tiens un stock de 5 000 références avec moins de 1 % d’écart.',
        },
        {
          kind: 'paragraph',
          text: '« Tout poste » oblige le lecteur à réfléchir à votre place. Il ne le fera pas.',
        },
      ],
      action: {
        label: 'Voir aussi les offres publiées par ces entreprises',
        href: '/signup',
        note: 'Une annonce ouverte passe avant une candidature spontanée. Vérifiez avant d’écrire.',
        signedIn: true,
      },
    },
    {
      id: 'relance',
      title: 'Relancer sans insister',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Au bout de dix jours, répondez à votre propre mail avec une ligne nouvelle : une date, une formation finie, un déplacement prévu dans leur ville. Sans réponse après cela, notez l’entreprise pour dans six mois.',
        },
        {
          kind: 'links',
          items: [
            { label: 'Le détail d’une relance', href: '/fr/blog/relance-candidature-sans-reponse' },
          ],
        },
      ],
    },
  ],
  faq: [
    {
      question: 'Mail ou courrier ?',
      answer:
        'Mail pour la plupart. Dans l’artisanat et le commerce, passer sur place marche bien aux heures creuses.',
    },
    {
      question: 'Faut-il joindre une lettre ?',
      answer: 'Le mail suffit. Une lettre identique en pièce jointe n’apporte rien.',
    },
    {
      question: 'À quel moment envoyer ?',
      answer:
        'Le matin en semaine. Pour les métiers saisonniers, deux à trois mois avant la saison.',
    },
    {
      question: 'Combien de temps gardent-ils mon CV ?',
      answer:
        'Chaque entreprise a sa durée. Vous pouvez demander l’effacement de vos données à tout moment.',
    },
  ],
  sources: [
    {
      id: 'lbb',
      title: 'La Bonne Boîte',
      publisher: 'France Travail',
      url: 'https://www.francetravail.fr/candidat/vos-services-en-ligne/la-bonne-boite.html',
      date: '2026-12-21',
    },
  ],
  related: [
    'marche-cache-de-l-emploi',
    'lettre-de-motivation-obligatoire',
    'relance-candidature-sans-reponse',
  ],
  queries: [
    'candidature spontanée',
    'candidature spontanée exemple',
    'candidature spontanée mail',
    'lettre de motivation candidature spontanée',
  ],
};
