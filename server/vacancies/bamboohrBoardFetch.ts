import { publicFetch } from '../connectors/publicFetch';
import { mapWithConcurrency } from './boundedConcurrency';
import { record, text } from './jsonVacancyRecord';
import { withRequestTimeout } from './requestTimeout';

/**
 * B628: список BambooHR (`/careers/list`) не несёт даты публикации, а без неё
 * фильтр свежести отбрасывает все вакансии доски (прод 10.11: 2 доски, 0 в
 * пуле при 5 и 13 в ленте). Дата берётся из карточки `/careers/<id>/detail`; там же
 * лежит полный текст вакансии, которого в списке тоже нет (B886).
 */
const BAMBOOHR_TIMEOUT_MS = 45_000;
const DETAIL_CONCURRENCY = 4;

type Fetch = typeof fetch;

async function getJson(fetchImpl: Fetch, url: string): Promise<unknown> {
  return withRequestTimeout(BAMBOOHR_TIMEOUT_MS, async (signal) => {
    const res = await fetchImpl(url, { signal, headers: { Accept: 'application/json' } });
    if (!res.ok) throw new Error(`vacancy_source_unreachable: ${res.status}`);
    return res.json() as Promise<unknown>;
  });
}

interface BamboohrDetail {
  readonly datePosted?: string;
  readonly fullDescription?: string;
}

function detailOf(payload: unknown): BamboohrDetail {
  const opening = record(record(record(payload).result).jobOpening);
  return {
    datePosted: text(opening.datePosted) || undefined,
    fullDescription: text(opening.description).trim() || undefined,
  };
}

/** Лента доски с датой и текстом в каждой записи; карточка без ответа их не даёт. */
export async function fetchBamboohrBoard(
  board: string,
  fetchImpl: Fetch = publicFetch,
): Promise<unknown> {
  const list = (await getJson(fetchImpl, `https://${board}.bamboohr.com/careers/list`)) as {
    result?: unknown;
  };
  const items = Array.isArray(list?.result) ? (list.result as Record<string, unknown>[]) : [];
  const dated = await mapWithConcurrency(items, DETAIL_CONCURRENCY, async (item) => {
    const id = typeof item.id === 'string' || typeof item.id === 'number' ? String(item.id) : '';
    if (!id) return item;
    try {
      const detail = await getJson(fetchImpl, `https://${board}.bamboohr.com/careers/${id}/detail`);
      return { ...item, ...detailOf(detail) };
    } catch {
      return item;
    }
  });
  return { ...list, result: dated };
}
