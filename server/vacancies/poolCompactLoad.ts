/**
 * B878: когда уплотнению уступить. Сайт — ответ `/health` живых слотов: обращения к базе в вебе
 * синхронные, и ожидание чужой записи задерживает любой ответ. Обслуживание — возраст старейшего
 * результата в буфере сбора и доля времени в стоянках от секунды.
 *
 * Числа по журналу 24.12 07:00 – 25.12 15:54: возраст буфера p90 681 с, p95 966 с; вместе со
 * стоянками эти пороги держали бы уплотнение 7,6 % времени.
 *
 * Память: 25.12 02:55 ядро убило обслуживание при 3,3 ГБ, хотя предел службы 5 ГБ: кончилась память
 * сервера. Больше 2,5 ГБ оно занимало 1,3 % минут за двое суток.
 */
import { freemem } from 'node:os';
import { Worker } from 'node:worker_threads';

const SITE_PORTS = [3210, 3211];
const PROBE_EVERY_MS = 5_000;
/** Столько проб помнится: минута. */
const PROBES_KEPT = 12;
const SLOW_SITE_MS = 500;
const SLOW_PROBES = 2;
/** Проб нет дольше — ответ сайта неизвестен, уплотнение ждёт. */
const PROBE_STALE_MS = 60_000;
const INTAKE_STOP_SEC = 20 * 60;
const INTAKE_RESUME_SEC = 10 * 60;
const STALL_WINDOW_MS = 5 * 60_000;
const STALL_STOP_SHARE = 0.6;
const STALL_RESUME_SHARE = 0.4;
const MB = 1024 * 1024;
const RSS_STOP_MB = 2_500;
const RSS_RESUME_MB = 2_200;
/** Свободно на сервере, с учётом кеша, который ядро отдаст (`MemAvailable`). */
const FREE_STOP_MB = 1_024;
const FREE_RESUME_MB = 1_536;

/** Свой поток: стоянка обслуживания не должна читаться как медленный сайт. */
const PROBE_SOURCE = `
const http = require('node:http');
const { parentPort, workerData } = require('node:worker_threads');
const { ports, everyMs, timeoutMs } = workerData;
const probe = (port) => new Promise((resolve) => {
  const startedAt = performance.now();
  const request = http.get({ host: '127.0.0.1', port, path: '/health', agent: false }, (response) => {
    response.resume();
    response.once('end', () => {
      clearTimeout(timer);
      resolve(response.statusCode === 200 ? performance.now() - startedAt : timeoutMs);
    });
  });
  const timer = setTimeout(() => { resolve(timeoutMs); request.destroy(); }, timeoutMs);
  request.once('error', (error) => {
    clearTimeout(timer);
    resolve(error.code === 'ECONNREFUSED' ? undefined : timeoutMs);
  });
});
const run = async () => {
  const answers = (await Promise.all(ports.map(probe))).filter((ms) => ms !== undefined);
  parentPort.postMessage(answers.length ? Math.max(...answers) : timeoutMs);
  setTimeout(run, everyMs);
};
run();
`;
const PROBE_TIMEOUT_MS = 3_000;

export type PoolCompactLoadReason = 'memory' | 'site' | 'intake' | 'stalls';

export interface MemoryState {
  readonly rssMb: number;
  readonly freeMb: number;
}

const readMemory = (): MemoryState => ({
  rssMb: process.memoryUsage.rss() / MB,
  freeMb: freemem() / MB,
});

export interface PoolCompactLoad {
  waiting(): PoolCompactLoadReason | undefined;
  noteSite(ms: number): void;
  noteStall(ms: number): void;
}

/** Порог с запасом: встаёт выше `stop`, отпускает ниже `resume`. */
function createLatch(stop: number, resume: number): (value: number) => boolean {
  let held = false;
  return (value) => {
    held = held ? value >= resume : value > stop;
    return held;
  };
}

export function createPoolCompactLoad(options: {
  /** Возраст старейшего результата в буфере сбора, секунды; `undefined` — неизвестен, ждём. */
  readonly intakeAgeSec: () => number | undefined;
  readonly memory?: () => MemoryState;
  readonly now?: () => number;
}): PoolCompactLoad {
  const { intakeAgeSec, memory = readMemory, now = Date.now } = options;
  let probes: readonly number[] = [];
  let probedAt = -Infinity;
  let stalls: readonly { at: number; ms: number }[] = [];
  const intakeLate = createLatch(INTAKE_STOP_SEC, INTAKE_RESUME_SEC);
  const stallsHigh = createLatch(STALL_STOP_SHARE, STALL_RESUME_SHARE);
  const rssHigh = createLatch(RSS_STOP_MB, RSS_RESUME_MB);
  const freeLow = createLatch(-FREE_STOP_MB, -FREE_RESUME_MB);
  const siteSlow = (): boolean =>
    now() - probedAt > PROBE_STALE_MS ||
    probes.filter((ms) => ms > SLOW_SITE_MS).length >= SLOW_PROBES;
  const recentStalls = () => stalls.filter(({ at }) => now() - at < STALL_WINDOW_MS);
  const stallShare = (): number =>
    recentStalls().reduce((sum, { ms }) => sum + ms, 0) / STALL_WINDOW_MS;
  return {
    noteSite(ms) {
      probes = [...probes, ms].slice(-PROBES_KEPT);
      probedAt = now();
    },
    noteStall(ms) {
      stalls = [...recentStalls(), { at: now(), ms }];
    },
    waiting() {
      // Все защёлки обновляются на каждом вопросе, даже когда ждать велит другая причина.
      const { rssMb, freeMb } = memory();
      const heavy = rssHigh(rssMb);
      const scarce = freeLow(-freeMb);
      const late = intakeLate(intakeAgeSec() ?? Infinity);
      const stalled = stallsHigh(stallShare());
      if (heavy || scarce) return 'memory';
      if (siteSlow()) return 'site';
      if (late) return 'intake';
      return stalled ? 'stalls' : undefined;
    },
  };
}

/** Проба сайта раз в пять секунд; без потока пробы устаревают, и уплотнение ждёт само. */
export function startSiteProbe(
  note: (ms: number) => void,
  onError: (error: Error) => void,
  options: { readonly ports?: readonly number[]; readonly everyMs?: number } = {},
): () => void {
  const { ports = SITE_PORTS, everyMs = PROBE_EVERY_MS } = options;
  const worker = new Worker(PROBE_SOURCE, {
    eval: true,
    execArgv: [],
    workerData: { ports, everyMs, timeoutMs: PROBE_TIMEOUT_MS },
  });
  worker.on('message', note);
  worker.on('error', onError);
  worker.unref();
  return () => void worker.terminate();
}
