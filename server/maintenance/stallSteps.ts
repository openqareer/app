import { createHook, executionAsyncResource } from 'node:async_hooks';
import { performance } from 'node:perf_hooks';

/**
 * B901 (прод 24.12): 777 стоянок больше 3 с за 10 часов, и ни у одной нет имени шага. Имя
 * переходит на всё асинхронное, что шаг породил, поэтому считается и работа после await,
 * а не только первая синхронная часть. Копится от проверки задержки до следующей.
 */
const STEP = Symbol('maintenance-step');

type Owned = { [STEP]?: string };

let spent = new Map<string, number>();
let entered: number[] = [];

const add = (name: string, ms: number) => spent.set(name, (spent.get(name) ?? 0) + ms);

const hook = createHook({
  init(_asyncId, _type, _triggerId, resource) {
    const name = (executionAsyncResource() as Owned)[STEP];
    if (name !== undefined) (resource as Owned)[STEP] = name;
  },
  before() {
    entered.push(performance.now());
  },
  after() {
    const startedAt = entered.pop();
    const name = (executionAsyncResource() as Owned)[STEP];
    if (startedAt !== undefined && name !== undefined) add(name, performance.now() - startedAt);
  },
});

/** Выполняет `run` под именем `name`: и его синхронную часть, и всё, что он отложил. */
export function runAsStep<T>(name: string, run: () => T): T {
  const resource = executionAsyncResource() as Owned;
  const outer = resource[STEP];
  const startedAt = performance.now();
  resource[STEP] = name;
  try {
    return run();
  } finally {
    resource[STEP] = outer;
    // Внутри другого шага время уже входит в его отрезок.
    if (outer === undefined) add(name, performance.now() - startedAt);
  }
}

export interface StepTime {
  readonly name: string;
  readonly ms: number;
}

/** Время шагов с прошлого вызова, длинное первым; шаги меньше миллисекунды не пишутся. */
export function takeStepTimes(): StepTime[] {
  const taken = [...spent]
    .map(([name, ms]) => ({ name, ms: Math.round(ms) }))
    .filter((step) => step.ms > 0)
    .sort((a, b) => b.ms - a.ms);
  spent = new Map();
  return taken;
}

export function watchSteps(): () => void {
  spent = new Map();
  entered = [];
  hook.enable();
  return () => {
    hook.disable();
  };
}
