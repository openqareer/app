/** Indeed читается вне общей волны и по последнему улову не приостанавливается. */
export const INDEED_SOURCE_ID = 'src-indeed';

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
