import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { MatchedListInput } from './matchedVacancyList';

const list = vi.hoisted(() => ({ read: vi.fn(), choice: 'same' }));
vi.mock('./matchedVacancyList', () => ({
  readMatchedList: list.read,
  matchedListChoice: () => list.choice,
}));
import { readListWithin } from './b640ListBuild';

const log = { warn: vi.fn(), info: vi.fn(), error: vi.fn() } as never;
const wait = { pool: {}, waitMs: 5 };
/** Маршрут оборачивает хранилище заново на каждый запрос, а проценты меняют ключ данных. */
const request = (candidateId = 'one') =>
  ({ candidateId, candidateStore: {}, order: { dataKey: Math.random() } }) as unknown as MatchedListInput;

describe('повтор экрана присоединяется к идущей сборке (B939, B940)', () => {
  beforeEach(() => {
    list.read.mockReset();
    list.choice = 'same';
    wait.pool = {};
  });

  it('пока список собирается, второй запрос не начинает новую сборку', async () => {
    let finish!: (value: string) => void;
    list.read.mockImplementation(() => new Promise((resolve) => (finish = resolve)));
    expect(await readListWithin(request(), log, wait)).toBeUndefined();
    const retry = readListWithin(request(), log, { ...wait, waitMs: 1_000 });
    finish('built');
    expect(await retry).toBe('built');
    expect(list.read).toHaveBeenCalledTimes(1);
  });

  it('другой человек и другой выбор читают свой список', async () => {
    list.read.mockImplementation(() => new Promise(() => undefined));
    await readListWithin(request(), log, wait);
    await readListWithin(request('two'), log, wait);
    list.choice = 'vacancy hidden';
    await readListWithin(request(), log, wait);
    expect(list.read).toHaveBeenCalledTimes(3);
  });

  it('упавшая после ответа сборка пишется в журнал, повтор собирает заново', async () => {
    let fail!: (error: Error) => void;
    list.read.mockImplementationOnce(() => new Promise((_, reject) => (fail = reject)));
    await readListWithin(request(), log, wait);
    fail(new Error('database is locked'));
    await vi.waitFor(() => expect((log as { warn: unknown }).warn).toHaveBeenCalled());
    list.read.mockResolvedValueOnce('built');
    expect(await readListWithin(request(), log, wait)).toBe('built');
  });
});
