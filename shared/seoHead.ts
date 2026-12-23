/** B569 SEO-03/04: per-page share image and self-hosted Onest hints for public documents. */
import type { SiteLanguageCode } from './siteLanguages';

const SITE_ORIGIN = 'https://openqareer.com';

export type OgImageName =
  | 'home'
  | 'faq'
  | 'tariffs'
  | 'salary-calculator'
  | 'resume'
  | 'interview-questions'
  | 'relocation'
  | 'salaries'
  | 'vacancies';

/** B914: the home, pricing and FAQ pictures of the translated site. */
export type LocalizedOgImageName =
  `${Exclude<SiteLanguageCode, 'ru'>}-${'home' | 'tariffs' | 'faq' | 'interview-questions'}`;

/** Raised with every redraw (`OG_VERSION` in scripts/og/content.mjs): messengers cache by address. */
const OG_IMAGE_VERSION = 'v3';

/** B874: `TRANSLATED_HOME_VERSION` there, the home pictures of the other languages. */
const TRANSLATED_HOME_VERSION = 'v4';

export function ogImageUrl(name: OgImageName | LocalizedOgImageName): string {
  const version = /.-home$/u.test(name) ? TRANSLATED_HOME_VERSION : OG_IMAGE_VERSION;
  return `${SITE_ORIGIN}/og/${name}-${version}.png`;
}

/** Fills the tag, or adds it to `<head>` when the page has none. */
function withMeta(
  html: string,
  attribute: 'property' | 'name',
  key: string,
  value: string,
): string {
  const tag = new RegExp(`(<meta ${attribute}="${key}" content=")[^"]*`, 'u');
  return tag.test(html)
    ? html.replace(tag, (_match, start: string) => `${start}${value}`)
    : html.replace('</head>', () => `<meta ${attribute}="${key}" content="${value}"></head>`);
}

/** Points og:image and twitter:image at the page's own 1200x630 picture. */
export function withOgImage(
  html: string,
  name: OgImageName | LocalizedOgImageName,
  alt?: string,
): string {
  const url = ogImageUrl(name);
  const title = /<meta property="og:title" content="([^"]*)"/u.exec(html)?.[1] ?? '';
  const tags = [
    ['property', 'og:image', url],
    ['property', 'og:image:type', 'image/png'],
    ['property', 'og:image:width', '1200'],
    ['property', 'og:image:height', '630'],
    ['property', 'og:image:alt', alt ?? title],
    ['name', 'twitter:card', 'summary_large_image'],
    ['name', 'twitter:image', url],
  ] as const;
  return tags.reduce(
    (page, [attribute, key, value]) => withMeta(page, attribute, key, value),
    html,
  );
}

const CYRILLIC = 'U+0301,U+0400-045F,U+0490-0491,U+04B0-04B1,U+2116';
const LATIN =
  'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD';

/** Hashed woff2 paths found in the build output, keyed `cyrillic-400`. */
export type OnestFiles = Readonly<Record<string, string>>;

export function onestPreloadLinks(files: OnestFiles): string {
  return ['cyrillic-400', 'cyrillic-600']
    .map((key) => files[key])
    .filter((path): path is string => Boolean(path))
    .map((path) => `<link rel="preload" as="font" type="font/woff2" crossorigin href="${path}">`)
    .join('');
}

export function withOnestPreload(html: string, files: OnestFiles): string {
  const links = onestPreloadLinks(files);
  if (!links || html.includes('as="font"')) return html;
  return html.replace('</title>', () => `</title>${links}`);
}

/** Same faces the bundle ships, for server pages that carry no bundle CSS. */
export function onestFontFaceCss(files: OnestFiles): string {
  return ['cyrillic-400', 'cyrillic-600', 'latin-400', 'latin-600']
    .filter((key) => files[key])
    .map((key) => {
      const [subset, weight] = key.split('-');
      return `@font-face{font-family:Onest;font-style:normal;font-display:swap;font-weight:${weight};src:url(${files[key]}) format("woff2");unicode-range:${subset === 'cyrillic' ? CYRILLIC : LATIN}}`;
    })
    .join('');
}
