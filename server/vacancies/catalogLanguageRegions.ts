/**
 * B918: города и страны каталога для каждого языка. Слаг берётся из списков базы, название — на
 * языке страницы. Город показывается, только когда у него есть список. `aliases` — другое
 * написание того же города в базе.
 */
import type { SiteLanguageCode } from '../../shared/siteLanguages';

export type CatalogLanguage = Exclude<SiteLanguageCode, 'ru'>;

export const CATALOG_LANGUAGES: readonly CatalogLanguage[] = ['en', 'de', 'es', 'pt-br', 'fr'];

export interface LanguagePlace {
  readonly slug: string;
  readonly name: string;
  readonly aliases?: readonly string[];
}

const place = (slug: string, name: string, ...aliases: string[]): LanguagePlace => ({
  slug,
  name,
  ...(aliases.length > 0 ? { aliases } : {}),
});

export const REMOTE_SLUG = 'remote';

export const LANGUAGE_PLACES: Readonly<Record<CatalogLanguage, readonly LanguagePlace[]>> = {
  en: [
    place(REMOTE_SLUG, 'Remote'),
    place('new-york', 'New York'),
    place('london', 'London'),
    place('san-francisco', 'San Francisco'),
    place('chicago', 'Chicago'),
    place('toronto', 'Toronto'),
    place('austin', 'Austin'),
    place('los-angeles', 'Los Angeles'),
    place('boston', 'Boston'),
    place('seattle', 'Seattle'),
    place('dublin', 'Dublin'),
    place('sydney', 'Sydney'),
    place('vancouver', 'Vancouver'),
    place('manchester', 'Manchester'),
    place('melbourne', 'Melbourne'),
    place('bengaluru', 'Bengaluru', 'bangalore'),
  ],
  de: [
    place(REMOTE_SLUG, 'Remote'),
    place('berlin', 'Berlin'),
    place('munich', 'München'),
    place('hamburg', 'Hamburg'),
    place('frankfurt-am-main', 'Frankfurt am Main', 'frankfurt'),
    place('cologne', 'Köln'),
    place('stuttgart', 'Stuttgart'),
    place('vienna', 'Wien'),
    place('hannover', 'Hannover', 'hanover'),
    place('dresden', 'Dresden'),
    place('bremen', 'Bremen'),
    place('zurich', 'Zürich'),
    place('leipzig', 'Leipzig'),
    place('essen', 'Essen'),
    place('dortmund', 'Dortmund'),
    place('dusseldorf', 'Düsseldorf', 'duesseldorf'),
    place('nuremberg', 'Nürnberg'),
    place('deutschland', 'Deutschland'),
    place('schweiz', 'Schweiz'),
  ],
  es: [
    place(REMOTE_SLUG, 'Remoto'),
    place('madrid', 'Madrid'),
    place('barcelona', 'Barcelona'),
    place('mexico-city', 'Ciudad de México', 'ciudad-de-mexico'),
    place('buenos-aires', 'Buenos Aires'),
    place('colombia', 'Colombia'),
    place('lima', 'Lima'),
    place('peru', 'Perú'),
    place('santiago', 'Santiago de Chile', 'santiago-de-chile'),
    place('monterrey', 'Monterrey'),
    place('valencia', 'Valencia'),
    place('guadalajara', 'Guadalajara'),
    place('bogota', 'Bogotá'),
    place('montevideo', 'Montevideo'),
    place('quito', 'Quito'),
    place('seville', 'Sevilla'),
    place('medellin', 'Medellín'),
    place('bilbao', 'Bilbao'),
    place('malaga', 'Málaga'),
  ],
  'pt-br': [
    place(REMOTE_SLUG, 'Remoto'),
    place('rio-de-janeiro', 'Rio de Janeiro'),
    place('belo-horizonte', 'Belo Horizonte'),
    place('porto-alegre', 'Porto Alegre'),
    place('campinas', 'Campinas'),
    place('curitiba', 'Curitiba'),
    place('fortaleza', 'Fortaleza'),
    place('brasil', 'Brasil'),
    place('sao-paulo', 'São Paulo'),
    place('salvador', 'Salvador'),
    place('recife', 'Recife'),
    place('lisbon', 'Lisboa'),
    place('porto', 'Porto'),
    place('brasilia', 'Brasília'),
    place('florianopolis', 'Florianópolis'),
  ],
  fr: [
    place(REMOTE_SLUG, 'Télétravail'),
    place('paris', 'Paris'),
    place('montreal', 'Montréal'),
    place('lyon', 'Lyon'),
    place('brussels', 'Bruxelles', 'bruxelles'),
    place('toulouse', 'Toulouse'),
    place('geneva', 'Genève', 'geneve'),
    place('marseille', 'Marseille'),
    place('nantes', 'Nantes'),
    place('bordeaux', 'Bordeaux'),
    place('lille', 'Lille'),
    place('lausanne', 'Lausanne'),
    place('montpellier', 'Montpellier'),
    place('strasbourg', 'Strasbourg'),
    place('rennes', 'Rennes'),
    place('nice', 'Nice'),
    place('grenoble', 'Grenoble'),
  ],
};

