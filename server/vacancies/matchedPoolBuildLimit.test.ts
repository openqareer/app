import { describe, expect, it, vi } from 'vitest';
import { MatchedPoolSnapshots } from './matchedPoolSnapshot';
import type { MatchedVacancyItem } from './multiSourceVacancyEngine';

const item = (id: string) => ({ cluster: { id } }) as unknown as MatchedVacancyItem;
const never = () => new Promise<MatchedVacancyItem[]>(() => undefined);

/** Прод 23.12: после правки фактов у кандидата шло до десяти расчётов сразу. */
describe('предел расчётов подборки у одного кандидата (B939, B940)', () => {
  it('четырнадцать ролей занимают два места, главный список считается рядом', async () => {
    const pool = new MatchedPoolSnapshots({ waitMs: 20 });
    const role = vi.fn(never);
    const reads = Array.from({ length: 14 }, (_, index) =>
      pool.readAsync('one', `role-${index}`, role, { lane: 'role' }),
    );
    const refused = Promise.allSettled(reads);
    const main = await pool.readAsync('one', 'main', async () => [item('main')]);
    expect(main[0]?.cluster.id).toBe('main');
    await refused;
    expect(role).toHaveBeenCalledTimes(2);
    expect(pool.buildCounts('one')).toEqual({ running: 2, waiting: 12 });
  });

  it('повторный вопрос о ждущей роли не ставит второй расчёт', async () => {
    const pool = new MatchedPoolSnapshots({ waitMs: 10 });
    const read = (key: string) =>
      pool.readAsync('one', key, never, { lane: 'role' }).catch(() => undefined);
    await Promise.all(['a', 'b', 'c'].map(read));
    await read('c');
    expect(pool.buildCounts('one')).toEqual({ running: 2, waiting: 1 });
  });
});
