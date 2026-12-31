import type { AbsenceAnswer, AbsenceCheck, AbsenceTools } from './absentCards';

/**
 * B911: ADP MyJobs отвечает по одной вакансии. Открытая — 200 с названием; снятая, скрытая и
 * несуществующая — 400 «Bad Request» (замер 31.12: на 10 пропавших и 20 опубликованных ни одного
 * ложного). Всё прочее — не ответ.
 */
const HOST = 'myjobs.adp.com';
const SITE = `https://${HOST}/public/staffing/v1/career-site/`;
const VACANCY =
  'https://my.adp.com/myadp_prefix/mycareer/public/staffing/v1/job-requisitions/search-meta/';
const TIMEOUT_MS = 20_000;
const PAUSE_MS = 1000;
/** Запрос на карточку, поэтому пачка мала: такт не должен длиться минутами. */
const BATCH_CARDS = 20;
const SECOND_PASS_MS = 12 * 60 * 60_000;
const CARD_PATH = /^\/([a-z0-9._-]+)\/cx\/job\/([a-z0-9_-]+)$/iu;

async function ask(url: string, headers: Record<string, string>, tools: AbsenceTools) {
  await tools.pause(PAUSE_MS);
  const response = await tools.fetchAdp(url, {
    headers: { Accept: 'application/json', ...headers },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  const body = (await response.json().catch(() => undefined)) as
    Record<string, unknown> | undefined;
  return { status: response.status, body };
}

async function askCards(
  base: string,
  ids: readonly string[],
  tools: AbsenceTools,
): Promise<AbsenceAnswer> {
  const board = base.slice(base.indexOf('|') + 1);
  const site = await ask(SITE + encodeURIComponent(board), {}, tools);
  if (site.status === 429 || site.status === 403) return 'throttled';
  const { orgoid, myJobsToken } = site.body ?? {};
  if (typeof orgoid !== 'string' || typeof myJobsToken !== 'string') return undefined;
  const headers = { orgoid, myjobstoken: myJobsToken };
  const present = new Set<string>();
  const unanswered = new Set<string>();
  for (const card of ids) {
    const id = card.slice(card.indexOf('/') + 1);
    try {
      const { status, body } = await ask(
        `${VACANCY}${encodeURIComponent(id)}?tz=Europe/Moscow`,
        headers,
        tools,
      );
      if (status === 429 || status === 403) return 'throttled';
      if (status === 200 && body?.requisitionTitle) present.add(card);
      else if (status !== 400 || body?.message !== 'Bad Request') unanswered.add(card);
    } catch {
      unanswered.add(card);
    }
  }
  return { present, unanswered };
}

export const ADP_ABSENCE_CHECK: AbsenceCheck = {
  batch: BATCH_CARDS,
  secondPassMs: SECOND_PASS_MS,
  key({ url }) {
    const parsed = URL.parse(url);
    const match = parsed?.hostname === HOST ? CARD_PATH.exec(parsed.pathname) : null;
    if (!match) return undefined;
    // Номер с доской: пропавшая на одной доске может стоять на соседней, спрашивается своя.
    return { base: `${HOST}|${match[1]}`, id: `${match[1]}/${match[2]}` };
  },
  ask: askCards,
};
