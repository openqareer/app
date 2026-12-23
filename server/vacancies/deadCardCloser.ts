/**
 * B891: карточка, где сняты все вакансии склейки, закрывается только по подтверждению: каждая её
 * страница отвечает «нет» на обычный GET или словами самой площадки (`closurePages.ts`). 429, сбой
 * и непонятный ответ ответом не считаются.
 * Отмечает такие склейки проход по каталогу (`catalogTextRecord.ts`).
 * Включается `OPENQAREER_CLOSE_DEAD_CARDS=on`, по умолчанию выключено.
 */
import type { DatabaseSync } from 'node:sqlite';
import type { VacancyCluster } from '../domain/unifiedVacancy';
import { deadClusterReader, type CardWriter } from './catalogTextRecord';
import { createClosureProbe } from './closurePages';
import { readDiskCapacity } from './diskCapacity';
import { logGoneEvidence } from './goneEvidence';
import { isPublicHttpUrl, judgeLinkOutcome, type LinkProbe } from './linkLivenessProbe';
import { createLoopGate } from './loopGate';
import { createWalGate } from './textFillGuard';

/** Пауза перед каждым запросом: площадку спрашиваем не чаще раза в секунду. */
const REQUEST_PAUSE_MS = 1_000;
/** Неподтверждённую спрашиваем снова не раньше. */
const RECHECK_MS = 86_400_000;
/** Если разных адресов у склейки больше, она остаётся открытой. */
const MAX_PAGES = 10;
const WAITING_MS = 60_000;
const REPORT_EVERY_ASKED = 100;

export type CloseOutcome = 'closed' | 'kept' | 'idle';

export interface DeadCardOptions {
  readonly now?: () => number;
  readonly pause?: () => Promise<void>;
}

const sleep = () =>
  new Promise<void>((done) => {
    setTimeout(done, REQUEST_PAUSE_MS).unref();
  });

export function createDeadCardCloser(
  database: DatabaseSync,
  writer: CardWriter,
  probe: LinkProbe,
  options: DeadCardOptions = {},
) {
  const now = options.now ?? Date.now;
  const pause = options.pause ?? sleep;
  const deadCluster = deadClusterReader(database);
  const next = database.prepare(
    `SELECT cluster_id AS id FROM catalog_dead_card
      WHERE checked_ms IS NULL OR checked_ms < ? ORDER BY checked_ms LIMIT 1`,
  );
  const asked = database.prepare(
    'UPDATE catalog_dead_card SET checked_ms = ? WHERE cluster_id = ?',
  );
  const forget = database.prepare('DELETE FROM catalog_dead_card WHERE cluster_id = ?');

  /** Все адреса склейки ответили «нет»; иначе закрывать нечем подтвердить. */
  async function pagesSayNo(cluster: VacancyCluster): Promise<boolean> {
    const urls = [
      ...new Set([cluster.primaryUrl, ...cluster.sources.map((source) => source.sourceUrl)]),
    ].filter(Boolean);
    if (urls.length === 0 || urls.length > MAX_PAGES || !urls.every(isPublicHttpUrl)) return false;
    const evidence: Parameters<typeof logGoneEvidence>[1][] = [];
    for (const url of urls) {
      await pause();
      const outcome = await probe(url);
      const judgement = judgeLinkOutcome(outcome, url);
      if (judgement.verdict !== 'gone') return false;
      evidence.push({ id: cluster.id, url, status: outcome.status, ...judgement });
    }
    evidence.forEach((details) => logGoneEvidence('dead_card', details));
    return true;
  }

  return {
    async step(): Promise<CloseOutcome> {
      const row = next.get(now() - RECHECK_MS) as { id: string } | undefined;
      if (!row) return 'idle';
      const cluster = deadCluster(row.id);
      if (!cluster) {
        forget.run(row.id);
        return 'kept';
      }
      // Отметка до запросов: сбой на одной склейке не держит очередь.
      asked.run(now(), row.id);
      // Пока спрашивали, склейка могла ожить: проверяется ещё раз.
      if (!(await pagesSayNo(cluster)) || !deadCluster(row.id)) return 'kept';
      writer.deleteCluster(row.id);
      forget.run(row.id);
      return 'closed';
    },
  };
}

export function scheduleDeadCardCloser(
  database: DatabaseSync,
  writer: CardWriter,
  log: {
    info(context: Record<string, unknown>, message: string): void;
    error(context: Record<string, unknown>, message: string): void;
  },
): void {
  if (process.env.OPENQAREER_CLOSE_DEAD_CARDS !== 'on') return;
  const closer = createDeadCardCloser(database, writer, createClosureProbe());
  const walOpen = createWalGate();
  const loopFree = createLoopGate();
  const total = { closed: 0, kept: 0 };
  const run = async (): Promise<void> => {
    let delay = REQUEST_PAUSE_MS;
    try {
      const wal = readDiskCapacity(database.location() ?? undefined)?.walSizeMb ?? 0;
      if (!walOpen(wal)) {
        delay = WAITING_MS;
      } else if (loopFree()) {
        const outcome = await closer.step();
        if (outcome === 'idle') {
          delay = WAITING_MS;
        } else {
          total[outcome] += 1;
          if ((total.closed + total.kept) % REPORT_EVERY_ASKED === 0) {
            log.info({ ...total }, 'dead-card-progress');
          }
        }
      }
    } catch (error: unknown) {
      log.error({ errorName: (error as Error).name }, 'dead-card-failed');
      delay = WAITING_MS;
    }
    setTimeout(() => void run(), delay).unref();
  };
  setTimeout(() => void run(), WAITING_MS).unref();
}
