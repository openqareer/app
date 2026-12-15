import { join } from 'node:path';
import { IpCountryDirectory } from './ipCountryDirectory';
import type { IpCountryResolver } from './userRegionSignals';

/** B861: резолвер страны по IP, подключённый процессом; без него признак отсутствует. */
let installed: IpCountryResolver | null = null;

export function currentIpCountryResolver(): IpCountryResolver | undefined {
  return installed ?? undefined;
}

export function installIpCountryResolver(resolver: IpCountryResolver | null): void {
  installed = resolver;
}

interface ScheduleLog {
  info(details: Record<string, unknown>, message: string): void;
  warn(details: Record<string, unknown>, message: string): void;
}

const FIRST_CHECK_MS = 2 * 60_000;
const CHECK_INTERVAL_MS = 12 * 60 * 60_000;

/**
 * Кэш читается при старте, проверка свежести раз в 12 часов, скачивание — только когда кэшу больше
 * 25 суток (то есть раз в месяц). Запрос пользователя сеть не ждёт: поиск идёт по памяти.
 * Отключается переменной OPENQAREER_IP_COUNTRY=off и в тестовых выпусках.
 */
export function scheduleIpCountryRefresh(options: {
  readonly databaseDirectory: string;
  readonly release: string;
  readonly disabled?: boolean;
  readonly log: ScheduleLog;
}): () => void {
  if (options.disabled || /^test/u.test(options.release)) return () => undefined;
  const directory = new IpCountryDirectory({ cacheDir: join(options.databaseDirectory, 'ip-country'), log: options.log });
  installIpCountryResolver((ip) => directory.lookup(ip));
  void directory.loadFromDisk().catch(() => false); // не задерживает старт сайта и /health
  const run = () => void directory.refresh().catch(() => undefined);
  const first = setTimeout(run, FIRST_CHECK_MS);
  const interval = setInterval(run, CHECK_INTERVAL_MS);
  first.unref();
  interval.unref();
  return () => {
    clearTimeout(first);
    clearInterval(interval);
    installIpCountryResolver(null);
  };
}
