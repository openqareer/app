import { describe, expect, it } from 'vitest';
import { MaintenanceWorker, type MaintenanceLog } from './maintenanceWorker';

describe('MaintenanceWorker: журнал глубокого догона и переписи индекса (B901)', () => {
  it('окно догона и перепись попадают в журнал со своими числами', () => {
    const entries: Array<{ context: Record<string, unknown>; msg: string }> = [];
    const log: MaintenanceLog = {
      info: (context, msg) => entries.push({ context, msg }),
      warn: (context, msg) => entries.push({ context, msg }),
      error: (context, msg) => entries.push({ context, msg }),
    };
    const worker = new MaintenanceWorker({
      engine: {} as never,
      log,
      titleParse: {
        step: () => ({
          scanned: 0,
          backfilled: 3,
          newKeys: 0,
          pruned: 0,
          passFinished: false,
          poolRowsScanned: 100,
          deepWindow: { found: 3, publishedMs: 1_700_000_000_000 },
          rewrite: { rows: 40, biggestPiece: 20 },
        }),
        countKeys: () => 0,
      },
    });

    worker.runTitleParseStep();

    const context = (msg: string) => entries.find((entry) => entry.msg === msg)?.context;
    expect(context('title-parse-deep-window')).toEqual({
      found: 3,
      publishedMs: 1_700_000_000_000,
    });
    expect(context('title-parse-index-rewrite')).toEqual({ rows: 40, biggestPiece: 20 });
  });
});
