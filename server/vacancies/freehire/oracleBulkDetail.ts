import { htmlToFeedText } from '../../connectors/feedText';
import type { BulkDetail } from '../detailTextSources';
import { asArray, record, text } from '../jsonVacancyRecord';

const CARD_PATH = /^\/hcmUI\/CandidateExperience\/[A-Za-z-]+\/sites\/([\w-]+)\/job\/([^/]+)$/;
/** Площадки Oracle на своём домене: тот же API, замер 25.12 (Dell, 659 открытых). */
const OWN_DOMAINS: ReadonlySet<string> = new Set(['enterpriseplatform.dell.com']);
/** Номера бывают со скобками и пробелом (замер 25.12); эти знаки сломали бы запрос пачки. */
const UNSAFE_ID = /["',\\]|\p{Cc}/u;
const TEXT_KEYS = [
  'ExternalDescriptionStr',
  'ExternalResponsibilitiesStr',
  'ExternalQualificationsStr',
] as const;
/** Разделы страницы о самой компании: льготы, условия, кто она. Без описания роли это не текст вакансии. */
const COMPANY_KEYS = ['CorporateDescriptionStr', 'OrganizationDescriptionStr'] as const;

/** Замер 22.12, 10 площадок по 50 номеров: вернулись 496 из 500, ответ до 1,7 МБ за 4–7 с. */
const BULK_SIZE = 50;

/** Площадка и номер объявления из публичной ссылки; чужой хост не принимается. */
export function oracleCard(url: string): { base: string; id: string } | undefined {
  try {
    const parsed = new URL(url);
    const match = parsed.pathname.match(CARD_PATH);
    const oracle = parsed.hostname.endsWith('.oraclecloud.com') || OWN_DOMAINS.has(parsed.hostname);
    if (parsed.protocol !== 'https:' || !oracle || !match) return undefined;
    const id = decodeURIComponent(match[2]!);
    if (UNSAFE_ID.test(id)) return undefined;
    return { base: `${parsed.origin}|${match[1]}`, id };
  } catch {
    return undefined;
  }
}

export function oracleDetailUrl(base: string, ids: readonly string[]): string {
  const [origin, site] = base.split('|');
  const limit = ids.length > 1 ? `&limit=${BULK_SIZE}` : '';
  return (
    `${origin}/hcmRestApi/resources/latest/recruitingCEJobRequisitionDetails` +
    `?expand=all&onlyData=true${limit}&finder=ById;Id=%22${ids.map((id) => encodeURIComponent(id)).join('%2C')}%22,siteNumber=${site}`
  );
}

function sections(item: unknown, keys: readonly string[]): string[] {
  const d = record(item);
  return keys.map((key) => htmlToFeedText(text(d[key])).trim()).filter((part) => part !== '');
}

export function oracleText(item: unknown): string {
  const role = sections(item, TEXT_KEYS);
  if (role.length === 0) return '';
  // Часть работодателей повторяет рассказ о компании в самом описании.
  const company = sections(item, COMPANY_KEYS).filter(
    (part) => !role.some((section) => section.includes(part)),
  );
  return [...new Set([...role, ...company])].join('\n\n');
}

/**
 * Одно определение на дочитку и закрыватель (замер 24.12): пустой полный список — объявление
 * закрыто; есть `ExternalPostedStartDate` и срок `ExternalPostedEndDate` не прошёл — открыто; всё
 * остальное ничего не говорит.
 */
export function oracleVerdict(
  payload: unknown,
  nowMs: number = Date.now(),
): 'closed' | 'open' | 'unknown' {
  const body = record(payload);
  const items = asArray(body.items);
  if (!items) return 'unknown';
  if (items.length === 0) return body.count === 0 && body.hasMore === false ? 'closed' : 'unknown';
  const card = record(items[0]);
  if (!text(card.ExternalPostedStartDate)) return 'unknown';
  return Date.parse(text(card.ExternalPostedEndDate)) < nowMs ? 'unknown' : 'open';
}

export const ORACLE_BULK: BulkDetail = {
  size: BULK_SIZE,
  key: (vacancy) => oracleCard(vacancy.url),
  url: oracleDetailUrl,
  verdict: oracleVerdict,
  read: (payload) => {
    const items = asArray(record(payload).items);
    if (!items) return undefined;
    return {
      truncated: record(payload).hasMore === true,
      // Разбор HTML — по требованию, порциями записи: иначе 50 карточек держат цикл разом.
      texts: new Map(items.map((item) => [text(record(item).Id), () => oracleText(item)])),
    };
  },
};
