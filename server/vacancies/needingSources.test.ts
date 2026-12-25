import { describe, expect, it, vi } from 'vitest';
import { NeedingSources, NEEDING_RETRY_MS, NEEDING_TTL_MS } from './needingSources';

const settle = () => new Promise((resolve) => setImmediate(resolve));

function deferred() {
  let resolve!: (ids: ReadonlySet<string>) => void;
  const promise = new Promise<ReadonlySet<string>>((done) => (resolve = done));
  return { promise, resolve };
}

describe('список площадок с очередью текстов (B901)', () => {
  it('читает раз в пять минут', async () => {
    let clock = 0;
    const read = vi.fn(async () => new Set(['a']));
    const needing = new NeedingSources(read, () => clock);
    await needing.current();
    clock = NEEDING_TTL_MS - 1;
    await needing.current();
    expect(read).toHaveBeenCalledOnce();
    clock = NEEDING_TTL_MS;
    await needing.current();
    expect(read).toHaveBeenCalledTimes(2);
  });

  it('первое чтение ждёт один такт, соседний пропускается, а не встаёт следом', async () => {
    const pending = deferred();
    const read = vi.fn(() => pending.promise);
    const needing = new NeedingSources(read, () => 0);
    const first = needing.current();
    expect(await needing.current()).toBeUndefined();
    pending.resolve(new Set(['a']));
    expect([...(await first)!]).toEqual(['a']);
    expect(read).toHaveBeenCalledOnce();
  });

  it('перечитывание такт не ждёт: пока оно идёт, отдаётся прежний список', async () => {
    let clock = 0;
    let pending = deferred();
    const read = vi.fn(() => pending.promise);
    const needing = new NeedingSources(read, () => clock);
    pending.resolve(new Set(['old']));
    await needing.current();

    pending = deferred();
    clock = NEEDING_TTL_MS;
    expect([...(await needing.current())!]).toEqual(['old']);
    expect([...(await needing.current())!]).toEqual(['old']);
    expect(read).toHaveBeenCalledTimes(2);
  });

  it('упавшее первое чтение не значит ни «пусто», ни «все»: списка нет, повтор через минуту', async () => {
    let clock = 0;
    const read = vi.fn(async (): Promise<ReadonlySet<string>> => {
      throw new Error('database is locked');
    });
    const warn = vi.fn();
    const needing = new NeedingSources(read, () => clock, warn);
    expect(await needing.current()).toBeUndefined();
    clock = NEEDING_RETRY_MS - 1;
    expect(await needing.current()).toBeUndefined();
    expect(read).toHaveBeenCalledOnce();
    expect(warn).toHaveBeenCalledOnce();
    clock = NEEDING_RETRY_MS;
    await needing.current();
    expect(read).toHaveBeenCalledTimes(2);
  });

  it('при упавшем перечитывании остаётся прежний список, повтор не чаще раза в минуту', async () => {
    let clock = 0;
    let broken = false;
    const read = vi.fn(async () => {
      if (broken) throw new Error('database is locked');
      return new Set(['a']);
    });
    const needing = new NeedingSources(read, () => clock, vi.fn());
    await needing.current();
    broken = true;
    clock = NEEDING_TTL_MS;
    expect([...(await needing.current())!]).toEqual(['a']);
    await settle();
    clock += 1;
    expect([...(await needing.current())!]).toEqual(['a']);
    expect(read).toHaveBeenCalledTimes(2);
  });

  it('разбуженная площадка попадает в список сразу, и во время чтения тоже', async () => {
    let clock = 0;
    let pending = deferred();
    const needing = new NeedingSources(
      () => pending.promise,
      () => clock,
    );
    const first = needing.current();
    needing.add('during');
    pending.resolve(new Set(['a']));
    expect([...(await first)!]).toEqual(['a', 'during']);

    needing.add('after');
    expect((await needing.current())!.has('after')).toBe(true);

    // Следующее чтение начато после пробуждения и уже само знает, есть ли записи.
    pending = deferred();
    clock = NEEDING_TTL_MS;
    await needing.current();
    pending.resolve(new Set(['a']));
    await settle();
    expect([...(await needing.current())!]).toEqual(['a']);
  });
});
