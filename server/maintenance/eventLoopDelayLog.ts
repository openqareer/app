import { monitorEventLoopDelay } from 'node:perf_hooks';
import { takeStepTimes, watchSteps, type StepTime } from './stallSteps';

/**
 * Задержка очереди событий процесса обслуживания (05.11). У Vertex таймаут 60 с, а журнал показал отказы
 * на 153 и 157 с: таймер сработал позже срока, значит, очередь держал синхронный шаг. Раз в минуту —
 * p50, p99 и максимум; отдельной строкой — каждая остановка от секунды: по соседним строкам журнала
 * видно, какой шаг её вызвал.
 */
const SUMMARY_INTERVAL_MS = 60_000;
const STALL_PROBE_MS = 250;
const STALL_THRESHOLD_MS = 1_000;
const MONITOR_RESOLUTION_MS = 20;
const NS_PER_MS = 1e6;

interface DelayLog {
  info(details: Record<string, unknown>, message: string): void;
}

export interface EventLoopDelayOptions {
  readonly summaryMs?: number;
  readonly probeMs?: number;
  readonly stallMs?: number;
  /** Каждая остановка от порога — для предохранителя порций досок ATS (B641). */
  readonly onStall?: (ms: number, cpuMs: number) => void;
}

const MAX_NAMED = 8;

/** B901: какие шаги держали поток и сколько времени стоянки ни одним из них не объяснено. */
function named(sync: readonly StepTime[], stallMs: number) {
  const covered = sync.reduce((sum, step) => sum + step.ms, 0);
  return { sync: sync.slice(0, MAX_NAMED), uncoveredMs: Math.max(0, stallMs - covered) };
}

export function startEventLoopDelayLog(
  log: DelayLog,
  options: EventLoopDelayOptions = {},
): () => void {
  const probeMs = options.probeMs ?? STALL_PROBE_MS;
  const stallMs = options.stallMs ?? STALL_THRESHOLD_MS;
  const histogram = monitorEventLoopDelay({ resolution: MONITOR_RESOLUTION_MS });
  histogram.enable();
  const summary = setInterval(() => {
    log.info(
      {
        p50Ms: Math.round(histogram.percentile(50) / NS_PER_MS),
        p99Ms: Math.round(histogram.percentile(99) / NS_PER_MS),
        maxMs: Math.round(histogram.max / NS_PER_MS),
      },
      'event-loop-delay',
    );
    histogram.reset();
  }, options.summaryMs ?? SUMMARY_INTERVAL_MS);
  summary.unref();
  const unwatch = watchSteps();
  let expectedAt = Date.now() + probeMs;
  let cpuAt = process.threadCpuUsage();
  const probe = setInterval(() => {
    const lateMs = Date.now() - expectedAt;
    expectedAt = Date.now() + probeMs;
    const cpu = process.threadCpuUsage(cpuAt);
    cpuAt = process.threadCpuUsage();
    const sync = takeStepTimes();
    if (lateMs >= stallMs) {
      // B761: процессор потока за стоянку. Мало при долгой стоянке — ждали диск или чужую запись.
      const cpuMs = Math.round((cpu.user + cpu.system) / 1_000);
      log.info({ stallMs: lateMs, cpuMs, ...named(sync, lateMs) }, 'event-loop-stall');
      options.onStall?.(lateMs, cpuMs);
    }
  }, probeMs);
  probe.unref();
  return () => {
    clearInterval(summary);
    clearInterval(probe);
    unwatch();
    histogram.disable();
  };
}
