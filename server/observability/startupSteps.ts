interface StepLog {
  info(fields: Record<string, unknown>, message: string): void;
}

/**
 * B901 (прод 21.12): новый веб-слот молчал 187 с между открытием базы и `listen`, причину пришлось
 * искать по запросам. Каждый шаг старта теперь оставляет строку: сколько шёл и сколько с начала.
 */
export function createStartupSteps(
  log: StepLog,
  now: () => number,
  processName: string,
): (step: string) => void {
  const startedAt = now();
  let previous = startedAt;
  return (step) => {
    const current = now();
    log.info(
      { process: processName, step, stepMs: current - previous, sinceStartMs: current - startedAt },
      'start-step',
    );
    previous = current;
  };
}
