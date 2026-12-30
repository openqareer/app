import { readBoundedBytes, readBoundedText } from '../connectors/readBoundedJson';
import { syncSourceId } from './syncStages';

/**
 * B911: ответ площадки читался без предела и целиком лежал в памяти обслуживания (26.12 — до
 * 1,6 ГБ буферов за две минуты). Чтение идёт по ходу и обрывается на пределе ошибкой: пустым или
 * дочитанным списком такой ответ стать не может. Крупные ответы называются в журнале.
 */
export const RESPONSE_LIMIT_BYTES = 64 * 1024 * 1024;
export const RESPONSE_LOG_BYTES = 8 * 1024 * 1024;

let limit = RESPONSE_LIMIT_BYTES;
let logFrom = RESPONSE_LOG_BYTES;

/** Только для тестов: без аргументов возвращает рабочие значения. */
export function setResponseLimits(limitBytes?: number, logBytes?: number): void {
  limit = limitBytes ?? RESPONSE_LIMIT_BYTES;
  logFrom = logBytes ?? RESPONSE_LOG_BYTES;
}

/** Адрес без параметров: в них бывают ключи и запросы поиска. */
function bare(url: string): string {
  return URL.canParse(url) ? `${new URL(url).origin}${new URL(url).pathname}` : '';
}

export function noteLargeResponse(url: string, bytes: number, unpacked = false): void {
  if (bytes <= logFrom) return;
  console.info(
    JSON.stringify({
      msg: 'vacancy-response-large',
      sourceId: syncSourceId(),
      url: bare(url),
      bytes,
      ...(unpacked ? { unpacked } : {}),
      ...(bytes > limit ? { refused: true } : {}),
    }),
  );
}

export async function readVacancyBytes(response: Response, url: string): Promise<Uint8Array> {
  return readBoundedBytes(response, limit, (bytes) => noteLargeResponse(url, bytes));
}

export async function readVacancyText(response: Response, url: string): Promise<string> {
  // Ответ без тела (204, заглушка) читается как прежде.
  if (!response.body?.getReader) return response.text();
  return readBoundedText(response, limit, (bytes) => noteLargeResponse(url, bytes));
}
