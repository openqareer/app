import { t } from '../../shared/i18n/t';
import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { importReviewState } from '../domain/resumeImportReview';
import type { RouteDeps } from './deps';
import { authenticateCandidate, csrfError, hasSafeMutationOrigin, sendError, withDeps } from './helpers';

const bodySchema = z.object({ hidden: z.boolean() }).strict();

/** «Скрыть» и «Показать» у плашки проверки: решение хранится у кандидата, а не во вкладке. */
export function registerResumeReviewHiddenRoute(app: FastifyInstance, deps: RouteDeps): void {
  app.put(
    '/api/v1/candidate/resume/import/review-hidden',
    { config: { rateLimit: { max: 60, timeWindow: '1 minute' } } },
    withDeps(deps, async ({ authService, candidateStore, config }, request, reply) => {
      if (!hasSafeMutationOrigin(request, config)) return csrfError(request, reply);
      const candidate = await authenticateCandidate(request, reply, candidateStore, authService, config);
      if (!candidate) return undefined;
      const body = bodySchema.safeParse(request.body);
      if (!body.success) {
        return sendError(
          reply,
          request,
          400,
          'invalid_review_hidden',
          t('Ожидается hidden: true или false.'),
          false,
        );
      }
      if (!candidateStore.setResumeReviewHidden(candidate.id, body.data.hidden)) {
        return sendError(
          reply,
          request,
          409,
          'resume_required',
          t('Резюме ещё не загружено.'),
          false,
        );
      }
      const { resume, memory } = candidateStore.getSnapshot(candidate.id);
      return { data: importReviewState(resume, memory, candidateStore.resumeReviewHiddenAt(candidate.id)), meta: { requestId: request.id } };
    }),
  );
}
