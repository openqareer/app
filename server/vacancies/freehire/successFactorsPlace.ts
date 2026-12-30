import { htmlToFeedText } from '../../connectors/feedText';
import { elementInnerHtml } from '../htmlElement';

/**
 * Место на карточке SuccessFactors, когда разметка не называет ни города, ни страны (B911):
 * видимое поле `.jobGeoLocation`, иначе `streetAddress`. `streetAddress` бывает адресом офиса
 * компании, поэтому он берётся, только когда тот же город стоит в адресе страницы. Неверный город
 * хуже пустого.
 */
const GEO_OPENING =
  /<(span)\b[^<>]{0,400}?\sclass\s*=\s*["'](?:[^"']*\s)?jobGeoLocation(?:\s[^"']*)?["'][^<>]{0,400}>/gi;
const NOT_A_PLACE = /^(?:remote|various(?: locations)?|multiple(?: locations)?)\b/i;

/** Значение без пустых частей; «Remote», «Multiple locations» и одна запятая — не место. */
function place(value: string): string {
  const parts = value
    .split(',')
    .map((part) => part.replace(/\s+/g, ' ').trim())
    .filter((part) => /\p{L}/u.test(part) || /\d/.test(part));
  const first = parts[0] ?? '';
  return /\p{L}/u.test(first) && !NOT_A_PLACE.test(first) && !first.startsWith('+')
    ? parts.join(', ')
    : '';
}

function geoLocations(html: string): string {
  const values = [...html.matchAll(GEO_OPENING)].map((match) => {
    const inner = elementInnerHtml(html, match[1]!, match)?.content ?? '';
    return place(htmlToFeedText(inner));
  });
  return [...new Set(values.filter(Boolean))].join('; ');
}

/** Слова без регистра и диакритики; дефис и прочие знаки разделяют слова. */
function words(value: string): string {
  const plain = value.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
  return ` ${plain
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean)
    .join(' ')} `;
}

/** Название вакансии из адреса `/job/<слова>/<номер>/`: хост компании городом вакансии не считается. */
function slug(pageUrl: string): string {
  try {
    const path = decodeURIComponent(new URL(pageUrl).pathname);
    return /\/job\/([^/]+)/.exec(path)?.[1] ?? '';
  } catch {
    return '';
  }
}

function confirmedByUrl(address: string, pageUrl: string): boolean {
  const city = words(address.split(',')[0] ?? '');
  // Две латинские буквы — код страны или штата, а не город.
  if (/^ [a-z]{0,2} $/.test(city)) return false;
  return words(slug(pageUrl)).includes(city);
}

export function successFactorsPlace(html: string, streetAddress: string, pageUrl?: string): string {
  const geo = geoLocations(html);
  if (geo) return geo;
  const address = place(streetAddress);
  return address && pageUrl && confirmedByUrl(address, pageUrl) ? address : '';
}
