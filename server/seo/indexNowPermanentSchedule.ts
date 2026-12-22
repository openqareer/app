/**
 * B916: постоянные страницы и переводы — в IndexNow сразу, отдельно от сборки карты каталога.
 * Та идёт ~20 минут и при частых выкатках не доходит до отправки. Проверка повторяется и без
 * перезапуска: новая статья меняет файл `current`, но не код обслуживания.
 */
import type { DatabaseSync } from 'node:sqlite';
import { createIndexNowPartNotifier } from './indexNow';
import { permanentSitemapUrls, type SitemapUrl } from './sitemapXml';

const FIRST_RUN_MS = 2 * 60_000;
const CHECK_MS = 10 * 60_000;
const RETRY_MS = 60 * 60_000;

interface PermanentIndexNowLog {
  info(details: Record<string, unknown>, message: string): void;
  error(details: Record<string, unknown>, message: string): void;
}

export interface PermanentIndexNowOptions {
  readonly key?: string;
  readonly fetcher?: typeof fetch;
  readonly urls?: () => readonly SitemapUrl[];
}

export function schedulePermanentIndexNow(
  database: DatabaseSync,
  log: PermanentIndexNowLog,
  options: PermanentIndexNowOptions = {},
): () => void {
  const { key = process.env.INDEXNOW_KEY, fetcher, urls = permanentSitemapUrls } = options;
  const notify = createIndexNowPartNotifier(key, log, fetcher);
  if (!notify) return () => undefined;
  let timer: ReturnType<typeof setTimeout>;
  let stopped = false;
  const plan = (delayMs: number) => {
    if (stopped) return;
    timer = setTimeout(tick, delayMs);
    timer.unref();
  };
  const run = async (): Promise<boolean> => {
    try {
      return await notify(database, urls());
    } catch (error: unknown) {
      const errorName = error instanceof Error ? error.name : 'UnknownError';
      log.error({ errorName }, 'indexnow-permanent-failed');
      return false;
    }
  };
  const tick = () => {
    void run().then((done) => plan(done ? CHECK_MS : RETRY_MS));
  };
  plan(FIRST_RUN_MS);
  return () => {
    stopped = true;
    clearTimeout(timer);
  };
}
