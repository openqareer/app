import { cabinetB640Enabled, type CabinetB640Config } from '../auth/cabinetB640Access';
import type { UserDirectory } from '../auth/userDirectory';
import type { SqliteHhRaiseRepository } from './sqliteHhRaiseRepository';

/** Сколько ждать исхода взятого клиентом задания, прежде чем считать его брошенным. */
export const STALE_RUNNING_MS = 15 * 60_000;

/**
 * B699: планировщик только ставит задание в очередь кандидата; ничего не исполняет и в hh не ходит.
 * Исполняет клиент в окне сессии кандидата (claim → result). Берёт только кандидатов с флагом B640.
 */
export function queueDueRaises(
  repository: SqliteHhRaiseRepository,
  now: Date,
  isFlagged: (candidateId: string) => boolean,
  limit = 50,
): number {
  repository.releaseStale(new Date(now.getTime() - STALE_RUNNING_MS).toISOString(), now.toISOString());
  let queued = 0;
  for (const row of repository.listDue(now.toISOString(), limit)) {
    if (!isFlagged(row.candidateId)) continue;
    repository.enqueue(row.candidateId, row.resumeId, now.toISOString());
    queued += 1;
  }
  return queued;
}

/** Предвыборка флага набором: один запрос на проход, между проходами не кэшируется. */
export async function candidateFlagsFor(
  directory: UserDirectory,
  config: CabinetB640Config,
  candidateIds: readonly string[],
): Promise<(candidateId: string) => boolean> {
  const users = candidateIds.length === 0 ? new Map() : await directory.usersOfCandidates(candidateIds);
  return (candidateId) => {
    const user = users.get(candidateId);
    return cabinetB640Enabled(config, user?.role === 'candidate' ? user.username : undefined);
  };
}

/** Проход по настоящим пользователям: флаги читаются набором для всей выборки. Сбой чтения роняет проход. */
export async function queueDueRaisesFor(
  repository: SqliteHhRaiseRepository,
  now: Date,
  loadFlags: (candidateIds: readonly string[]) => Promise<(candidateId: string) => boolean>,
  limit = 50,
): Promise<number> {
  repository.releaseStale(new Date(now.getTime() - STALE_RUNNING_MS).toISOString(), now.toISOString());
  const due = repository.listDue(now.toISOString(), limit);
  const flagged = await loadFlags(due.map((row) => row.candidateId));
  return queueDueRaises(repository, now, flagged, limit);
}
