import { performance } from 'node:perf_hooks';

/** Доля занятости цикла, с которой фоновый проход пропускает свой шаг. */
const BUSY_AT = 0.7;
/** Столько отказов подряд — и один шаг идёт всё равно: проход не должен встать насовсем. */
const MAX_DEFERRALS = 6;
/** На более коротком отрезке доля занятости ничего не говорит: шаг разрешается. */
const MIN_SAMPLE_MS = 1_000;

/** Занятость с прошлого вызова: синхронный SQLite считается работой, ожидание — простоем. */
function loopUtilization(): () => number {
  let last = performance.eventLoopUtilization();
  return () => {
    const now = performance.eventLoopUtilization();
    if (now.idle + now.active - last.idle - last.active < MIN_SAMPLE_MS) return 0;
    const { utilization } = performance.eventLoopUtilization(now, last);
    last = now;
    return utilization;
  };
}

/** `true` — можно делать шаг фонового прохода (B901). */
export function createLoopGate(
  options: { readonly sample?: () => number; readonly maxDeferrals?: number } = {},
): () => boolean {
  const maxDeferrals = options.maxDeferrals ?? MAX_DEFERRALS;
  const sample = options.sample ?? loopUtilization();
  let deferred = 0;
  return () => {
    const busy = sample() >= BUSY_AT && deferred < maxDeferrals;
    deferred = busy ? deferred + 1 : 0;
    return !busy;
  };
}
