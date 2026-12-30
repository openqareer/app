import type { DatabaseSync } from 'node:sqlite';
import { boardNameLimit, boardNameMode } from '../boardNameCode';
import { CompanyCuration } from '../curation/companyCuration';
import { curationQueues } from '../curation/curationQueues';
import { FreehireClient } from '../freehire/freehireClient';
import { BoardNameJob } from './boardNameJob';
import { BOARD_NAME_ACTOR } from './boardNameRecords';
import { PAYCOR_NAMES_ACTOR, startPaycorNames } from './paycorNames';

const EVERY_MS = 60_000;

interface StartOptions {
  readonly db: DatabaseSync;
  readonly encryptionKey: Buffer;
  readonly log: {
    info(fields: Record<string, unknown>, message: string): void;
    error(fields: Record<string, unknown>, message: string): void;
  };
}

function buildJob({ db, encryptionKey, log }: StartOptions, mode: 'count' | 'on'): BoardNameJob {
  const curation = new CompanyCuration(db, curationQueues(db, { encryptionKey }));
  const freehire = new FreehireClient();
  return new BoardNameJob(
    db,
    { mode, limit: boardNameLimit() },
    {
      companyCard: (slug) => freehire.companyCard(slug),
      pause: (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
      rename: (companyKey, name) =>
        void curation.editFields(companyKey, { name }, BOARD_NAME_ACTOR),
      log: (fields, message) => log.info(fields, message),
    },
  );
}

/** B984: the checked file, under its own key; writes through the same edit layer. */
function startPaycorFile({ db, encryptionKey, log }: StartOptions): void {
  const curation = new CompanyCuration(db, curationQueues(db, { encryptionKey }));
  startPaycorNames(
    db,
    (companyKey, name) => void curation.editFields(companyKey, { name }, PAYCOR_NAMES_ACTOR),
    log,
  );
}

/** Its own timer: a request to a platform waits longer than a worker turn may. */
export function startBoardNames(options: StartOptions): void {
  startPaycorFile(options);
  const mode = boardNameMode();
  if (mode === 'off') return;
  const job = buildJob(options, mode);
  setInterval(() => {
    void job
      .tick()
      .then((totals) => {
        if (totals) options.log.info({ ...totals, mode }, 'board-names-turn');
      })
      .catch((error: unknown) =>
        options.log.error(
          { reason: error instanceof Error ? error.message : 'unknown' },
          'board-names-failed',
        ),
      );
  }, EVERY_MS).unref();
}
