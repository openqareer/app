import { SYNC_WAVE_CHAIN_DELAY_MS } from '../vacancies/syncWave';

/** Тот же порог, что у строки `event-loop-stall`. */
const STALL_MS = 1_000;

export interface NextWaveOptions {
  readonly delayMs?: number;
  readonly now?: () => number;
}

/**
 * B903: следующий такт после паузы. Таймер паузы сработал с опозданием на секунду
 * и больше — поток стоит, такт ждёт ещё одну паузу. Таймер кладётся в `timers`,
 * чтобы остановка службы его сняла; обычный шаг раз в 5 минут это не отменяет.
 */
export function scheduleNextWave(
  timers: NodeJS.Timeout[],
  run: () => void,
  options: NextWaveOptions = {},
): void {
  const delayMs = options.delayMs ?? SYNC_WAVE_CHAIN_DELAY_MS;
  const now = options.now ?? Date.now;
  const expectedAt = now() + delayMs;
  const timer = setTimeout(() => {
    timers.splice(timers.indexOf(timer), 1);
    if (now() - expectedAt >= STALL_MS) scheduleNextWave(timers, run, options);
    else run();
  }, delayMs);
  timers.push(timer);
}
