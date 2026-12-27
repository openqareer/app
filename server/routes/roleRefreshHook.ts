import type { FastifyInstance } from 'fastify';
import { rebuildCampaignRoles } from '../vacancies/rebuildCampaignRoles';
import { createRoleRefreshScheduler } from '../vacancies/roleRefreshScheduler';
import type { RouteDeps } from './deps';

const READ_METHODS: ReadonlySet<string> = new Set(['GET', 'HEAD', 'OPTIONS']);

/**
 * B941: роли пересматриваются после изменения профиля, а не только при загрузке резюме и запуске
 * сервера. Любой удавшийся изменяющий запрос кандидата ставит пересчёт в очередь; при тех же
 * фактах `rebuildCampaignRoles` ничего не делает и модель не зовёт.
 */
export function registerRoleRefresh(app: FastifyInstance, deps: RouteDeps): void {
  const scheduler = createRoleRefreshScheduler({
    run: (candidateId) =>
      rebuildCampaignRoles(deps, candidateId, {
        log: (fields, message) => app.log.info(fields, message),
      }),
    onFailure: (errorName) => app.log.warn({ errorName }, 'campaign-roles-refresh-failed'),
  });
  app.addHook('onResponse', async (request, reply) => {
    if (!request.candidateId || READ_METHODS.has(request.method) || reply.statusCode >= 300) return;
    scheduler.schedule(request.candidateId);
  });
  app.addHook('onClose', async () => scheduler.stop());
}
