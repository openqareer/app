import { DatabaseSync } from 'node:sqlite';
import { describe, expect, it, vi } from 'vitest';
import { createDiskSpaceAlert } from './diskSpaceAlert';
import { createPassCursor } from './passCursor';

const sent = { status: 'sent', httpStatus: 200, messageId: 1 } as const;
const snapshot = (diskFreeMb: number) => ({
  dbSizeMb: 73_000,
  walSizeMb: 256,
  diskFreeMb,
  diskFreePct: 1,
});

const NOW = Date.parse('2026-12-16T10:00:00Z');
const network = { status: 'failed', reason: 'network' };
const rejected = { status: 'failed', reason: 'http', httpStatus: 429 };

function setup(database = new DatabaseSync(':memory:'), outcome: unknown = sent, start = NOW) {
  let now = start;
  const texts: string[] = [];
  const log = { error: vi.fn() };
  const alert = createDiskSpaceAlert({
    database,
    log,
    now: () => now,
    notify: async (text) => (texts.push(text), outcome as typeof sent),
  });
  return { alert, texts, log, database, advance: (ms: number) => (now += ms) };
}

const DAY = 24 * 60 * 60_000;
const HOUR = 60 * 60_000;
const GB = 1024;

describe('B878 disk space alert', () => {
  it('stays silent while there is still room', async () => {
    const { alert, texts } = setup();
    await alert(snapshot(14 * GB));
    await alert(snapshot(8 * GB));
    expect(texts).toEqual([]);
  });

  it('warns below 8 GB once a day, and again at once below 4 GB', async () => {
    const { alert, texts, advance } = setup();
    await alert(snapshot(7.9 * GB));
    await alert(snapshot(6 * GB));
    expect(texts).toHaveLength(1);
    expect(texts[0]).toContain('7,9 ГБ, это меньше 8 ГБ');
    await alert(snapshot(3.9 * GB));
    await alert(snapshot(3 * GB));
    expect(texts).toHaveLength(2);
    expect(texts[1]).toContain('меньше 4 ГБ');
    advance(DAY);
    await alert(snapshot(3 * GB));
    expect(texts).toHaveLength(3);
  });

  it('remembers what it sent across a restart', async () => {
    const first = setup();
    await first.alert(snapshot(7 * GB));
    const second = setup(first.database);
    await second.alert(snapshot(7 * GB));
    expect(second.texts).toEqual([]);
  });

  it.each([network, { status: 'failed', reason: 'invalid_response', httpStatus: 200 }])(
    'waits an hour when the answer never arrived ($reason): the message may be delivered',
    async (outcome) => {
      const { alert, texts, advance, database } = setup(undefined, outcome);
      await alert(snapshot(7 * GB));
      advance(HOUR - 1);
      await alert(snapshot(7 * GB));
      expect(texts).toHaveLength(1);
      const restarted = setup(database, outcome, NOW + HOUR - 1);
      await restarted.alert(snapshot(7 * GB));
      expect(restarted.texts).toEqual([]);
      restarted.advance(1);
      await restarted.alert(snapshot(7 * GB));
      expect(restarted.texts).toHaveLength(1);
    },
  );

  it('keeps the stricter warning on time while the milder one is unconfirmed', async () => {
    const { alert, texts } = setup(undefined, network);
    await alert(snapshot(7 * GB));
    await alert(snapshot(3 * GB));
    expect(texts).toHaveLength(2);
  });

  it('retries at the next check when Telegram rejects the message', async () => {
    const { alert, texts } = setup(undefined, rejected);
    await alert(snapshot(7 * GB));
    await alert(snapshot(7 * GB));
    expect(texts).toHaveLength(2);
  });

  it('logs why the message was not sent, without its text', async () => {
    const { alert, log } = setup(undefined, rejected);
    await alert(snapshot(7 * GB));
    expect(log.error).toHaveBeenCalledWith(
      { status: 'failed', reason: 'http', httpStatus: 429 },
      'disk-space-alert-not-sent',
    );
  });

  it('reads marks left by the 15 and 8 GB thresholds without an extra message', async () => {
    const database = new DatabaseSync(':memory:');
    createPassCursor(database, {
      name: 'disk-space-alert',
      version: '1',
      accepts: (value): value is Record<string, number> => typeof value === 'object',
    }).save({ '15': NOW - HOUR, '8': NOW - HOUR });
    const { alert, texts, log } = setup(database);
    await alert(snapshot(12 * GB));
    await alert(snapshot(7 * GB));
    expect(texts).toEqual([]);
    expect(log.error).not.toHaveBeenCalled();
  });

  it('does not repeat every check when the database cannot be written', async () => {
    const { alert, texts, database } = setup();
    database.exec('PRAGMA query_only = 1');
    await alert(snapshot(7 * GB));
    await alert(snapshot(7 * GB));
    expect(texts).toHaveLength(1);
  });
});
