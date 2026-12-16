import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import type { AccountOpsStore } from './accountOpsStore';
import { SqliteCandidateStore } from '../data/sqliteCandidateStore';
import { AuthService } from './authService';

const directories: string[] = [];
afterEach(() => directories.splice(0).forEach((directory) => rmSync(directory, { recursive: true, force: true })));

function authWith(steps: string[], fail?: string) {
  const record = async (step: string) => {
    steps.push(step);
    if (step === fail) throw new Error('users database down');
  };
  const accountOps = {
    stampContractEndByCandidate: () => record('stamp'),
    clearContractEndByCandidate: () => record('clear'),
    forgetCandidate: () => record('forget'),
  } as unknown as AccountOpsStore;
  const directory = mkdtempSync(join(tmpdir(), 'oq-erase-'));
  directories.push(directory);
  const databasePath = join(directory, 'auth.db');
  // Базовую схему (в том числе журнал миграций) создаёт хранилище кандидатов.
  new SqliteCandidateStore({ databasePath, encryptionKey: Buffer.alloc(32, 5) }).close();
  return Object.assign(new AuthService({ databasePath }), { accountOps });
}

describe('B859: порядок удаления аккаунта кандидата', () => {
  it('дата конца договора, затем данные, затем пользователь', async () => {
    const steps: string[] = [];
    await authWith(steps).eraseCandidateAccount('c1', () => steps.push('purge'));
    expect(steps).toEqual(['stamp', 'purge', 'forget']);
  });

  it('сбой на дате конца договора не стирает ничего', async () => {
    const steps: string[] = [];
    const erase = authWith(steps, 'stamp').eraseCandidateAccount('c1', () => steps.push('purge'));
    await expect(erase).rejects.toThrow('users database down');
    expect(steps).toEqual(['stamp']);
  });

  it('сбой стирания данных оставляет пользователя: удаление можно повторить', async () => {
    const steps: string[] = [];
    const erase = authWith(steps).eraseCandidateAccount('c1', () => {
      throw new Error('disk');
    });
    await expect(erase).rejects.toThrow('disk');
    expect(steps).toEqual(['stamp']);
  });

  it('повторное удаление администратором стирает пользователя, даже если данных карточки уже нет', async () => {
    const steps: string[] = [];
    const auth = Object.assign(authWith(steps), { candidateStore: { deleteCandidate: () => false } });
    const dossiers = (auth as unknown as { candidateDossiers(): { remove(id: string): Promise<void> } }).candidateDossiers();
    await dossiers.remove('c1');
    expect(steps).toEqual(['stamp', 'forget']);
  });

  it('стирание отменилось после даты: дата снимается, пользователь остаётся', async () => {
    const steps: string[] = [];
    await authWith(steps).eraseCandidateAccount('c1', () => false);
    expect(steps).toEqual(['stamp', 'clear']);
  });
});
