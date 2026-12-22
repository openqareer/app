/** B926: подписи карточки ленты на переведённых главных. */
import type { TranslatedLanguageCode } from '../../shared/guides/localized';

export interface LocalizedFeedText {
  readonly label: string;
  /** Стоит после числа. */
  readonly fresh: string;
  /** Стоит после числа. */
  readonly sources: string;
  readonly remote: string;
  readonly office: string;
  readonly from: string;
  readonly upTo: string;
  readonly hour: string;
  readonly month: string;
  readonly year: string;
  readonly alerts: string;
  readonly all: string;
  readonly areas: Readonly<Record<string, string>>;
}

const shared = { emea: 'EMEA' };

export const LOCALIZED_FEED_TEXT: Readonly<Record<TranslatedLanguageCode, LocalizedFeedText>> = {
  en: {
    label: 'New vacancies from the open catalog',
    fresh: 'new in the last 24 hours',
    sources: 'sources',
    remote: 'Remote',
    office: 'On site',
    from: 'from',
    upTo: 'up to',
    hour: 'per hour',
    month: 'per month',
    year: 'per year',
    alerts: 'Send me new ones for my profession',
    all: 'All vacancies',
    areas: {
      ...shared,
      europe: 'Europe',
      latam: 'Latin America',
      apac: 'Asia Pacific',
      anywhere: 'Anywhere',
    },
  },
  de: {
    label: 'Neue Stellen aus dem offenen Katalog',
    fresh: 'neue in den letzten 24 Stunden',
    sources: 'Quellen',
    remote: 'Remote',
    office: 'Vor Ort',
    from: 'ab',
    upTo: 'bis',
    hour: 'pro Stunde',
    month: 'pro Monat',
    year: 'pro Jahr',
    alerts: 'Neue Stellen für meinen Beruf zusenden',
    all: 'Alle Stellen',
    areas: {
      ...shared,
      europe: 'Europa',
      latam: 'Lateinamerika',
      apac: 'Asien-Pazifik',
      anywhere: 'Weltweit',
    },
  },
  es: {
    label: 'Vacantes nuevas del catálogo abierto',
    fresh: 'nuevas en las últimas 24 horas',
    sources: 'fuentes',
    remote: 'En remoto',
    office: 'Presencial',
    from: 'desde',
    upTo: 'hasta',
    hour: 'por hora',
    month: 'al mes',
    year: 'al año',
    alerts: 'Enviarme las nuevas de mi profesión',
    all: 'Todas las vacantes',
    areas: {
      ...shared,
      europe: 'Europa',
      latam: 'Latinoamérica',
      apac: 'Asia-Pacífico',
      anywhere: 'Cualquier país',
    },
  },
  fr: {
    label: 'Nouvelles offres du catalogue ouvert',
    fresh: 'nouvelles sur les dernières 24 heures',
    sources: 'sources',
    remote: 'À distance',
    office: 'Sur site',
    from: 'dès',
    upTo: 'jusqu’à',
    hour: 'par heure',
    month: 'par mois',
    year: 'par an',
    alerts: 'Recevoir les nouvelles offres de mon métier',
    all: 'Toutes les offres',
    areas: {
      ...shared,
      europe: 'Europe',
      latam: 'Amérique latine',
      apac: 'Asie-Pacifique',
      anywhere: 'Partout dans le monde',
    },
  },
  'pt-br': {
    label: 'Vagas novas do catálogo aberto',
    fresh: 'novas nas últimas 24 horas',
    sources: 'fontes',
    remote: 'Remoto',
    office: 'Presencial',
    from: 'a partir de',
    upTo: 'até',
    hour: 'por hora',
    month: 'por mês',
    year: 'por ano',
    alerts: 'Receber as novas da minha profissão',
    all: 'Todas as vagas',
    areas: {
      ...shared,
      europe: 'Europa',
      latam: 'América Latina',
      apac: 'Ásia-Pacífico',
      anywhere: 'Qualquer país',
    },
  },
};
