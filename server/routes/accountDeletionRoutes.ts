import { t } from '../../shared/i18n/t';
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import type {
  AccountDeletionRequest,
  SqliteAccountDeletionStore,
} from '../auth/accountDeletionStore';
import type { AutomationPausePort } from '../candidate/automationPausePort';
import { requireCabinetB640 } from './cabinetB640Flag';
import { purgeCandidateAccount } from './candidateAccountData';
import type { RouteDeps } from './deps';
import { requireAdminMutation } from './adminAuth';
import { authenticateSession, clearSessionCookie, sendError, withDeps } from './helpers';
import { forgetVaultsOfCandidate } from './siteVaultAccess';

/**
 * B689: «Удалить аккаунт» с отсрочкой. Запрос сразу ставит паузу автооткликов
 * и выключатель действий (LinkedIn по расписанию тоже), данные стираются через
 * 30 дней. B810: сам запрос закрывает все сессии и новый вход, поэтому вернуть
 * аккаунт до срока можно только обращением на privacy@openqareer.com.
 */
export type AccountDeletionRouteDeps = RouteDeps & {
  readonly automationPause: AutomationPausePort;
};
type Bound = RouteDeps & {
  readonly automationPause: AutomationPausePort;
  readonly deletions: SqliteAccountDeletionStore;
};
type Handler = (deps: Bound, request: FastifyRequest, reply: FastifyReply) => Promise<unknown>;

const PATH = '/api/v1/candidate/account/deletion';
const SWEEP_EVERY_MS = 60 * 60 * 1_000;
const SWEEP_BATCH = 50;

function view(request: AccountDeletionRequest | null) {
  return request ? { requestedAt: request.requestedAt, purgeAfter: request.purgeAfter } : null;
}

