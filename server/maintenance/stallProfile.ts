import { Session } from 'node:inspector/promises';
import { bundleSource, summarizeCpuProfile, type CpuProfile } from './cpuProfileTop';

/**
 * B761: стоянка 27,6 с с 20 с процессора без единого медленного запроса (прод 15.12, 13:52) —
 * часовая минута профиля в неё не попала. Профиль идёт всё время короткими отрезками;
 * когда стоянка от порога закончилась, берётся его хвост за её длину и в журнал уходит
 * верх функций по собственному времени. Профиль снимает поток V8, пока основной занят.
 * Включение: OPENQAREER_STALL_PROFILE=1 (по умолчанию выключено: профилировщик постоянно в процессе
 * мешает суточной проверке памяти). B878: пока он включён, busy_timeout SQLite не работает — вместо
 * 5 с ожидания занятой базы отказ через 0,35 с (подробнее в `cpuProfileTop.ts`).
 */
const ROLL_MS = 30_000;
const SAMPLING_INTERVAL_US = 5_000;
const STALL_TOP = 12;
const STALL_PROFILE_MIN_MS = 10_000;

interface StallLog {
  info(details: Record<string, unknown>, message: string): void;
  warn(details: Record<string, unknown>, message: string): void;
}

interface ProfilerConnection {
  connect(): void;
  disconnect(): void;
  post(method: string, params?: object): Promise<unknown>;
}

export interface StallProfileOptions {
  readonly thresholdMs?: number;
  readonly rollMs?: number;
  readonly env?: NodeJS.ProcessEnv;
  /** Для проверок: подмена сеанса инспектора. */
  readonly connection?: ProfilerConnection;
}

export interface StallProfile {
  onStall(stallMs: number, cpuMs: number): Promise<void>;
  stop(): void;
}

/** Выборки профиля за последние `windowMs`: хвост, а не весь отрезок. */
export function profileTail(profile: CpuProfile, windowMs: number): CpuProfile {
  const samples = profile.samples ?? [];
  const deltas = profile.timeDeltas ?? [];
  let keptUs = 0;
  let from = samples.length;
  while (from > 0 && keptUs < windowMs * 1_000) {
    from -= 1;
    keptUs += deltas[from] ?? 0;
  }
  return { ...profile, samples: samples.slice(from), timeDeltas: deltas.slice(from) };
}

/** Один сеанс профилировщика: пуск, остановка и очередь, чтобы отрезки не пересекались. */
function profilerSession(session: ProfilerConnection): {
  start(): Promise<void>;
  stop(): Promise<CpuProfile | undefined>;
  serial<T>(task: () => Promise<T>): Promise<T>;
  close(): void;
} {
  session.connect();
  let running = false;
  let closed = false;
  let busy: Promise<unknown> = Promise.resolve();
  return {
    async start() {
      if (closed || running) return;
      await session.post('Profiler.enable');
      await session.post('Profiler.setSamplingInterval', { interval: SAMPLING_INTERVAL_US });
      await session.post('Profiler.start');
      running = true;
    },
    async stop() {
      if (!running) return undefined;
      running = false;
      const { profile } = (await session.post('Profiler.stop')) as { profile: CpuProfile };
      return profile;
    },
    serial<T>(task: () => Promise<T>): Promise<T> {
      const next = busy.then(task, task);
      busy = next.catch(() => undefined);
      return next;
    },
    close() {
      closed = true;
      session.disconnect();
    },
  };
}

export function startStallProfile(log: StallLog, options: StallProfileOptions = {}): StallProfile {
  const env = options.env ?? process.env;
  if (env.OPENQAREER_STALL_PROFILE?.trim() !== '1') {
    return { onStall: () => Promise.resolve(), stop: () => undefined };
  }
  const thresholdMs = options.thresholdMs ?? STALL_PROFILE_MIN_MS;
  const source = bundleSource();
  const profiler = profilerSession(options.connection ?? new Session());
  let reported = false;
  // Сбой профилировщика называется в журнале один раз, стоянки он не роняет.
  const swallow = (error: unknown): void => {
    if (!reported) log.warn({ message: String(error) }, 'stall-profile-failed');
    reported = true;
  };
  void profiler.serial(profiler.start).catch(swallow);
  const roll = setInterval(() => {
    void profiler
      .serial(async () => {
        await profiler.stop();
        await profiler.start();
      })
      .catch(swallow);
  }, options.rollMs ?? ROLL_MS);
  roll.unref();

  return {
    onStall: (stallMs, cpuMs) => {
      if (stallMs < thresholdMs) return Promise.resolve();
      return profiler
        .serial(async () => {
          const profile = await profiler.stop();
          await profiler.start();
          if (!profile) return;
          const tail = profileTail(profile, stallMs);
          const summary = summarizeCpuProfile(tail, { top: STALL_TOP, source });
          log.info({ stallMs, cpuMs, ...summary }, 'event-loop-stall-top');
        })
        .catch(swallow);
    },
    stop: () => {
      clearInterval(roll);
      void profiler
        .serial(async () => {
          await profiler.stop();
          profiler.close();
        })
        .catch(swallow);
    },
  };
}
