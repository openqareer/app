/**
 * B622: места в волне опроса по ярусам. До 09.11 волна брала 12 первых по
 * ярусу, и сотни каналов компаний (ярус 1) не пускали агрегаторы (ярус 3) —
 * общий поиск LinkedIn не опрашивался с 11:01 UTC. Теперь у каждого яруса
 * своя квота, несъеденные места отдаются по общему порядку.
 */
export type ChannelTier = 1 | 2 | 3;

export const WAVE_TIER_QUOTA: Readonly<Record<ChannelTier, number>> = { 1: 6, 2: 3, 3: 3 };

export function pickWave<T>(
  sorted: readonly T[],
  limit: number,
  tierOf: (item: T) => ChannelTier,
  quota: Readonly<Record<ChannelTier, number>> = WAVE_TIER_QUOTA,
): T[] {
  const used: Record<ChannelTier, number> = { 1: 0, 2: 0, 3: 0 };
  const first = sorted.filter((item) => {
    const tier = tierOf(item);
    if (used[tier] >= quota[tier]) return false;
    used[tier] += 1;
    return true;
  });
  const chosen = new Set(first.slice(0, limit));
  const rest = sorted.filter((item) => !chosen.has(item)).slice(0, limit - chosen.size);
  return sorted.filter((item) => chosen.has(item) || rest.includes(item));
}

/**
 * B628: каналы компаний (ярус 1 — свой сайт, затем ATS) идут отдельной
 * полосой волны. Шесть мест на ~2 000 каналов давали обход за сутки; теперь
 * полоса берёт до COMPANY_LANE_LIMIT каналов, но не больше
 * COMPANY_LANE_PER_HOST на один хост (все доски Greenhouse — один API).
 */
/** B903: сколько каналов компаний полоса берёт за такт (на проде 21.12 было 96 ≈ 1 000 обходов в час). */
export const COMPANY_LANE_LIMIT = 288;
/**
 * B903: сколько от начала такта полоса ещё начинает новые опросы. Такт идёт каждые
 * 5 минут и не накладывается на предыдущий: начатые опросы доживают свой потолок
 * (COMPANY_LANE_SOURCE_TIMEOUT_MS), остаток ждёт следующего такта.
 */
export const COMPANY_LANE_START_BUDGET_MS = 240_000;
export const COMPANY_LANE_PER_HOST = 3;
export const COMPANY_LANE_CONCURRENCY = 24;
/**
 * B628: публичный JSON-API сервиса (все доски Greenhouse — один хост) держит
 * десятки запросов; при 3 на хост сервис получал 36 опросов в час.
 */
export const ATS_SERVICE_PER_HOST = 16;
const ATS_API_HOST =
  /(?:^|\.)(?:greenhouse\.io|lever\.co|ashbyhq\.com|workable\.com|smartrecruiters\.com|recruitee\.com|personio\.(?:de|com)|pinpointhq\.com|breezy\.hr|bamboohr\.com|teamtailor\.com|myworkdayjobs\.com)$/;

/**
 * B903: ATS, где все доски — один хост (paylocity, join, paycor, adp, hireology, ukg, zoho).
 * 3 опроса на такт давали paylocity 860 в сутки на 12 тыс. досок; поднимаем осторожно, до 8,
 * и при ответе 429 хост отдыхает (HOST_RATE_LIMIT_PAUSE_MS).
 */
export const ATS_SINGLE_HOST_PER_HOST = 8;
export const HOST_RATE_LIMIT_PAUSE_MS = 15 * 60_000;
const ATS_SINGLE_HOST =
  /(?:^|\.)(?:paylocity\.com|join\.com|recruitingbypaycor\.com|adp\.com|hireology\.com|ultipro\.com|ukg\.com|zohorecruit\.[a-z.]+|recruit\.zoho\.[a-z.]+)$/;

export function companyLanePerHost(host: string): number {
  if (ATS_API_HOST.test(host)) return ATS_SERVICE_PER_HOST;
  return ATS_SINGLE_HOST.test(host) ? ATS_SINGLE_HOST_PER_HOST : COMPANY_LANE_PER_HOST;
}
/** Потолок ожидания одного канала в полосе; сам опрос не прерывается. */
export const COMPANY_LANE_SOURCE_TIMEOUT_MS = 120_000;

export function pickCompanyLane<T>(
  sorted: readonly T[],
  limit: number,
  perHost: number | ((host: string) => number),
  hostOf: (item: T) => string,
): T[] {
  const limitOf = typeof perHost === 'number' ? () => perHost : perHost;
  const perHostUsed = new Map<string, number>();
  const picked: T[] = [];
  for (const item of sorted) {
    if (picked.length >= limit) break;
    const host = hostOf(item);
    const used = perHostUsed.get(host) ?? 0;
    if (used >= limitOf(host)) continue;
    perHostUsed.set(host, used + 1);
    picked.push(item);
  }
  return picked;
}

