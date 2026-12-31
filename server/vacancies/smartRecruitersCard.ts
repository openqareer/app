import type { LinkProbe, LinkProbeOutcome } from './linkLivenessProbe';

/**
 * B911: закрытая вакансия SmartRecruiters отвечает страницей 200 с надписью на языке компании,
 * поэтому открытость спрашивается у открытого API (замер 31.12: закрытые — `active: false`).
 */
const POSTING_PAGE =
  /^https?:\/\/(?:jobs|careers)\.smartrecruiters\.com\/([^/?#]+)\/(\d{6,})(?:[-/?#]|$)/iu;

/** Любой другой адрес их сайта: номера не взять, а страницу читать нечем. */
const ANY_SITE = /^https?:\/\/(?:(?!api\.)[\w-]+\.)*smartrecruiters\.com(?:[:/?#]|$)/iu;

interface Posting {
  readonly active?: unknown;
  readonly postingUrl?: unknown;
  readonly code?: unknown;
}

async function postingOf(response: Response): Promise<Posting> {
  try {
    return ((await response.json()) ?? {}) as Posting;
  } catch {
    return {};
  }
}

/** Всё, что не явное «нет» и не явная «открыта», остаётся неизвестным. */
function outcomeFor(status: number, body: Posting, number: string): LinkProbeOutcome {
  if (status === 404 && body.code === 'RESOURCE_NOT_FOUND') return { status };
  if (status === 200 && body.active === false) return { status, pageSignal: 'closed' };
  if (status === 200 && body.active === true) {
    const current = typeof body.postingUrl === 'string' ? body.postingUrl : '';
    // Старый номер переопубликованной вакансии: API отдаёт уже новое объявление.
    return current && !current.includes(`/${number}`)
      ? { status, pageSignal: 'different_posting' }
      : { status };
  }
  return { error: `SmartRecruiters API: ответ ${status} ничего не говорит о вакансии` };
}

/** Страницы объявлений SmartRecruiters не открываются вовсе; прочие адреса идут в `probe`. */
export function viaSmartRecruitersApi(
  probe: LinkProbe,
  get: (apiUrl: string) => Promise<Response>,
): LinkProbe {
  return async (url) => {
    const [, company, number] = POSTING_PAGE.exec(url) ?? [];
    if (!company || !number) {
      return ANY_SITE.test(url) ? { error: 'SmartRecruiters: в адресе нет номера' } : probe(url);
    }
    try {
      const response = await get(
        `https://api.smartrecruiters.com/v1/companies/${company}/postings/${number}`,
      );
      return outcomeFor(response.status, await postingOf(response), number);
    } catch (error) {
      return { error: error instanceof Error ? error.message : String(error) };
    }
  };
}
