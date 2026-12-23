/** B926: слова строки ленты на переведённых главных: место и период суммы. */
import type { TranslatedLanguageCode } from '../../shared/guides/localized';

export interface LocalizedFeedText {
  readonly remote: string;
  readonly office: string;
  readonly from: string;
  readonly upTo: string;
  readonly hour: string;
  readonly month: string;
  readonly year: string;
  readonly areas: Readonly<Record<string, string>>;
}

const shared = { emea: 'EMEA' };

export const LOCALIZED_FEED_TEXT: Readonly<Record<TranslatedLanguageCode, LocalizedFeedText>> = {
  en: {
    remote: 'Remote',
    office: 'On site',
    from: 'from',
    upTo: 'up to',
    hour: 'per hour',
    month: 'per month',
    year: 'per year',
    areas: {
      ...shared,
      europe: 'Europe',
      latam: 'Latin America',
      apac: 'Asia Pacific',
      anywhere: 'Anywhere',
    },
  },
  de: {
    remote: 'Remote',
    office: 'Vor Ort',
    from: 'ab',
    upTo: 'bis',
    hour: 'pro Stunde',
    month: 'pro Monat',
    year: 'pro Jahr',
    areas: {
      ...shared,
      europe: 'Europa',
      latam: 'Lateinamerika',
      apac: 'Asien-Pazifik',
      anywhere: 'Weltweit',
    },
  },
  es: {
    remote: 'En remoto',
    office: 'Presencial',
    from: 'desde',
    upTo: 'hasta',
    hour: 'por hora',
    month: 'al mes',
    year: 'al año',
    areas: {
      ...shared,
      europe: 'Europa',
      latam: 'Latinoamérica',
      apac: 'Asia-Pacífico',
      anywhere: 'Cualquier país',
    },
  },
  fr: {
    remote: 'À distance',
    office: 'Sur site',
    from: 'dès',
    upTo: 'jusqu’à',
    hour: 'par heure',
    month: 'par mois',
    year: 'par an',
    areas: {
      ...shared,
      europe: 'Europe',
      latam: 'Amérique latine',
      apac: 'Asie-Pacifique',
      anywhere: 'Partout dans le monde',
    },
  },
  'pt-br': {
    remote: 'Remoto',
    office: 'Presencial',
    from: 'a partir de',
    upTo: 'até',
    hour: 'por hora',
    month: 'por mês',
    year: 'por ano',
    areas: {
      ...shared,
      europe: 'Europa',
      latam: 'América Latina',
      apac: 'Ásia-Pacífico',
      anywhere: 'Qualquer país',
    },
  },
};
