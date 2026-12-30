/**
 * B957: при выкатке на сервере два процесса сайта (новый поднимается рядом, потом 10 минут тёплый
 * резерв), и сборка карт в это время не начинается. Процессы видны в `/proc`: обслуживание работает
 * под тем же пользователем, замок выкатки отпускается раньше, чем гаснет резерв.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';

const SITE_SERVER_ARG = /^\/srv\/openqareer\/.*\/server\.mjs$/u;
const CHECK_EVERY_MS = 2 * 60_000;
/** Вместе со сборкой (~12 минут) укладывается в срок короткого тяжёлого задания (45 минут). */
const MAX_WAIT_MS = 30 * 60_000;

function isSiteProcess(procDir: string, pid: string): boolean {
  try {
    const argv = readFileSync(join(procDir, pid, 'cmdline'), 'utf8').split('\0');
    return argv.some((arg) => SITE_SERVER_ARG.test(arg));
  } catch {
    // Процесс успел завершиться или это не наш процесс.
    return false;
  }
}

/** Где `/proc` нет (macOS, разработка), процессов не видно и ждать нечего. */
export function countSiteProcesses(procDir = '/proc'): number {
  try {
    return readdirSync(procDir).filter((pid) => /^\d+$/u.test(pid) && isSiteProcess(procDir, pid))
      .length;
  } catch {
    return 0;
  }
}

export interface DeployWaitLog {
  info(details: Record<string, unknown>, message: string): void;
  error(details: Record<string, unknown>, message: string): void;
}

export interface DeployWaitOptions {
  readonly count?: () => number;
  readonly sleep?: (ms: number) => Promise<unknown>;
  readonly signal?: AbortSignal;
}

/** Ложь: задание остановлено. Истина: можно собирать, в том числе по истечении предела. */
export async function waitForSingleSiteProcess(
  log: DeployWaitLog,
  { count = countSiteProcesses, sleep, signal }: DeployWaitOptions = {},
): Promise<boolean> {
  const pause = sleep ?? ((ms: number) => delay(ms, undefined, { ref: false, signal }));
  const reason = 'two-site-processes';
  let waitedMs = 0;
  while (!signal?.aborted && count() > 1) {
    if (waitedMs >= MAX_WAIT_MS) {
      log.error({ reason, waitedMs }, 'catalog-sitemaps-wait-limit');
      return true;
    }
    if (waitedMs === 0) log.info({ reason }, 'catalog-sitemaps-waiting');
    try {
      await pause(CHECK_EVERY_MS);
    } catch (error: unknown) {
      if (signal?.aborted) return false;
      throw error;
    }
    waitedMs += CHECK_EVERY_MS;
  }
  if (signal?.aborted) return false;
  if (waitedMs > 0) log.info({ waitedMs }, 'catalog-sitemaps-resumed');
  return true;
}
