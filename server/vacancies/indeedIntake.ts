/** Indeed читается вне общей волны и по последнему улову не приостанавливается. */
export const INDEED_SOURCE_ID = 'src-indeed';

/**
 * Сколько новых записей Indeed принимать за сутки. По умолчанию 0: база растёт на 1,2 ГБ в сутки,
 * и пока это не решено, чтение только обновляет и подтверждает известные.
 */
export function indeedNewPerDay(env: NodeJS.ProcessEnv = process.env): number {
  const raw = env.OPENQAREER_INDEED_NEW_PER_DAY?.trim() ?? '';
  return /^\d+$/.test(raw) ? Number(raw) : 0;
}

export interface NewToday {
  readonly day: string;
  readonly count: number;
}

export function capNewRecords<T extends { readonly id: string }>(
  fetched: readonly T[],
  isKnown: (id: string) => boolean,
  spent: NewToday | undefined,
  nowMs: number,
  limit: number = indeedNewPerDay(),
): { kept: T[]; newToday: NewToday; held: number } {
  const day = new Date(nowMs).toISOString().slice(0, 10);
  let count = spent?.day === day ? spent.count : 0;
  const kept = fetched.filter((row) => {
    if (isKnown(row.id)) return true;
    if (count >= limit) return false;
    count += 1;
    return true;
  });
  return { kept, newToday: { day, count }, held: fetched.length - kept.length };
}
