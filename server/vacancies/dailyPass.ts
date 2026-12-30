import type { UnifiedVacancy } from '../domain/unifiedVacancy';
import type { PagedRequest, PagingPlan } from './pagedJsonSources';
import { loadDailyPass, MAX_READ_MS, saveDailyPass } from './readingPosition';

/** B985: столько раз за сутки (UTC) лента дочитывается с места обрыва. */
export const DAILY_PASS_TRIES = 3;
const DAY_MS = 24 * 60 * 60_000;

export interface DailyPassInput {
  readonly sourceId: string;
  readonly targetUrl: string;
  readonly plan: PagingPlan & Required<Pick<PagingPlan, 'dailyPass'>>;
  readonly readPage: (
    request: PagedRequest,
    isFirst: boolean,
  ) => Promise<{ readonly vacancies: readonly UnifiedVacancy[]; readonly payload: unknown }>;
  readonly pause: () => Promise<void>;
  readonly now: () => number;
}

/** С какой страницы дочитывать ленту; без `from` нужна только первая. */
function passToRun(sourceId: string, nowMs: number): { from?: number; tries: number } {
  const saved = loadDailyPass(sourceId);
  const today = Math.floor(nowMs / DAY_MS);
  if (!saved || Math.floor(saved.savedAtMs / DAY_MS) !== today) return { from: 2, tries: 1 };
  if (saved.page === 0 || saved.tries >= DAILY_PASS_TRIES) return { tries: saved.tries };
  return { from: saved.page, tries: saved.tries + 1 };
}

function reportStop(sourceId: string, page: number, tries: number, reason: unknown): void {
  const text = reason instanceof Error ? reason.message : String(reason);
  console.warn(
    JSON.stringify({ event: 'daily_pass_stopped', sourceId, page, tries, reason: text }),
  );
}

/** Страницы с `from` до конца ленты. `0` — дочитана, иначе номер страницы, на которой встали. */
async function walkFrom(
  input: DailyPassInput,
  from: number,
  startedMs: number,
  tries: number,
  vacancies: UnifiedVacancy[],
): Promise<number> {
  let request: PagedRequest | null = input.plan.dailyPass.pageAt(input.targetUrl, from);
  for (let page = from; request && page <= input.plan.pagesPerSync; page += 1) {
    await input.pause();
    try {
      // Дольше полоса чтения не ждёт: прерванное ею чтение пропадает целиком.
      if (input.now() - startedMs >= MAX_READ_MS) throw new Error('read_deadline');
      const read = await input.readPage(request, false);
      vacancies.push(...read.vacancies);
      request = input.plan.next(request, read.payload);
    } catch (error) {
      reportStop(input.sourceId, page, tries, error);
      return page;
    }
  }
  return 0;
}

/**
 * B985: первая страница читается каждый опрос, вся лента — раз в сутки. Оборвавшийся проход
 * следующий опрос продолжает с той же страницы: новые записи сдвигают ленту только вглубь,
 * пропусков от этого нет. Отказ первой страницы — ошибка источника и попыткой не считается.
 */
export async function readDailyPass(input: DailyPassInput): Promise<UnifiedVacancy[]> {
  const startedMs = input.now();
  const pass = passToRun(input.sourceId, startedMs);
  const head = input.plan.first(input.targetUrl, startedMs, input.sourceId);
  const first = await input.readPage(head, true);
  const vacancies = [...first.vacancies];
  if (pass.from === undefined) return vacancies;
  const stoppedAt = input.plan.next(head, first.payload)
    ? await walkFrom(input, pass.from, startedMs, pass.tries, vacancies)
    : 0;
  saveDailyPass(input.sourceId, { page: stoppedAt, tries: pass.tries, savedAtMs: startedMs });
  return vacancies;
}
