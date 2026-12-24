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

  it('старый расчёт, закончив позже нового, не возвращает список прежних фактов', async () => {
    const pool = new MatchedPoolSnapshots({ waitMs: 10, staleWaitMs: 10 });
    const finish = new Map<string, () => void>();
    const build = (id: string) => () =>
      new Promise<MatchedVacancyItem[]>((resolve) => finish.set(id, () => resolve([item(id)])));
    const read = (id: string) => pool.readAsync('one', id, build(id), { scope: 'cto' });
    await expect(read('old')).rejects.toThrow('vacancy_match_timeout');
    await expect(read('new')).rejects.toThrow('vacancy_match_timeout');
    finish.get('new')!();
    await vi.waitFor(async () => expect((await read('new'))[0]?.cluster.id).toBe('new'));
    finish.get('old')!();
    await vi.waitFor(() => expect(pool.buildCounts('one').running).toBe(0));
    expect((await read('next'))[0]?.cluster.id).toBe('new');
  });
});
