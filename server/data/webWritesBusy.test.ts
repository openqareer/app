import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { afterEach, describe, expect, it } from 'vitest';
import { AuthService } from '../auth/authService';
import { SqliteCandidateStore } from './sqliteCandidateStore';

/**
 * B702 (прод 16.12): выкаченный веб в первые минуты стоял 2,2–2,9 с — ровно столько,
 * сколько обслуживание держало блокировку записи. Ждали синхронно на главном потоке.
 */

const cleanups: Array<() => void> = [];
afterEach(() => cleanups.splice(0).forEach((cleanup) => cleanup()));

/** Ниже busy_timeout соединения: выше этого значит, что поток ждал блокировку. */
const NOT_WAITED_MS = 1_000;

async function setup() {
  const directory = mkdtempSync(join(tmpdir(), 'web-writes-'));
  const databasePath = join(directory, 'app.db');
  const candidates = new SqliteCandidateStore({
    databasePath,
    encryptionKey: Buffer.alloc(32, 7),
  });
  const auth = new AuthService({ databasePath, candidateStore: candidates });
  await auth.seedAccounts(
    [{ username: 'one.test', password: 'password-long-enough-1', role: 'candidate' }],
    candidates,
  );
  const login = await auth.login('one.test', 'password-long-enough-1');
  const maintenance = new DatabaseSync(databasePath);
  cleanups.push(() => {
    if (maintenance.isTransaction) maintenance.exec('ROLLBACK');
    maintenance.close();
    auth.close();
    candidates.close();
    rmSync(directory, { recursive: true, force: true });
  });
  return { candidates, auth, token: login!.sessionToken, maintenance };
}

const lastSeen = (database: DatabaseSync) =>
  (database.prepare('SELECT last_seen_at AS at FROM sessions').get() as { at: string }).at;

const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

describe('веб не ждёт чужую блокировку записи на главном потоке (B702)', () => {
  it('вход по сессии проходит сразу, а сдвиг срока откладывается до следующего запроса', async () => {
    const { auth, token, maintenance } = await setup();
    const before = lastSeen(maintenance);
    maintenance.exec('BEGIN IMMEDIATE');
    const startedAt = performance.now();

    const principal = await auth.authenticate(token);

    expect(principal?.role).toBe('candidate');
    expect(performance.now() - startedAt).toBeLessThan(NOT_WAITED_MS);
    maintenance.exec('ROLLBACK');
    expect(lastSeen(maintenance)).toBe(before);

    await pause(5);
    await auth.authenticate(token);
    expect(lastSeen(maintenance) > before).toBe(true);
  });

  it('уборка документов без просроченных не берёт блокировку вовсе', async () => {
    const { candidates, maintenance } = await setup();
    maintenance.exec('BEGIN IMMEDIATE');
    const startedAt = performance.now();

    expect(candidates.purgeExpiredDocuments(new Date().toISOString(), 100)).toBe(0);

    expect(performance.now() - startedAt).toBeLessThan(NOT_WAITED_MS);
  });

  it('уборка с просроченным документом бросает занятость сразу, а не ждёт', async () => {
    const { candidates, maintenance } = await setup();
    const candidate = candidates.createCandidate({ dataClass: 'synthetic', locale: 'ru-RU' });
    const { document } = candidates.saveDocument(candidate.id, {
      kind: 'resume',
      source: 'upload',
      fileName: 'resume.pdf',
      mimeType: 'application/pdf',
      contentBase64: Buffer.from('%PDF resume').toString('base64'),
      extractedText: 'Опыт.',
      parseStatus: 'ready',
    });
    candidates.setDocumentRetention(
      candidate.id,
      document.id,
      '2026-09-01T00:00:00.000Z',
      '2026-08-13T10:00:00.000Z',
    );
    maintenance.exec('BEGIN IMMEDIATE');
    const startedAt = performance.now();

    expect(() => candidates.purgeExpiredDocuments('2026-09-02T00:00:00.000Z', 100)).toThrow(
      /locked/iu,
    );

    expect(performance.now() - startedAt).toBeLessThan(NOT_WAITED_MS);
    maintenance.exec('ROLLBACK');
    expect(candidates.purgeExpiredDocuments('2026-09-02T00:00:00.000Z', 100)).toBe(1);
  });

  it('уборка сроков хранения ждёт блокировку вне потока и доделывает работу', async () => {
    const { auth, maintenance } = await setup();
    maintenance.exec('BEGIN IMMEDIATE');
    let released = false;
    setTimeout(() => {
      released = true;
      maintenance.exec('ROLLBACK');
    }, 100);

    await expect(auth.purgeExpiredRetention(new Date().toISOString())).resolves.toEqual({
      consents: 0,
      securityLog: 0,
    });

    expect(released).toBe(true);
  });
});
