import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { afterEach, describe, expect, it } from 'vitest';
import { SealedText } from './sealedText';
import { SqliteNotificationRepository } from './sqliteNotificationRepository';

/**
 * B702 (прод 16.12): опрос доставки раз в 15 с открывал запись, даже когда слать нечего,
 * и ждал блокировку обслуживания синхронно — веб стоял до 1,9 с.
 */

const cleanups: Array<() => void> = [];
afterEach(() => cleanups.splice(0).forEach((cleanup) => cleanup()));

/** Ниже busy_timeout соединения: выше этого значит, что поток ждал блокировку. */
const NOT_WAITED_MS = 1_000;
const NOW = '2026-12-16T12:00:00.000Z';

function setup() {
  const directory = mkdtempSync(join(tmpdir(), 'claim-busy-'));
  const databasePath = join(directory, 'app.db');
  const seed = new DatabaseSync(databasePath);
  seed.exec('PRAGMA journal_mode = WAL; CREATE TABLE candidates (id TEXT PRIMARY KEY) STRICT;');
  seed.prepare('INSERT INTO candidates (id) VALUES (?)').run('candidate-a');
  const repository = new SqliteNotificationRepository(
    { databasePath },
    new SealedText(Buffer.alloc(32, 4)),
  );
  cleanups.push(() => {
    if (seed.isTransaction) seed.exec('ROLLBACK');
    seed.close();
    repository.close();
    rmSync(directory, { recursive: true, force: true });
  });
  return { repository, maintenance: seed };
}

function queueEmail(repository: SqliteNotificationRepository) {
  repository.setPreference('candidate-a', 'ev-reply', { app: false, email: true, telegram: false }, NOW);
  repository.recordEvent(
    'candidate-a',
    {
      idempotencyKey: 'one',
      kind: 'employer_reply',
      sourceType: 'application',
      sourceId: 'source-one',
      createdAt: NOW,
    },
    NOW,
  );
}

describe('опрос доставки уведомлений не ждёт чужую блокировку записи (B702)', () => {
  it('когда слать нечего, блокировка не берётся вовсе', () => {
    const { repository, maintenance } = setup();
    maintenance.exec('BEGIN IMMEDIATE');
    const startedAt = performance.now();

    expect(repository.claimDueDeliveries(NOW, 10)).toEqual([]);

    expect(performance.now() - startedAt).toBeLessThan(NOT_WAITED_MS);
  });

  it('при занятой блокировке доставка берётся следующим опросом', () => {
    const { repository, maintenance } = setup();
    queueEmail(repository);
    maintenance.exec('BEGIN IMMEDIATE');
    const startedAt = performance.now();

    expect(repository.claimDueDeliveries(NOW, 10)).toEqual([]);

    expect(performance.now() - startedAt).toBeLessThan(NOT_WAITED_MS);
    maintenance.exec('ROLLBACK');
    expect(repository.claimDueDeliveries(NOW, 10)).toMatchObject([{ channel: 'email' }]);
  });
});
