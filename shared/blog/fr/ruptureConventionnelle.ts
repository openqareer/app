import type { LocalizedGuide } from '../../guides/localized';

/** FR. Marché : France. Sources vérifiées le 21/12/2026. */
export const FR_RUPTURE_CONVENTIONNELLE: LocalizedGuide = {
  language: 'fr',
  kind: 'blog',
  slug: 'rupture-conventionnelle',
  title: 'Rupture conventionnelle : indemnité, délais et chômage',
  description:
    'Rupture conventionnelle en 2026 : comment la demander, calcul de l’indemnité minimale, délais, durée du chômage depuis septembre et cas de refus.',
  h1: 'Rupture conventionnelle : indemnité, délais et chômage',
  crumb: 'Rupture conventionnelle',
  eyebrow: 'Fin de contrat',
  lead: 'C’est un accord, pas un droit. L’employeur peut dire non, vous aussi, et chacun dispose de quinze jours pour changer d’avis.',
  short: {
    text: 'Elle concerne les CDI, après l’essai. Il faut au moins un entretien, une convention signée, quinze jours de rétractation, puis l’homologation de l’administration. Vous touchez une indemnité, au minimum l’indemnité légale, et pouvez ouvrir des droits au chômage. Pour les contrats terminés depuis le 1er septembre 2026, la durée d’indemnisation est réduite.',
    table: {
      caption: 'Le calendrier',
      head: ['Étape', 'Durée'],
      rows: [
        ['Entretien et signature', 'Un entretien au minimum'],
        ['Rétractation', '15 jours calendaires'],
        ['Homologation', '15 jours ouvrables'],
        ['Fin du contrat', 'Au plus tôt le lendemain de l’homologation'],
        ['Contestation', '12 mois'],
      ],
    },
  },
  publishedAt: '2026-12-21',
  updatedAt: '2026-12-24',
  primaryAction: {
    label: 'Préparer la suite avant de signer',
    href: '/signup',
    note: 'Regardez les offres de votre métier pendant que vous êtes encore en poste.',
    signedIn: true,
  },
  sections: [
    {
      id: 'demander',
      title: 'Comment la demander',
      symptom: 'Vous voulez partir, sans démissionner.',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Aucune forme n’est imposée, et l’employeur n’est pas tenu de répondre. Demandez un rendez-vous et préparez ce que l’entreprise y gagne : une date connue, une passation, un départ sans tension.',
        },
        {
          kind: 'example',
          title: 'Mail de demande',
          text: 'Bonjour Hélène, je réfléchis à une évolution hors de l’entreprise et j’aimerais en parler avec toi. Une rupture conventionnelle me semblerait adaptée, avec un départ fin avril, après la clôture. Peux-tu me recevoir cette semaine ?',
          why: 'Une date et une passation, pas un reproche.',
        },
        {
          kind: 'paragraph',
          text: 'Au rendez-vous, vous pouvez être assisté, par exemple par un collègue. Prévenez l’employeur avant la date : il pourra alors se faire assister aussi.',
        },
      ],
    },
    {
      id: 'indemnite',
      title: 'Calculer l’indemnité minimale',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Elle ne peut pas être inférieure à l’indemnité légale de licenciement : un quart de mois de salaire par année jusqu’à dix ans, un tiers de mois au-delà.',
          sourceIds: ['f987'],
        },
        {
          kind: 'example',
          title: 'Quatorze ans d’ancienneté, 2 400 € brut par mois',
          text: 'Dix premières années : 2 400 × 1/4 × 10 = 6 000 €.\nQuatre suivantes : 2 400 × 1/3 × 4 = 3 200 €.\nMinimum : 9 200 € brut.',
          why: 'Votre convention collective peut prévoir mieux, vérifiez-la avant l’entretien.',
        },
        {
          kind: 'paragraph',
          text: 'C’est un plancher. Vous pouvez demander davantage, surtout si l’initiative vient de l’employeur. Les congés non pris s’ajoutent, mais il n’y a pas de préavis.',
        },
      ],
    },
    {
      id: 'chomage',
      title: 'Le chômage après la rupture',
      symptom: 'Vous comptiez sur dix-huit mois.',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Pour une rupture conventionnelle individuelle dont le contrat a pris fin à partir du 1er septembre 2026, l’indemnisation dure au plus 15 mois avant 55 ans, et 20,5 mois à partir de 55 ans. D’autres durées s’appliquent en outre-mer.',
          sourceIds: ['unedic'],
        },
        {
          kind: 'paragraph',
          text: 'Le premier versement n’est pas immédiat : il y a sept jours d’attente, un différé lié aux congés payés et un autre si vous avez touché plus que le minimum légal. Demandez une simulation à France Travail avant de fixer la date.',
          sourceIds: ['are'],
        },
      ],
      action: {
        label: 'Voir les offres qui vous correspondent',
        href: '/signup',
        note: 'Voyez combien d’offres correspondent à votre profil avant de choisir votre date de départ.',
        signedIn: true,
      },
    },
    {
      id: 'etapes',
      title: 'Signer sans se presser',
      blocks: [
        {
          kind: 'list',
          ordered: true,
          items: [
            'Relisez la date de fin et le montant.',
            'Exigez votre exemplaire signé de la convention.',
            'Notez la fin du délai de rétractation.',
            'Attendez l’homologation avant de rendre le badge.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'Pour revenir sur votre accord, envoyez une lettre recommandée ou remettez-la contre décharge. Aucun motif n’est demandé.',
          sourceIds: ['rc'],
        },
      ],
    },
    {
      id: 'refus',
      title: 'Si l’employeur refuse',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Il n’a pas à se justifier. Vous pouvez reproposer plus tard, avec une autre date. Ne vous mettez pas en faute pour être licencié : une faute grave supprime l’indemnité et laisse une trace. Comparez plutôt avec une démission préparée.',
        },
        {
          kind: 'links',
          items: [
            { label: 'Démission et droit au chômage', href: '/fr/blog/demission-et-chomage' },
          ],
        },
      ],
    },
  ],
  faq: [
    {
      question: 'Est-elle possible en CDD ?',
      answer:
        'Non, elle est réservée au CDI. Un CDD peut prendre fin d’un commun accord par une autre voie.',
    },
    {
      question: 'Et pendant un arrêt maladie ?',
      answer:
        'Oui, si votre consentement est libre. En cas de pression, parlez à un syndicat ou à un avocat avant de signer.',
    },
    {
      question: 'L’employeur peut-il m’y obliger ?',
      answer:
        'Non. Un accord obtenu sous la contrainte peut être annulé par le conseil de prud’hommes.',
    },
    {
      question: 'Que dire au prochain recruteur ?',
      answer: '« Nous nous sommes mis d’accord sur mon départ en avril. » Puis parlez du poste.',
    },
  ],
  sources: [
    {
      id: 'rc',
      title: 'Rupture conventionnelle d’un CDI',
      publisher: 'Service Public',
      url: 'https://www.service-public.gouv.fr/particuliers/vosdroits/F19030',
      date: '2026-12-21',
    },
    {
      id: 'f987',
      title: 'Indemnité de licenciement',
      publisher: 'Service Public',
      url: 'https://www.service-public.gouv.fr/particuliers/vosdroits/F987',
      date: '2026-12-21',
    },
    {
      id: 'unedic',
      title: 'Assurance chômage : ce qui change le 1er septembre 2026',
      publisher: 'Unédic',
      url: 'https://www.unedic.org/actualites/assurance-chomage-ce-qui-change-le-1er-septembre-2026',
      date: '2026-12-21',
    },
    {
      id: 'are',
      title: 'Allocation d’aide au retour à l’emploi',
      publisher: 'Service Public',
      url: 'https://www.service-public.gouv.fr/particuliers/vosdroits/F14860',
      date: '2026-12-21',
    },
  ],
  related: ['demission-et-chomage', 'lettre-de-demission', 'reconversion-a-40-ans'],
  queries: [
    'rupture conventionnelle',
    'rupture conventionnelle indemnité',
    'rupture conventionnelle chômage',
    'rupture conventionnelle délai',
  ],
};
