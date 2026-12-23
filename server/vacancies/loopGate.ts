import { performance } from 'node:perf_hooks';

/** Доля занятости цикла, с которой фоновый проход пропускает свой шаг. */
const BUSY_AT = 0.7;
/** Столько отказов подряд — и один шаг идёт всё равно: проход не должен встать насовсем. */
const MAX_DEFERRALS = 6;
/** На более коротком отрезке доля занятости ничего не говорит: шаг разрешается. */
const MIN_SAMPLE_MS = 1_000;

/**
 * Занятость с прошлого замера: синхронный SQLite считается работой, ожидание — простоем.
 * Своё время прохода вычитается: иначе шаг из долей закрывает ворота сам себе.
 */
function loopUtilization(ownBusyMs: () => number): () => number {
  let last = performance.eventLoopUtilization();
  let lastOwn = ownBusyMs();
  return () => {
    const now = performance.eventLoopUtilization();
    const total = now.idle + now.active - last.idle - last.active;
    if (total < MIN_SAMPLE_MS) return 0;
    const own = ownBusyMs();
    const rest = total - (own - lastOwn);
    const others = now.active - last.active - (own - lastOwn);
    last = now;
    lastOwn = own;
    return rest > 0 ? Math.max(0, others) / rest : 0;
  };
}

/** `true` — можно делать шаг фонового прохода (B901). */
export function createLoopGate(
  options: {
    readonly sample?: () => number;
    readonly maxDeferrals?: number;
    /** Сколько всего цикл занимал сам проход, мс. */
    readonly ownBusyMs?: () => number;
  } = {},
): () => boolean {
  const maxDeferrals = options.maxDeferrals ?? MAX_DEFERRALS;
  const sample = options.sample ?? loopUtilization(options.ownBusyMs ?? (() => 0));
  let deferred = 0;
  return () => {
    const busy = sample() >= BUSY_AT && deferred < maxDeferrals;
    deferred = busy ? deferred + 1 : 0;
    return !busy;
  };
}
