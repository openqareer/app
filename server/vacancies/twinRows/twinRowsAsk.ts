import { asksToWait, type WorkdayDetailFetch } from '../detailFetch';
import { oracleCard, oracleDetailUrl, oracleVerdict } from '../freehire/oracleBulkDetail';
import { asArray, record } from '../jsonVacancyRecord';
import type { TwinGroup } from './twinRowsPlan';

/** Oracle отвечает не больше чем по 50 номерам за раз; номер узла открывается через любой его сайт. */
export const ASK_NUMBERS = 50;

export type OpenAnswer = ReadonlySet<string> | 'throttled' | 'no-answer';

/**
 * Какие вакансии площадка сейчас показывает открытыми. Молчание, отказ, пустая дата начала и
 * прошедший срок открытой вакансию не делают: такие строки остаются на месте.
 */
export async function askOpen(
  fetchDetail: WorkdayDetailFetch,
  groups: readonly TwinGroup[],
): Promise<OpenAnswer> {
  const base = oracleCard(groups[0]?.keeper.url ?? '')?.base;
  if (!base) return 'no-answer';
  const url = oracleDetailUrl(
    base,
    groups.map((group) => group.number),
  );
  try {
    const response = await fetchDetail(url, 'json');
    if (asksToWait(response, true)) return 'throttled';
    if (response.status !== 200) return 'no-answer';
    const items = asArray(record(response.payload).items);
    if (!items) return 'no-answer';
    return new Set(
      items
        .filter((item) => oracleVerdict({ items: [item] }) === 'open')
        .map((item) => String(record(item).Id)),
    );
  } catch {
    return 'no-answer';
  }
}
