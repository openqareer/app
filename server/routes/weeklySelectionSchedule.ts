import { DatabaseSync } from 'node:sqlite';
import type { FastifyInstance } from 'fastify';
import { userDirectoryFor } from '../auth/userDirectory';
import { candidateFlagsFor } from '../candidate/hhRaiseQueue';
import type { SqliteCandidateStatusRepository } from '../candidate/sqliteCandidateStatusRepository';
import { runWeeklySelection, type WeeklySelectionJobDeps } from '../candidate/weeklySelectionJob';
import { withoutMovedCards } from '../vacancies/closedCards';
import type { MatchedVacancyItem } from '../vacancies/multiSourceVacancyEngine';
import { readTodayMatchedVacancies } from './applicationRoutes';
import type { RouteDeps } from './deps';
import { notificationRepositoryFor } from './notificationRepositoryAccess';

const HOUR_MS = 60 * 60_000;
/** Первый проход — не в окне здоровья выката. */
const FIRST_RUN_MS = 5 * 60_000;

/** B649: без флага нового кабинета фоновая задача кандидата не берёт. */
export function flaggedCandidates(
  candidates: readonly string[],
  isFlagged: (candidateId: string) => boolean,
): readonly string[] {
  return candidates.filter(isFlagged);
}

async function readFlagged(deps: RouteDeps, ids: readonly string[]): Promise<readonly string[]> {
  if (ids.length === 0) return [];
  const users = new DatabaseSync(deps.config.databasePath, { readOnly: true });
  try {
    return flaggedCandidates(
      ids,
      await candidateFlagsFor(userDirectoryFor(deps.config, users), deps.config, ids),
    );
  } finally {
    users.close();
  }
}

/** Новое в ролях кандидата; карточка, заведённая из-за закрытия другой (B996), новой не считается. */
export function freshForSelection(
  engine: Parameters<typeof withoutMovedCards>[0],
  matched: readonly MatchedVacancyItem[],
  since: Date,
): readonly string[] {
  const from = since.toISOString();
  const fresh = matched.filter(
    (item) => item.explanation.roleMatch !== 'none' && item.cluster.firstObservedAt > from,
  );
  return withoutMovedCards(engine, fresh, (item) => item.cluster.id).map((item) => item.cluster.id);
}

function jobDeps(
  app: FastifyInstance,
  deps: RouteDeps,
  repository: SqliteCandidateStatusRepository,
): WeeklySelectionJobDeps {
  return {
    candidates: () => readFlagged(deps, repository.weeklySelectionCandidates()),
    // Удалённый или отключённый во время прохода отсекается перед уведомлением.
    stillEligible: async (candidateId) => (await readFlagged(deps, [candidateId])).length === 1,
    freshVacancies: async (candidateId, since) => {
      const { matched } = await readTodayMatchedVacancies(deps, candidateId);
      return freshForSelection(deps.multiSourceEngine, matched, since);
    },
    record: (candidateId, input) => notificationRepositoryFor(deps).recordEvent(candidateId, input),
    logError: (candidateId, error) =>
      app.log.error(
        {
          code: 'weekly_selection_candidate_failed',
          candidateId,
          failureType: error instanceof Error ? error.name : 'UnknownError',
        },
        'weekly-selection-candidate-failed',
      ),
  };
}

/**
 * B779: раз в час проверяем, не пора ли разослать недельную подборку. Повтор в ту же неделю
 * не создаёт второго уведомления (ключ недели), поэтому частый проход безопасен.
 */
export function startWeeklySelectionJob(
  app: FastifyInstance,
  deps: RouteDeps,
  repository: SqliteCandidateStatusRepository,
): void {
  const job = jobDeps(app, deps, repository);
  let running = false;
  const run = async () => {
    if (running) return;
    running = true;
    try {
      const result = await runWeeklySelection(job, new Date());
      if (result.sent > 0 || result.failed > 0) app.log.info(result, 'weekly-selection-run');
    } catch (error) {
      app.log.error(
        {
          code: 'weekly_selection_failed',
          failureType: error instanceof Error ? error.name : 'UnknownError',
        },
        'weekly-selection-failed',
      );
    } finally {
      running = false;
    }
  };
  const first = setTimeout(() => void run(), FIRST_RUN_MS);
  first.unref();
  const timer = setInterval(() => void run(), HOUR_MS);
  timer.unref();
  app.addHook('onClose', async () => {
    clearTimeout(first);
    clearInterval(timer);
  });
}