async function candidateOf(
  deps: Bound,
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<string | null> {
  const principal = await requireCabinetB640(request, reply, deps);
  if (!principal) return null;
  if (!principal.candidate) {
    sendError(reply, request, 401, 'unauthorized', t('Нужна действующая сессия кандидата.'), false);
    return null;
  }
  return principal.candidate.id;
}

const getDeletion: Handler = async (deps, request, reply) => {
  const candidateId = await candidateOf(deps, request, reply);
  if (!candidateId) return reply;
  return { data: view(deps.deletions.get(candidateId)), meta: { requestId: request.id } };
};

const requestDeletion: Handler = async (deps, request, reply) => {
  const candidateId = await candidateOf(deps, request, reply);
  if (!candidateId) return reply;
  // B810: запрос закрывает владельцу вход, поэтому из входа «от имени» его не подать.
  if ((await authenticateSession(request, deps.authService, deps.config))?.impersonatedBy) {
    return sendError(
      reply,
      request,
      403,
      'impersonation_forbidden',
      t('Удаление данных запрашивает только сам владелец аккаунта.'),
      false,
    );
  }
  const now = new Date();
  const existing = deps.deletions.get(candidateId);
  const scheduled =
    existing ??
    deps.deletions.schedule(candidateId, now, deps.automationPause.pause(candidateId, now));
  // B810: с этого момента аккаунт закрыт — все сессии, на всех устройствах.
  await forgetVaultsOfCandidate(deps, request, candidateId);
  const closedSessions = (await deps.authService.revokeCandidateSessions?.(candidateId)) ?? 0;
  clearSessionCookie(reply, deps.config.secureCookies);
  request.log.info(
    { purgeAfter: scheduled.purgeAfter, closedSessions },
    'account-deletion-requested',
  );
  return { data: view(scheduled), meta: { requestId: request.id } };
};

const restoreAccount: Handler = async (deps, request, reply) => {
  const candidateId = await candidateOf(deps, request, reply);
  if (!candidateId) return reply;
  // Сначала дата: при сбое базы запрос на удаление остаётся, и возврат можно повторить.
  await deps.authService.restoreContract?.(candidateId);
  const cancelled = deps.deletions.cancel(candidateId);
  if (cancelled?.pause) deps.automationPause.restore(candidateId, cancelled.pause);
  if (cancelled) request.log.info('account-deletion-cancelled');
  return reply.code(204).send();
};

/**
 * B810: вход закрыт, поэтому вернуть аккаунт по обращению может только
 * администратор. Снимает запрос и паузу, которую поставило удаление.
 */
const cancelByAdmin: Handler = async (deps, request, reply) => {
  const principal = await requireAdminMutation(deps, request, reply);
  if (!principal) return reply;
  if (principal.role !== 'admin') {
    return sendError(reply, request, 403, 'forbidden', t('Нужны права администратора.'), false);
  }
  const { userId } = request.params as { userId: string };
  const candidateId = (await deps.authService.getUser?.(userId))?.candidateId;
  if (candidateId && deps.deletions.get(candidateId)) await deps.authService.restoreContract?.(candidateId);
  const cancelled = candidateId ? deps.deletions.cancel(candidateId) : null;
  if (!candidateId || !cancelled) {
    return sendError(reply, request, 404, 'deletion_not_found', t('Запроса на удаление нет.'), false);
  }
  if (cancelled.pause) deps.automationPause.restore(candidateId, cancelled.pause);
  request.log.info({ actorUserId: principal.userId, userId }, 'account-deletion-cancelled-by-admin');
  return reply.code(204).send();
};

export interface SweepInput {
  readonly store: Pick<SqliteAccountDeletionStore, 'listDue' | 'get' | 'remove' | 'postpone'>;
  /** `stillDue` перечитывает запрос прямо перед стиранием: стирание может ждать базу пользователей. */
  readonly purge: (candidateId: string, stillDue: () => boolean) => unknown;
  readonly now: Date;
  readonly onError?: (candidateId: string, error: unknown) => void;
}

const RETRY_AFTER_MS = 60 * 60 * 1_000;

/**
 * Стирает аккаунты с истёкшим сроком. Перед стиранием запрос перечитывается:
 * «Вернуть аккаунт» мог успеть между выборкой и стиранием (два процесса при
 * выкате). Неудачный откладывается на час и не держит остальных.
 */
export async function sweepAccountDeletions({ store, purge, now, onError }: SweepInput): Promise<number> {
  let purged = 0;
  for (const { candidateId } of store.listDue(now, SWEEP_BATCH)) {
    let due = true;
    const stillDue = () => {
      const current = store.get(candidateId);
      due = current !== null && new Date(current.purgeAfter).getTime() <= now.getTime();
      return due;
    };
    if (!stillDue()) continue;
    try {
      await purge(candidateId, stillDue);
      if (!due) continue;
      store.remove(candidateId);
      purged += 1;
    } catch (error) {
      store.postpone(candidateId, new Date(now.getTime() + RETRY_AFTER_MS));
      onError?.(candidateId, error);
    }
  }
  return purged;
}

function startSweep(app: FastifyInstance, deps: Bound): void {
  let timer: NodeJS.Timeout | undefined;
  let running = false;
  const run = async () => {
    if (running) return;
    running = true;
    try {
      const purged = await sweepAccountDeletions({
        store: deps.deletions,
        purge: (candidateId, stillDue) => purgeCandidateAccount(deps, candidateId, app.log, stillDue),
        now: new Date(),
        onError: (_candidateId, error) =>
          app.log.error(
            { errorName: error instanceof Error ? error.name : 'UnknownError' },
            'account-deletion-purge-failed',
          ),
      });
      if (purged > 0) app.log.info({ purged }, 'account-deletion-purge-completed');
    } finally {
      running = false;
    }
  };
  app.addHook('onReady', async () => {
    await run();
    timer = setInterval(() => {
      void run().catch(() => app.log.error('account-deletion-sweep-failed'));
    }, SWEEP_EVERY_MS);
    timer.unref();
  });
  app.addHook('onClose', async () => {
    if (timer) clearInterval(timer);
  });
}

export function registerAccountDeletionRoutes(
  app: FastifyInstance,
  deps: AccountDeletionRouteDeps,
): void {
  const deletions = deps.accountDeletionStore;
  if (!deletions) return;
  const bound: Bound = { ...deps, deletions };
  deps.authService.setDeletionGate?.(
    (candidateId) => deletions.get(candidateId)?.purgeAfter ?? null,
  );
  const write = { config: { rateLimit: { max: 10, timeWindow: '1 minute' } } };
  app.get(PATH, withDeps(bound, getDeletion));
  app.post(PATH, write, withDeps(bound, requestDeletion));
  app.delete(PATH, write, withDeps(bound, restoreAccount));
  app.delete('/api/v1/admin/users/:userId/account-deletion', write, withDeps(bound, cancelByAdmin));
  startSweep(app, bound);
}
