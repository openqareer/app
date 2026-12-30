import type { VacancySourceConfig } from '../domain/unifiedVacancy';
import { sourceKind } from './poolLiveness';

/** С этого числа открытых источник держит заметную часть пула: его остановку видят все. */
export const BIG_OPEN_POSTINGS = 10_000;

const isBig = (source: VacancySourceConfig): boolean =>
  source.itemsActiveTotal >= BIG_OPEN_POSTINGS;

/**
 * Крупный агрегатор читается вне общей волны по своему расписанию: в волне Indeed стоял с 19.12.
 * hh и LinkedIn сюда не входят: у них своя полоса и свой бюджет.
 */
export function isBigAggregator(source: VacancySourceConfig): boolean {
  return isBig(source) && sourceKind(source.id).kind === 'aggregator';
}

/**
 * Последний улов — не вся площадка: по нему крупный источник не «мёртв» (Indeed: три старые
 * записи остановили 129 тыс. открытых).
 */
export function outlivesItsCatch(source: VacancySourceConfig): boolean {
  const { kind } = sourceKind(source.id);
  return isBig(source) && (kind === 'aggregator' || kind === 'hh' || kind === 'linkedin');
}

/** Первые сутки после простоя Indeed принёс бы до сотни тысяч новых, а место на диске ограничено. */
export const INDEED_NEW_PER_DAY = 20_000;

export interface NewToday {
  readonly day: string;
  readonly count: number;
}

export function capNewRecords<T extends { readonly id: string }>(
  fetched: readonly T[],
  isKnown: (id: string) => boolean,
  spent: NewToday | undefined,
  nowMs: number,
): { kept: T[]; newToday: NewToday } {
  const day = new Date(nowMs).toISOString().slice(0, 10);
  let count = spent?.day === day ? spent.count : 0;
  const kept = fetched.filter((row) => {
    if (isKnown(row.id)) return true;
    if (count >= INDEED_NEW_PER_DAY) return false;
    count += 1;
    return true;
  });
  return { kept, newToday: { day, count } };
}
