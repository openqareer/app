import type { DetailTextSource } from './detailTextSources';
import { htmlToFeedText } from '../connectors/feedText';

/** B891: доски Oracle Taleo (`ats-taleo-<хост>/<раздел>`); список отдаёт их без текста. */
export const TALEO_SOURCE_PREFIX = 'ats-taleo-';

/**
 * Страница вакансии `/careersection/<раздел>/jobdetail.ftl?job=<номер>` несёт текст в скрипте
 * `fillList('requisitionDescriptionInterface', 'descRequisition', [... '!*!<URL-кодированный HTML>' ...])`;
 * каждый кусок лежит там дважды (страница и история переходов). Замер 20.12: Agnico Eagle MEL01660,
 * robots.txt площадки пуст.
 */
const CHUNK = /'!\*!([^']*)'/g;

function readTaleoText(payload: unknown): string {
  if (typeof payload !== 'string') return '';
  const seen = new Set<string>();
  const parts: string[] = [];
  for (const match of payload.matchAll(CHUNK)) {
    let html: string;
    try {
      html = decodeURIComponent(match[1] ?? '');
    } catch {
      continue;
    }
    const text = htmlToFeedText(html).trim();
    if (!text || seen.has(text)) continue;
    seen.add(text);
    parts.push(text);
  }
  return parts.join('\n\n');
}

export const TALEO_DETAIL: DetailTextSource = {
  format: 'html',
  threadPace: { id: 'ats-taleo', perTick: 3 },
  detailUrl: (_sourceId, vacancy) => {
    try {
      const url = new URL(vacancy.url);
      return url.protocol === 'https:' &&
        url.hostname.endsWith('.taleo.net') &&
        /^\/careersection\/[^/]+\/jobdetail\.ftl$/u.test(url.pathname) &&
        url.searchParams.get('job')
        ? url.toString()
        : undefined;
    } catch {
      return undefined;
    }
  },
  readText: readTaleoText,
  intervalMs: 5_000,
  intervalJitterMs: 3_000,
  throttlePauseMs: 600_000,
  backoffOn403: true,
};
