/**
 * B878: когда уплотнению уступить. Сайт — ответ `/health` живых слотов: обращения к базе в вебе
 * синхронные, и ожидание чужой записи задерживает любой ответ. Обслуживание — возраст старейшего
 * результата в буфере сбора и доля времени в стоянках от секунды.
 *
 * Числа по журналу 24.12 07:00 – 25.12 15:54: возраст буфера p90 681 с, p95 966 с; вместе со
 * стоянками эти пороги держали бы уплотнение 7,6 % времени.
 *
 * Память: 25.12 02:55 ядро убило обслуживание при 3,3 ГБ, хотя предел службы 5 ГБ: кончилась память
 * сервера. Процесс 26.12 22:21 – 27.12 13:59 занимал p99 2 775 МБ, максимум 2 944: порог 2 500/2 200
 * держал бы уплотнение 44 % времени, 3 000/2 700 — ни минуты. При одном слоте сайта остаётся около 2 ГБ.
 *
 * Выкатка: тогда же работали оба слота сайта (1 751 и 1 617 МБ), а до скачка свободно было больше
 * 1 ГБ, и порог памяти молчал бы. Поэтому два отвечающих слота — своя причина ждать.
 */
import { Worker } from 'node:worker_threads';
import { readCompactMemory, type CompactMemory } from './poolCompactMemory';

const SITE_PORTS = [3210, 3211];
const PROBE_EVERY_MS = 5_000;
/** Столько проб помнится: минута. */
const PROBES_KEPT = 12;
const SLOW_SITE_MS = 500;
const SLOW_PROBES = 2;
/** Второй слот считается погасшим после стольких проб подряд без него. */
const DEPLOY_OVER_PROBES = 3;
/** Проб нет дольше — ответ сайта неизвестен, уплотнение ждёт. */
const PROBE_STALE_MS = 60_000;
const INTAKE_STOP_SEC = 20 * 60;
const INTAKE_RESUME_SEC = 10 * 60;
const STALL_WINDOW_MS = 5 * 60_000;
const STALL_STOP_SHARE = 0.6;
const STALL_RESUME_SHARE = 0.4;
const RSS_STOP_MB = 3_000;
const RSS_RESUME_MB = 2_700;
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
  const ms = answers.length ? Math.max(...answers) : timeoutMs;
  parentPort.postMessage({ ms, slots: answers.length });
  setTimeout(run, everyMs);
};
run();
`;
const PROBE_TIMEOUT_MS = 3_000;

export type PoolCompactLoadReason = 'memory' | 'deploy' | 'site' | 'intake' | 'stalls';

export interface PoolCompactLoad {
  waiting(): PoolCompactLoadReason | undefined;
  /** Ответ сайта и сколько слотов ответило. */
  noteSite(ms: number, slots: number): void;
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
  readonly memory?: () => CompactMemory | undefined;
  readonly now?: () => number;
}): PoolCompactLoad {
  const { intakeAgeSec, memory = readCompactMemory, now = Date.now } = options;
  let probes: readonly number[] = [];
  let probedAt = -Infinity;
  let deployProbes = 0;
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
    noteSite(ms, slots) {
      deployProbes = slots > 1 ? DEPLOY_OVER_PROBES : Math.max(0, deployProbes - 1);
      probes = [...probes, ms].slice(-PROBES_KEPT);
      probedAt = now();
    },
    noteStall(ms) {
      stalls = [...recentStalls(), { at: now(), ms }];
    },
    waiting() {
      // Все защёлки обновляются на каждом вопросе, даже когда ждать велит другая причина.
      const state = memory();
      const heavy = rssHigh(state?.rssMb ?? Infinity);
      const scarce = freeLow(-(state?.availableMb ?? 0));
      const late = intakeLate(intakeAgeSec() ?? Infinity);
      const stalled = stallsHigh(stallShare());
      if (heavy || scarce) return 'memory';
      if (deployProbes > 0) return 'deploy';
      if (siteSlow()) return 'site';
      if (late) return 'intake';
      return stalled ? 'stalls' : undefined;
    },
  };
}

/** Проба сайта раз в пять секунд; без потока пробы устаревают, и уплотнение ждёт само. */
export function startSiteProbe(
  note: (ms: number, slots: number) => void,
  onError: (error: Error) => void,
  options: { readonly ports?: readonly number[]; readonly everyMs?: number } = {},
): () => void {
  const { ports = SITE_PORTS, everyMs = PROBE_EVERY_MS } = options;
  const worker = new Worker(PROBE_SOURCE, {
    eval: true,
    execArgv: [],
    workerData: { ports, everyMs, timeoutMs: PROBE_TIMEOUT_MS },
  });
  worker.on('message', ({ ms, slots }: { ms: number; slots: number }) => note(ms, slots));
  worker.on('error', onError);
  worker.unref();
  return () => void worker.terminate();
}
