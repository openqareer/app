import { t } from '../../shared/i18n/t';
import type { FastifyInstance } from 'fastify';
import { isManualApplication } from '../../shared/manualApplication';
import type { RouteDeps } from './deps';
import { authenticateCandidate, csrfError, hasSafeMutationOrigin, sendError } from './helpers';

/** B943: `DELETE /applications/:id` — только для отклика, внесённого вручную. */
export function registerApplicationDeleteRoutes(app: FastifyInstance, deps: RouteDeps): void {
  app.delete(
    '/api/v1/candidate/applications/:id',
    { config: { rateLimit: { max: 240, timeWindow: '1 hour' } } },
    async (request, reply) => {
      const { authService, candidateStore, config } = deps;
      if (!hasSafeMutationOrigin(request, config)) return csrfError(request, reply);
      const candidate = await authenticateCandidate(request, reply, candidateStore, authService, config);
      if (!candidate) return undefined;
      const { id } = request.params as { id: string };
      const application = candidateStore.getApplication(candidate.id, id);
      if (!application) {
        return sendError(reply, request, 404, 'application_not_found', t('Отклик не найден.'), false);
      }
      if (!isManualApplication(application)) {
        return sendError(
          reply,
          request,
          409,
          'application_not_manual',
          t('Отправленный отклик не удаляется. Его можно убрать в архив.'),
          false,
        );
      }
      candidateStore.deleteApplication(candidate.id, id);
      return reply.status(204).send();
    },
  );
}
