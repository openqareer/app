/**
 * B934: приём идёт несколькими дорожками. Одной цепочкой результат ждал своей
 * очереди в занятом цикле между каждыми двумя транзакциями: на проде 23.12 запись
 * среза в 200–1000 строк шла 5 с при собственной работе меньше 0,7 с, и очередь
 * дошла до 2 994. Готовятся разные площадки разом, фиксируются по номеру.
 */
import type { ApplyOutcome } from './collectorApply';
import type { StoredResult } from './collectorResult';

export const INTAKE_LANES = 8;

export type LanesEnd = 'idle' | 'spent' | 'busy' | 'failed';

export interface LaneRun {
  /** Принят ли результат; отсюда следующий узнаёт, можно ли фиксировать. */
  readonly outcome: Promise<ApplyOutcome>;
  /** Дорожка свободна: догоняющие шаги тоже кончились. */
  readonly done: Promise<void>;
}

export interface LanesOptions {
  take(afterSeq: number): StoredResult | undefined;
  apply(result: StoredResult, before: Promise<boolean>): LaneRun;
  halted(): boolean;
  /** Порция кончилась по времени: новые не берутся, начатые доживают. */
  spent(): boolean;
}

const accepted = (outcome: ApplyOutcome): boolean => outcome !== 'busy' && outcome !== 'failed';

export async function runLanes(options: LanesOptions): Promise<LanesEnd> {
  const lanes = new Map<string, Promise<void>>();
  let claimed = 0;
  let previous = Promise.resolve(true);
  let end: LanesEnd | undefined;
  const start = (result: StoredResult): void => {
    claimed = result.seq;
    const run = options.apply(result, previous);
    previous = run.outcome.then(accepted);
    const lane = run.outcome.then(async (outcome) => {
      if (!accepted(outcome)) end ??= outcome === 'failed' ? 'failed' : 'busy';
      await run.done;
      lanes.delete(result.sourceId);
    });
    lanes.set(result.sourceId, lane);
  };
  while (!end && !options.halted()) {
    const next = lanes.size < INTAKE_LANES ? options.take(claimed) : undefined;
    if (next && !lanes.has(next.sourceId)) {
      start(next);
      if (options.spent()) end = 'spent';
    } else if (lanes.size > 0) await Promise.race(lanes.values());
    else end = 'idle';
  }
  await Promise.all(lanes.values());
  return end ?? 'idle';
}