/** Город языка по его слагу или другому написанию. */
export function languagePlace(code: CatalogLanguage, slug: string): LanguagePlace | undefined {
  return LANGUAGE_PLACES[code].find(
    (item) => item.slug === slug || item.aliases?.includes(slug) === true,
  );
}

export const slugsOf = (item: LanguagePlace): readonly string[] => [
  item.slug,
  ...(item.aliases ?? []),
];

/** Валюта фильтра «Зарплата от» на странице языка. */
export const FILTER_CURRENCY: Readonly<Record<CatalogLanguage, string>> = {
  en: 'USD',
  de: 'EUR',
  es: 'EUR',
  'pt-br': 'BRL',
  fr: 'EUR',
};

export const CURRENCY_SIGN: Readonly<Record<string, string>> = { USD: '$', EUR: '€', BRL: 'R$' };

/** Валюта страны города или страны из списков: в ней на странице языка идёт медиана. */
const CURRENCY_PLACES: Readonly<Record<string, readonly string[]>> = {
  USD: [
    'new-york',
    'san-francisco',
    'chicago',
    'austin',
    'los-angeles',
    'boston',
    'seattle',
    'quito',
  ],
  EUR: [
    'dublin',
    'berlin',
    'munich',
    'hamburg',
    'frankfurt-am-main',
    'cologne',
    'stuttgart',
    'vienna',
    'hannover',
    'dresden',
    'bremen',
    'leipzig',
    'essen',
    'dortmund',
    'dusseldorf',
    'nuremberg',
    'deutschland',
    'madrid',
    'barcelona',
    'valencia',
    'seville',
    'bilbao',
    'malaga',
    'lisbon',
    'porto',
    'paris',
    'lyon',
    'brussels',
    'toulouse',
    'marseille',
    'nantes',
    'bordeaux',
    'lille',
    'montpellier',
    'strasbourg',
    'rennes',
    'nice',
    'grenoble',
  ],
  GBP: ['london', 'manchester'],
  CHF: ['zurich', 'schweiz', 'geneva', 'lausanne'],
  CAD: ['toronto', 'vancouver', 'montreal'],
  AUD: ['sydney', 'melbourne'],
  INR: ['bengaluru'],
  BRL: [
    'rio-de-janeiro',
    'belo-horizonte',
    'porto-alegre',
    'campinas',
    'curitiba',
    'fortaleza',
    'brasil',
    'sao-paulo',
    'salvador',
    'recife',
    'brasilia',
    'florianopolis',
  ],
  MXN: ['mexico-city', 'monterrey', 'guadalajara'],
  ARS: ['buenos-aires'],
  COP: ['colombia', 'bogota', 'medellin'],
  PEN: ['lima', 'peru'],
  CLP: ['santiago'],
  UYU: ['montevideo'],
};

export function placeCurrency(slug: string): string | undefined {
  return Object.keys(CURRENCY_PLACES).find((currency) => CURRENCY_PLACES[currency]!.includes(slug));
}
