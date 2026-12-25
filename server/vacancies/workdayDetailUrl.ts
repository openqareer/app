import { detailTextSourceFor } from './detailTextSources';
import { WORKDAY_SOURCE_PREFIX } from './workdayBoardSources';

export function isWorkdaySource(sourceId: string): boolean {
  return sourceId.startsWith(WORKDAY_SOURCE_PREFIX);
}

/**
 * Публичная ссылка `https://<host>/<site>/job/...` → адрес cxs. Тенант берётся
 * из id источника, хост обязан быть `*.myworkdayjobs.com`: иначе запрос ушёл бы
 * туда, куда указала чужая запись.
 */
export function workdayDetailUrl(sourceId: string, publicUrl: string): string | undefined {
  if (!isWorkdaySource(sourceId)) return undefined;
  return detailTextSourceFor(sourceId)?.detailUrl(sourceId, { url: publicUrl });
}

export function readWorkdayDescription(payload: unknown): string {
  return detailTextSourceFor(WORKDAY_SOURCE_PREFIX)?.readText(payload) ?? '';
}
