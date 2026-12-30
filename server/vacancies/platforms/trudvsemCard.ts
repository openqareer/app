import { guardWebFetch } from '../../connectors/publicFetch';
import { asArray, record } from '../jsonVacancyRecord';
import type { LinkProbe, LinkProbeOutcome } from '../linkLivenessProbe';

/**
 * B886: закрыта ли вакансия «Работы России», говорит её карточка в открытом API: у снятой ответ
 * без единой записи (замер 25.12: пустые ответы совпали со страницей «скрыта или удалена
 * работодателем»). Страница портала серверу отвечает 460. Всё остальное — не ответ о вакансии.
 */
const PAGE = /^https:\/\/trudvsem\.ru\/vacancy\/card\/([^/?#]+)\/([^/?#]+)\/?$/u;
const CARD = 'https://opendata.trudvsem.ru/api/v1/vacancies/vacancy';
/** API отвечает по одной вакансии 35–75 с. */
const TIMEOUT_MS = 90_000;

export const isTrudvsemPage = (url: string): boolean => PAGE.test(url);

function verdict(body: unknown): LinkProbeOutcome {
  const answer = record(body);
  const results = record(answer.results);
  if (answer.status === '200') {
    if (asArray(results.vacancies)?.length) return { status: 200 };
    if (record(answer.meta).total === 0 && Object.keys(results).length === 0)
      return { status: 200, pageSignal: 'closed' };
  }
  return { error: 'trudvsem_card_unreadable' };
}

export function createTrudvsemCardProbe(
  options: { readonly fetchImpl?: typeof fetch; readonly timeoutMs?: number } = {},
): LinkProbe {
  const fetchImpl = guardWebFetch(options.fetchImpl ?? fetch);
  return async (url) => {
    const [, company, id] = PAGE.exec(url) ?? [];
    if (!company || !id) return { error: 'trudvsem_card_address' };
    try {
      const response = await fetchImpl(`${CARD}/${company}/${id}`, {
        redirect: 'manual',
        headers: { 'User-Agent': 'openqareer/1.0 (support@openqareer.com)' },
        signal: AbortSignal.timeout(options.timeoutMs ?? TIMEOUT_MS),
      });
      if (response.status !== 200) return { error: `trudvsem_card_status_${response.status}` };
      return verdict(await response.json());
    } catch (error) {
      return { error: error instanceof Error ? error.message : String(error) };
    }
  };
}
