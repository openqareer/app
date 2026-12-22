import type { SiteContent } from './types';

/** B874 : questions pour des candidats francophones, sans références russes. */
export const FR_FAQ_TOPICS: SiteContent['faq']['topics'] = [
  {
    title: 'Choisir un poste',
    items: [
      {
        question: 'Quel travail choisir si je ne sais pas vers quoi aller ?',
        answer:
          'Partez de ce que vous avez déjà fait. Importez votre CV ou décrivez votre travail, puis comparez les postes qu’il permet de viser au lieu de regarder tout le marché.',
      },
      {
        question: 'Quelles offres correspondent à mon expérience ?',
        answer:
          'Notez les tâches que vous avez traitées et vos résultats sur les trois à cinq dernières années, pas seulement les intitulés de poste. Le même travail porte des noms différents selon les entreprises, cherchez donc aussi par tâches.',
      },
      {
        question: 'Comment savoir à quel niveau postuler ?',
        answer:
          'Comparez vos résultats aux exigences de plusieurs niveaux. Si vous en remplissez la plupart, c’est votre niveau. Si vous les remplissez toutes, vous visez peut-être trop bas.',
      },
      {
        question: 'Pourquoi n’ai-je pas de proposition d’embauche ?',
        answer:
          'Vérifiez trois choses, dans cet ordre : votre CV reprend-il les mots de l’offre, le niveau correspond-il, et vos prétentions dépassent-elles la fourchette ?',
      },
    ],
  },
  {
    title: 'CV',
    items: [
      {
        question: 'Comment rédiger un CV ?',
        answer:
          'Indiquez le poste visé, puis trois à cinq résultats forts et chiffrés, l’expérience de la plus récente à la plus ancienne et les compétences avec les mots des offres. Une ou deux pages.',
      },
      {
        question: 'Qu’est-ce qu’un ATS et comment le passer ?',
        answer:
          'Un logiciel de suivi des candidatures (ATS) rassemble les candidatures et découpe les CV en champs. Ce qui compte le plus : une mise en page simple sur une colonne et les mots des exigences.',
      },
      {
        question: 'Faut-il mettre une photo sur son CV ?',
        answer: 'En France, c’est facultatif. Aux États-Unis et au Royaume-Uni, n’en mettez pas.',
      },
      {
        question: 'Puis-je envoyer le même CV partout ?',
        answer:
          'Oui, mais vous aurez moins de réponses. Pour chaque offre, placez en tête les résultats qui répondent à ses exigences.',
      },
    ],
  },
  {
    title: 'Candidatures',
    items: [
      {
        question: 'La lettre de motivation est-elle nécessaire ?',
        answer:
          'Si l’entreprise la demande, oui. Sinon, une courte lettre aide quand même : pourquoi ce poste, un ou deux résultats qui correspondent, et votre envie d’en parler.',
      },
      {
        question: 'Pourquoi personne ne répond à mes candidatures ?',
        answer:
          'Les recruteurs lisent vite. Sans les mots de l’offre ni chiffres dès le premier écran, une réponse est peu probable. Certaines offres sont aussi déjà pourvues.',
      },
      {
        question: 'Quand relancer ?',
        answer: 'Cinq à sept jours ouvrés après la candidature, en quelques lignes directes.',
      },
    ],
  },
  {
    title: 'Entretien et proposition',
    items: [
      {
        question: 'Qu’est-ce que la méthode STAR ?',
        answer:
          'Une façon de répondre aux questions sur des situations passées : la situation, la tâche, ce que vous avez fait et le résultat, de préférence chiffré.',
      },
      {
        question: 'Comment répondre à « Parlez-moi de vous » ?',
        answer:
          'En une minute environ : ce que vous faites aujourd’hui, deux ou trois résultats utiles pour ce poste, et pourquoi vous êtes là.',
      },
      {
        question: 'Peut-on négocier une proposition ?',
        answer:
          'En général, oui. Appuyez-vous sur les fourchettes du marché et, si vous en avez une, sur une seconde proposition. La prime, la date de début et le télétravail se discutent aussi.',
      },
    ],
  },
  {
    title: 'À propos d’OpenQareer',
    items: [
      {
        question: 'Que comprend la formule gratuite ?',
        answer:
          'Free n’a pas de durée limite et ne demande pas de carte : recommandations de postes, compatibilité pour un poste et 2 candidatures par mois avec CV et lettre adaptés.',
      },
      {
        question: 'Qui envoie les candidatures ?',
        answer:
          'Vous. OpenQareer prépare le CV et la lettre, vous les relisez et vous les envoyez. La candidature automatique est prévue dans Max et n’est pas encore disponible.',
      },
      {
        question: 'Mon employeur saura-t-il que je cherche ?',
        answer:
          'Votre profil n’est visible que par vous. Les entreprises ne reçoivent que les candidatures que vous envoyez.',
      },
      {
        question: 'L’IA invente-t-elle de l’expérience ?',
        answer:
          'Non. Les CV et les lettres sont rédigés à partir des seules données de votre profil, et vous pouvez modifier le texte avant envoi.',
      },
      {
        question: 'Puis-je être remboursé ?',
        answer: 'Oui. Écrivez à support@openqareer.com.',
      },
    ],
  },
];
