import { guardWebFetch } from '../../connectors/publicFetch';
import { record } from '../jsonVacancyRecord';
import type { LinkProbe, LinkProbeOutcome } from '../linkLivenessProbe';
import { FEED_USER_AGENT } from '../freehire/feedClient';

/**
 * B886: закрыта ли вакансия MyCareersFuture, говорит её карточка в API (замер 25.12: 10 открытых —
 * `Open` и `Re-open`, 10 снятых — `Closed`, выдуманный номер — 404 «not found»). `deletedAt` не
 * признак: у открытых заново он заполнен. Всё остальное — не ответ о вакансии.
 */
const PAGE = /^https:\/\/www\.mycareersfuture\.gov\.sg\/job\/([0-9a-f]+)\/?$/u;
const CARD = 'https://api.mycareersfuture.gov.sg/v2/jobs';
const TIMEOUT_MS = 30_000;
const NOT_FOUND = /uuid is not found/iu;
const OPEN_STATUSES: ReadonlySet<string> = new Set(['open', 're-open']);

export const isMyCareersFuturePage = (url: string): boolean => PAGE.test(url);

function verdict(status: number, body: unknown): LinkProbeOutcome {
  const answer = record(body);
  if (status === 404) {
    return NOT_FOUND.test(String(answer.message ?? ''))
      ? { status: 404 }
      : { error: 'mcf_card_unreadable' };
  }
  if (status !== 200) return { error: `mcf_card_status_${status}` };
  const jobStatus = String(record(answer.status).jobStatus ?? '').toLowerCase();
  if (jobStatus === 'closed') return { status: 200, pageSignal: 'closed' };
  return OPEN_STATUSES.has(jobStatus) ? { status: 200 } : { error: 'mcf_card_unreadable' };
}

export function createMyCareersFutureCardProbe(
  options: { readonly fetchImpl?: typeof fetch; readonly timeoutMs?: number } = {},
): LinkProbe {
  const fetchImpl = guardWebFetch(options.fetchImpl ?? fetch);
  return async (url) => {
    const [, uuid] = PAGE.exec(url) ?? [];
    if (!uuid) return { error: 'mcf_card_address' };
    try {
      const response = await fetchImpl(`${CARD}/${uuid}`, {
        redirect: 'manual',
        headers: { 'User-Agent': FEED_USER_AGENT, Accept: 'application/json' },
        signal: AbortSignal.timeout(options.timeoutMs ?? TIMEOUT_MS),
      });
      return verdict(response.status, await response.json());
    } catch (error) {
      return { error: error instanceof Error ? error.message : String(error) };
    }
  };
}
