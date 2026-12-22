import { performance } from 'node:perf_hooks';

/** Доля занятости цикла, с которой фоновый проход пропускает свой шаг. */
const BUSY_AT = 0.7;
/** Столько отказов подряд — и один шаг идёт всё равно: проход не должен встать насовсем. */
const MAX_DEFERRALS = 6;

/** Занятость с прошлого вызова: синхронный SQLite считается работой, ожидание — простоем. */
function loopUtilization(): () => number {
  let last = performance.eventLoopUtilization();
  return () => {
    const now = performance.eventLoopUtilization();
    const { utilization } = performance.eventLoopUtilization(now, last);
    last = now;
    return utilization;
  };
}

/** `true` — можно делать шаг фонового прохода (B901). */
export function createLoopGate(options: { readonly sample?: () => number } = {}): () => boolean {
  const sample = options.sample ?? loopUtilization();
  let deferred = 0;
  return () => {
    const busy = sample() >= BUSY_AT && deferred < MAX_DEFERRALS;
    deferred = busy ? deferred + 1 : 0;
    return !busy;
  };
}