/**
 * B903: на проде 21.12 лента брала 96 каналов за такт (около 1 000 обходов в час)
 * при 246 тыс. площадок: 11 % за сутки, 40 % за трое. Лимит утроен; 40 % мест
 * съедали площадки с ошибкой, которые возвращаются после паузы каждые сутки, —
 * им оставлена закреплённая доля, остальное идёт здоровым.
 */
export const FAILING_LANE_RESERVE = 48;

export function pickCompanyLaneWithRetries<T>(
  sorted: readonly T[],
  limit: number,
  perHost: number | ((host: string) => number),
  hostOf: (item: T) => string,
  isFailing: (item: T) => boolean,
): T[] {
  const failing = sorted.filter(isFailing);
  const healthy = sorted.filter((item) => !isFailing(item));
  const reserve = Math.min(failing.length, FAILING_LANE_RESERVE, limit);
  const live = pickCompanyLane(healthy, limit - reserve, perHost, hostOf);
  const retries = pickCompanyLane(failing, limit - live.length, perHost, hostOf);
  return [...live, ...retries];
}

/** Как `mapWithConcurrency`, но после `pastDeadline()` новые элементы не начинаются. */
export async function mapUntilDeadline<TItem, TResult>(
  items: readonly TItem[],
  limit: number,
  run: (item: TItem) => Promise<TResult>,
  pastDeadline: () => boolean,
): Promise<{ done: TResult[]; deferred: number }> {
  const done: TResult[] = [];
  let next = 0;
  async function worker(): Promise<void> {
    while (next < items.length && !pastDeadline()) {
      const index = next;
      next += 1;
      done.push(await run(items[index]!));
    }
  }
  const width = Math.max(1, Math.floor(limit));
  await Promise.all(Array.from({ length: Math.min(width, items.length) }, () => worker()));
  return { done, deferred: items.length - next };
}

/** Пауза перед следующим тактом, пока полоса не исчерпана: дать пройти другим шагам. */
export const SYNC_WAVE_CHAIN_DELAY_MS = 7_000;
/**
 * B903: опрос канала, не начавший запись за этот срок, прерывается. Срок больше потолка
 * полосы (120 с) намеренно: треть чтений живёт дольше него и всё же дочитывается.
 */
export const COMPANY_LANE_ABORT_MS = 10 * 60_000;

/** B903: пустая доска встаёт в очередь так же, как доска с вакансиями втрое моложе. */
const EMPTY_BOARD_AGE_DIVISOR = 3;

/**
 * Ключ очереди: чем меньше, тем раньше. У доски без открытых вакансий возраст
 * чтения делится на три, ни разу не читанная доска остаётся первой.
 */
export function laneOrderMs(lastSyncedMs: number, itemsActive: number, nowMs: number): number {
  if (itemsActive > 0 || lastSyncedMs === 0) return lastSyncedMs;
  return nowMs - (nowMs - lastSyncedMs) / EMPTY_BOARD_AGE_DIVISOR;
}

const UNRESOLVABLE_SILENT_MS = 6 * 24 * 60 * 60_000;
const FRUITLESS_RECHECK_MS = 7 * 24 * 60 * 60_000;
const NOT_FOUND_ERROR = /^(vacancy_source_unreachable: 404\b|board_closed: .*\b404\b)/;

/** Всё берётся из сохранённого состояния: обслуживание перезапускается чаще, чем читается доска. */
export interface FailingRecord {
  readonly lastError: string | undefined;
  readonly lastSuccessMs: number;
  readonly lastSyncedMs: number;
  readonly itemsActive: number;
}

/**
 * B903: такая доска занимает место в такте впустую и проверяется раз в неделю. Адрес не
 * находится в DNS и шесть дней не было удачного чтения (iCIMS с 17.12) — или доска отвечает
 * 404, а карточек у неё нет. С карточками 404 читается как раньше, раз в сутки.
 */
export function restsFruitless(record: FailingRecord, nowMs: number): boolean {
  if (nowMs - record.lastSyncedMs >= FRUITLESS_RECHECK_MS) return false;
  const error = record.lastError ?? '';
  if (error.includes('(ENOTFOUND)')) return nowMs - record.lastSuccessMs >= UNRESOLVABLE_SILENT_MS;
  return record.itemsActive === 0 && NOT_FOUND_ERROR.test(error);
}
