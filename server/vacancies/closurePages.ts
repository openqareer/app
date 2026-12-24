/**
 * B891: площадки, где снятая вакансия не отвечает 404, — подтверждением служит их собственный
 * ответ. Замер 23.12 (30 отмеченных и по открытой вакансии на площадке): из 26 закрытых на деле
 * 16 по коду ответа выглядели открытыми. Только для закрывателя: всё непонятное оставляет
 * карточку на месте.
 */
import { guardWebFetch } from '../connectors/publicFetch';
import { oracleCard, oracleDetailUrl, oracleVerdict } from './freehire/oracleBulkDetail';
import { asArray, record } from './jsonVacancyRecord';
import {
  createHttpLinkProbe,
  pagePrefix,
  type LinkProbe,
  type LinkProbeOutcome,
} from './linkLivenessProbe';

const TIMEOUT_MS = 8_000;
/** Второй запрос того же адреса — тоже не чаще раза в секунду. */
const PAUSE_MS = 1_000;

interface ClosedRedirect {
  readonly host: RegExp;
  readonly from: RegExp;
  readonly to: RegExp;
}

const CLOSED_REDIRECTS: readonly ClosedRedirect[] = [
  // Paylocity уводит снятую и выдуманную на свою страницу «не найдено».
  {
    host: /^recruiting\.paylocity\.com$/i,
    from: /^\/recruiting\/jobs\/details\/\d+(?:\/|$)/i,
    to: /^\/recruiting\/jobs\/jobnotfound\/?$/i,
  },
  // HireClick отдаёт вакансию по номеру при любом названии в адресе; на общий список ведут
  // только снятая и выдуманная.
  {
    host: /^[a-z0-9-]+\.hireclick\.com$/i,
    from: /^\/jb\/[^/]+\/view\/\d+\/?$/i,
    to: /^\/jobboard\/?$/i,
  },
];

function redirectSaysClosed(url: string, { status, location }: LinkProbeOutcome): boolean {
  if (!location || !status || status < 300 || status >= 400) return false;
  try {
    const from = new URL(url);
    const to = new URL(location, from);
    return (
      to.host === from.host &&
      CLOSED_REDIRECTS.some(
        (rule) =>
          rule.host.test(from.hostname) &&
          rule.from.test(from.pathname) &&
          rule.to.test(to.pathname),
      )
    );
  } catch {
    return false;
  }
}

interface Collection {
  readonly items: readonly unknown[];
  /** Тело ответа: вердикт по объявлению читает его целиком. */
  readonly body: unknown;
}

type AskCollection = (url: string) => Promise<Collection | undefined>;

function collectionAsker(fetchImpl: typeof fetch): AskCollection {
  return async (url) => {
    const response = await fetchImpl(url, {
      redirect: 'manual',
      headers: { 'User-Agent': 'openqareer/1.0 (support@openqareer.com)' },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (response.status !== 200) {
      await response.body?.cancel().catch(() => {});
      return undefined;
    }
    // Обрезанный или не JSON ответ не разберётся и ничего не подтвердит.
    const body = record(JSON.parse(await pagePrefix(response)));
    const items = asArray(body.items);
    if (!items) return undefined;
    return { items, body };
  };
}

const oracleListUrl = (base: string): string => {
  const [origin, site] = base.split('|');
  return (
    `${origin}/hcmRestApi/resources/latest/recruitingCEJobRequisitions` +
    `?onlyData=true&expand=requisitionList&finder=findReqs;siteNumber=${site},limit=1`
  );
};

/** Номер любой вакансии, которую площадка показывает сейчас. */
async function shownId(base: string, ask: AskCollection): Promise<string | undefined> {
  const list = await ask(oracleListUrl(base));
  const first = asArray(record(list?.items[0]).requisitionList)?.[0];
  const id = String(record(first).Id ?? '');
  return /^[\w-]+$/.test(id) ? id : undefined;
}

/**
 * Страница Oracle отвечает 200 на любой номер. «Нет» — пустой ответ службы объявления, пока та же
 * служба находит вакансию из списка площадки: иначе пустота — это её сбой, и он закрыл бы разом
 * все карточки площадки.
 */
async function askOracle(
  card: { readonly base: string; readonly id: string },
  ask: AskCollection,
  pause: () => Promise<void>,
): Promise<LinkProbeOutcome> {
  const detail = await ask(oracleDetailUrl(card.base, [card.id]));
  if (!detail) return { error: 'oracle: служба объявления не ответила списком' };
  const verdict = oracleVerdict(detail.body);
  if (verdict === 'open') return { status: 200 };
  if (verdict !== 'closed')
    return { error: 'oracle: по ответу объявления не понять, открыто ли оно' };
  await pause();
  const control = await shownId(card.base, ask);
  if (!control) return { error: 'oracle: площадка не показывает других вакансий' };
  await pause();
  const known = await ask(oracleDetailUrl(card.base, [control]));
  return known?.items.length
    ? { status: 200, pageSignal: 'closed' }
    : { error: 'oracle: служба объявления не находит и вакансию из списка' };
}

export interface ClosureProbeOptions {
  readonly fetchImpl?: typeof fetch;
  readonly pause?: () => Promise<void>;
}

const sleep = () =>
  new Promise<void>((done) => {
    setTimeout(done, PAUSE_MS).unref();
  });

/** Проба страницы для закрытия карточки: GET плюс ответы площадок, которые не отвечают 404. */
export function createClosureProbe(options: ClosureProbeOptions = {}): LinkProbe {
  const page = createHttpLinkProbe({ getOnly: true, fetchImpl: options.fetchImpl });
  // Адрес приходит из чужой ленты: имя и ответ DNS проверяются при соединении.
  const ask = collectionAsker(guardWebFetch(options.fetchImpl ?? fetch));
  const pause = options.pause ?? sleep;

  return async (url) => {
    const card = oracleCard(url);
    if (card) {
      try {
        return await askOracle(card, ask, pause);
      } catch (error) {
        return { error: error instanceof Error ? error.message : String(error) };
      }
    }
    const outcome = await page(url);
    return redirectSaysClosed(url, outcome) ? { ...outcome, pageSignal: 'closed' } : outcome;
  };
}
