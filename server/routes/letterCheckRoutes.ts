import { t } from '../../shared/i18n/t';
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { z } from 'zod';
import type { RouteDeps } from './deps';
import {
  authenticateCandidate,
  csrfError,
  hasSafeMutationOrigin,
  sendError,
  withDeps,
} from './helpers';
import { createShownLetterCheck, type ShownLetterCheck } from './shownLetterCheck';

const letterSchema = z.object({ body: z.string().trim().min(1).max(12_000) }).strict();

type LetterCheckDeps = RouteDeps & { readonly checkLetter: ShownLetterCheck };

/** Фразы письма, которых нет в профиле. Сверить не вышло — пусто: одобрить письмо можно всегда. */
async function handleLetterCheck(
  deps: LetterCheckDeps,
  request: FastifyRequest,
  reply: FastifyReply,
) {
  if (!hasSafeMutationOrigin(request, deps.config)) return csrfError(request, reply);
  const candidate = await authenticateCandidate(
    request,
    reply,
    deps.candidateStore,
    deps.authService,
    deps.config,
  );
  if (!candidate) return undefined;
  const parsed = letterSchema.safeParse(request.body);
  if (!parsed.success) {
    return sendError(reply, request, 400, 'invalid_letter', t('Проверьте текст письма.'), false);
  }
  const missing = await deps.checkLetter(candidate.id, parsed.data.body);
  return { data: { missing }, meta: { requestId: request.id } };
}

/** B1012: письмо, которое кандидат одобряет сам, сверяется с профилем после показа. */
export function registerLetterCheckRoute(
  app: FastifyInstance,
  deps: RouteDeps,
  checkLetter: ShownLetterCheck = createShownLetterCheck(app, deps),
): void {
  app.post(
    '/api/v1/candidate/letter-check',
    { config: { rateLimit: { max: 240, timeWindow: '1 hour' } } },
    withDeps({ ...deps, checkLetter }, handleLetterCheck),
  );
}
