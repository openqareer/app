/**
 * B889: таймер исправления дат публикации из будущего в строках каталога. Первый проход —
 * через минуту после старта, дальше раз в час: строки приходят и с новыми обходами.
 */
import type { DatabaseSync } from 'node:sqlite';
import { healFuturePublished } from './catalogFuturePublished';

interface HealLog {
  info(details: Record<string, unknown>, message: string): void;
  error(details: Record<string, unknown>, message: string): void;
}

const FIRST_RUN_MS = 60_000;
const EVERY_MS = 60 * 60_000;

export function scheduleCatalogFuturePublished(database: DatabaseSync, log: HealLog): () => void {
  let timer: NodeJS.Timeout | undefined;
  const run = () => {
    try {
      const healed = healFuturePublished(database, Date.now());
      if (healed > 0) log.info({ healed }, 'catalog-future-published-healed');
    } catch (error: unknown) {
      log.error(
        { errorName: error instanceof Error ? error.name : 'UnknownError' },
        'catalog-future-published-failed',
      );
    }
    timer = setTimeout(run, EVERY_MS);
    timer.unref();
  };
  timer = setTimeout(run, FIRST_RUN_MS);
  timer.unref();
  return () => clearTimeout(timer);
}
