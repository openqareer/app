import { expect, it, vi } from 'vitest';
import type { RouteDeps } from './deps';
import { LastRead } from './letterMarksMemo';

const store = () => ({}) as RouteDeps['candidateStore'];
const readOnce = <T,>(memo: LastRead<T>, at: ReturnType<typeof store>, candidate: string, key: string, load: () => T) => {
  const last = memo.open(at, candidate);
  const value = last.read(key, load);
  last.keep();
  return value;
};

it('B989: одинаковый ключ другого кандидата или другой базы чужое не отдаёт', () => {
  const memo = new LastRead<string>();
  const base = store();
  expect(readOnce(memo, base, 'a', 'k', () => 'своё')).toBe('своё');
  expect(readOnce(memo, base, 'a', 'k', () => 'заново')).toBe('своё');
  expect(readOnce(memo, base, 'b', 'k', () => 'другой')).toBe('другой');
  expect(readOnce(memo, store(), 'a', 'k', () => 'другая база')).toBe('другая база');
});

it('хранит только последнее чтение и не больше пятидесяти кандидатов', () => {
  const memo = new LastRead<number>();
  const base = store();
  const load = vi.fn(() => 1);
  readOnce(memo, base, 'a', 'старое', load);
  readOnce(memo, base, 'a', 'новое', load);
  readOnce(memo, base, 'a', 'старое', load);
  expect(load).toHaveBeenCalledTimes(3);
  for (let index = 0; index < 50; index += 1) readOnce(memo, base, `c${index}`, 'k', load);
  load.mockClear();
  readOnce(memo, base, 'a', 'старое', load);
  expect(load).toHaveBeenCalledTimes(1);
});
