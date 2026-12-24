import { htmlToFeedText } from '../../connectors/feedText';
import { elementInnerHtml } from '../htmlElement';
import { successFactorsPlace } from './successFactorsPlace';
import { isSuccessFactorsPage, successFactorsText } from './successFactorsText';

/**
 * schema.org JobPosting со страницы вакансии (B641). Перенос `jsonld.go`
 * проекта github.com/strelov1/freehire (MIT, © 2026 freehire contributors):
 * узел ищется в любой форме блока — сам объект, массив узлов, `@graph` или
 * `mainEntity` у WebPage.
 */
export interface JsonLdPosting {
  readonly title: string;
  readonly company: string;
  readonly description: string;
  readonly location: string;
  readonly datePosted: string;
  readonly employmentType?: string;
  readonly remote: boolean;
  readonly identifier: string;
}

type Node = Record<string, unknown>;

const SCRIPT_RE = /<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;

const isNode = (v: unknown): v is Node => typeof v === 'object' && v !== null && !Array.isArray(v);

function isJobPosting(node: Node): boolean {
  const type = node['@type'];
  const types = Array.isArray(type) ? type : [type];
  return types.some((t) => typeof t === 'string' && t.toLowerCase() === 'jobposting');
}

function postingNodes(parsed: unknown): Node[] {
  if (Array.isArray(parsed)) return parsed.filter(isNode).filter(isJobPosting);
  if (!isNode(parsed)) return [];
  if (isJobPosting(parsed)) return [parsed];
  const graph = Array.isArray(parsed['@graph']) ? parsed['@graph'] : [];
  const fromGraph = graph.filter(isNode).filter(isJobPosting);
  if (fromGraph.length > 0) return fromGraph;
  const main = parsed.mainEntity;
  return isNode(main) && isJobPosting(main) ? [main] : [];
}

const str = (v: unknown): string =>
  typeof v === 'string' ? v : typeof v === 'number' ? String(v) : '';
const list = (v: unknown): unknown[] => (Array.isArray(v) ? v : v == null ? [] : [v]);

function placeName(place: unknown): string {
  if (typeof place === 'string') return place;
  if (!isNode(place)) return '';
  return list(place.address)
    .map((address) => {
      if (typeof address === 'string') return address;
      if (!isNode(address)) return '';
      const country = isNode(address.addressCountry)
        ? str(address.addressCountry.name)
        : str(address.addressCountry);
      return [str(address.addressLocality), str(address.addressRegion), country]
        .filter(Boolean)
        .join(', ');
    })
    .filter(Boolean)
    .join('; ');
}

function toPosting(node: Node): JsonLdPosting {
  const org = isNode(node.hiringOrganization)
    ? str(node.hiringOrganization.name)
    : str(node.hiringOrganization);
  const ident = isNode(node.identifier) ? str(node.identifier.value) : str(node.identifier);
  const location = list(node.jobLocation).map(placeName).filter(Boolean).join('; ');
  return {
    title: htmlToFeedText(str(node.title) || str(node.name)).trim(),
    company: htmlToFeedText(org).trim(),
    description: str(node.description),
    location,
    datePosted: str(node.datePosted),
    employmentType: list(node.employmentType).map(str).filter(Boolean).join(', '),
    remote: /telecommute/i.test(str(node.jobLocationType)),
    identifier: ident,
  };
}

/** Управляющие символы (код < 32) внутри строк ломают JSON.parse у части сайтов. */
export function stripControlChars(raw: string): string {
  let out = '';
  for (const ch of raw) out += ch.charCodeAt(0) < 32 ? ' ' : ch;
  return out;
}

/** Каждый JobPosting страницы, в порядке появления. */
export function readJsonLdPostings(html: string): JsonLdPosting[] {
  const out: JsonLdPosting[] = [];
  for (const match of html.matchAll(SCRIPT_RE)) {
    const body = (match[1] ?? '').trim();
    if (!body) continue;
    try {
      // Управляющие символы внутри строк ломают JSON.parse у части сайтов (freehire flexjson).
      const parsed: unknown = JSON.parse(stripControlChars(body));
      out.push(...postingNodes(parsed).map(toPosting));
    } catch {
      // Невалидный блок разметки — не вакансия; остальные блоки страницы читаются.
    }
  }
  return out;
}

/** Дата, которую нельзя прочитать или которая позже завтрашнего дня, датой не считается. */
function pastDate(value: string): string {
  return Date.parse(value) <= Date.now() + 24 * 60 * 60_000 ? value : '';
}

export interface MicrodataOptions {
  /** `false` — дату из атрибута не брать: по ней вакансия снялась бы по возрасту. */
  readonly attributeDate?: boolean;
  /** Адрес страницы: по нему проверяется город из `streetAddress` у SuccessFactors. */
  readonly pageUrl?: string;
}

/** Read one schema.org JobPosting microdata record from a server-rendered detail page. */
export function readJobPostingMicrodata(
  html: string,
  { attributeDate = true, pageUrl }: MicrodataOptions = {},
): JsonLdPosting[] {
  if (!/itemtype=["'][^"']*(?:https?:\/\/)?schema\.org\/JobPosting\b/i.test(html)) return [];
  const field = (property: string): string => {
    const opening = new RegExp(
      `<([a-z][a-z0-9:-]{0,63})(?=[\\s/>])(?=[^<>]{0,4000}?\\bitemprop\\s{0,8}=\\s{0,8}["']${property}["'])[^<>]{0,8000}>`,
      'i',
    ).exec(html);
    if (!opening) return '';
    const tag = opening[1]?.toLowerCase() ?? '';
    // `href` не значение поля: в ссылке адрес, а не название.
    const attribute =
      property === 'datePosted' && !attributeDate
        ? null
        : /(?<![\w-])(?:content|datetime)\s*=\s*(["'])([\s\S]*?)\1/i.exec(opening[0]);
    if (attribute?.[2]) return htmlToFeedText(attribute[2]).trim();
    if (tag === 'meta' || tag === 'link') return '';
    // SuccessFactors вкладывает `span` в `span`: первый закрывающий тег обрывал текст на первой фразе.
    const whole = elementInnerHtml(html, tag, opening)?.content;
    if (whole !== undefined) return htmlToFeedText(whole).trim();
    // Тег не закрыт: берём текст до первого закрывающего, иначе поле и сама вакансия пропали бы.
    const rest = html.slice(opening.index + opening[0].length);
    const end = rest.search(new RegExp(`</${tag}\\s*>`, 'i'));
    return end < 0 ? '' : htmlToFeedText(rest.slice(0, end)).trim();
  };
  const title = field('title');
  if (!title) return [];
  const successFactors = isSuccessFactorsPage(html);
  const location =
    [field('addressLocality'), field('addressRegion'), field('addressCountry')]
      .filter(Boolean)
      .join(', ') ||
    (successFactors ? successFactorsPlace(html, field('streetAddress'), pageUrl) : '');
  return [
    {
      title,
      company: field('hiringOrganization'),
      description:
        (successFactors ? successFactorsText(html) : '') ||
        field('description') ||
        title,
      location,
      datePosted: pastDate(field('datePosted')),
      remote: /remote|telecommute/i.test(`${title} ${location} ${field('jobLocationType')}`),
      identifier: field('identifier'),
    },
  ];
}
