import { DatabaseSync } from 'node:sqlite';
import { describe, expect, it, vi } from 'vitest';
import { createDiskSpaceAlert } from './diskSpaceAlert';

const sent = { status: 'sent', httpStatus: 200, messageId: 1 } as const;
const snapshot = (diskFreeMb: number) => ({
  dbSizeMb: 73_000,
  walSizeMb: 256,
  diskFreeMb,
  diskFreePct: 1,
});

function setup(database = new DatabaseSync(':memory:'), outcome: unknown = sent) {
  let now = Date.parse('2026-12-16T10:00:00Z');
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

describe('B878 disk space alert', () => {
  it('stays silent with room to spare', async () => {
    const { alert, texts } = setup();
    await alert(snapshot(16 * 1024));
    expect(texts).toEqual([]);
  });

  it('warns below 15 GB once a day, and again at once below 8 GB', async () => {
    const { alert, texts, advance } = setup();
    await alert(snapshot(14 * 1024));
    await alert(snapshot(13 * 1024));
    expect(texts).toHaveLength(1);
    expect(texts[0]).toContain('14,0 ГБ');
    await alert(snapshot(7 * 1024));
    await alert(snapshot(6 * 1024));
    expect(texts).toHaveLength(2);
    advance(DAY);
    await alert(snapshot(6 * 1024));
    expect(texts).toHaveLength(3);
  });

  it('remembers what it sent across a restart', async () => {
    const first = setup();
    await first.alert(snapshot(7 * 1024));
    const second = setup(first.database);
    await second.alert(snapshot(7 * 1024));
    expect(second.texts).toEqual([]);
  });

  it('retries after a failed delivery', async () => {
    const { alert, texts, log } = setup(undefined, { status: 'failed', reason: 'network' });
    await alert(snapshot(7 * 1024));
    await alert(snapshot(7 * 1024));
    expect(texts).toHaveLength(2);
    expect(log.error).toHaveBeenCalled();
  });

  it('does not repeat every check when the database cannot be written', async () => {
    const { alert, texts, database } = setup();
    database.exec('PRAGMA query_only = 1');
    await alert(snapshot(7 * 1024));
    await alert(snapshot(7 * 1024));
    expect(texts).toHaveLength(1);
  });
});
