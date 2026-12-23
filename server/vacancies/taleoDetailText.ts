import type { DetailTextSource } from './detailTextSources';
import { htmlToFeedText } from '../connectors/feedText';
import { notACard } from './publicCardPages';

/** B891: доски Oracle Taleo (`ats-taleo-<хост>/<раздел>`); список отдаёт их без текста. */
export const TALEO_SOURCE_PREFIX = 'ats-taleo-';

/**
 * Страница вакансии `/careersection/<раздел>/jobdetail.ftl?job=<номер>` несёт текст в скрипте
 * `fillList('requisitionDescriptionInterface', 'descRequisition', [... '!*!<URL-кодированный HTML>' ...])`;
 * каждый кусок лежит там дважды (страница и история переходов). Замер 20.12: Agnico Eagle MEL01660,
 * robots.txt площадки пуст.
 */
const CHUNK = /'!\*!([^']*)'/g;
/** Тот же список целиком: рядом с кусками лежат поля простым текстом. */
const FIELDS =
  /fillList\('requisitionDescriptionInterface',\s*'descRequisition',\s*\[([\s\S]*?)\]\)/;
const PLAIN = /'(?!!\*!)([^']{60,})'/g;
/** Заголовок письма с откликом, а не часть вакансии. */
const MAIL_SUBJECT = /^Submission for the position/i;
const SENTENCE_WORDS = 10;

/** Знак процента площадка оставляет как есть (`12% and`), без замены кусок не раскодировать. */
function decoded(value: string | undefined): string {
  try {
    return decodeURIComponent((value ?? '').replace(/%(?![0-9a-f]{2})/gi, '%25'));
  } catch {
    return '';
  }
}

/** Оклад с пояснением или условия найма бывают отдельным полем; адреса и названия короче фразы. */
function plainSentences(page: string): string[] {
  const list = FIELDS.exec(page)?.[1] ?? '';
  return [...list.matchAll(PLAIN)]
    .map((match) => decoded(match[1]).trim())
    .filter(
      (value) =>
        !value.includes('<') &&
        !MAIL_SUBJECT.test(value) &&
        value.split(/\s+/).length >= SENTENCE_WORDS,
    );
}

/** Снятая вакансия: та же страница с ответом 200, но имя её другое (с опечаткой площадки). */
const UNAVAILABLE = /id="ftlpageid"[^>]*value="unavai\w*RequisitionPage"/i;

function isTaleoGone(payload: unknown): boolean {
  return typeof payload === 'string' && UNAVAILABLE.test(payload);
}

function readTaleoText(payload: unknown): string {
  if (typeof payload !== 'string' || isTaleoGone(payload)) return '';
  // «Career Section Unavailable» — раздел закрыт на обслуживание: вакансии вернутся вместе с ним.
  if (!payload.includes('requisitionDescriptionInterface')) throw notACard();
  const chunks = [...payload.matchAll(CHUNK)]
    .map((match) => htmlToFeedText(decoded(match[1])).trim())
    .filter((part) => part !== '');
  if (chunks.length === 0) return '';
  const sentences = plainSentences(payload).map((value) => htmlToFeedText(value).trim());
  return [...new Set([...chunks, ...sentences])].join('\n\n');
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
  isGone: isTaleoGone,
  intervalMs: 5_000,
  intervalJitterMs: 3_000,
  throttlePauseMs: 600_000,
  backoffOn403: true,
};
