import { t } from '../../shared/i18n/t';
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { z } from 'zod';
import { translateLetterFacts } from '../domain/letterFactTranslation';
import { textLanguage } from '../domain/profileLanguage';
import type { RouteDeps } from './deps';
import {
  authenticateCandidate,
  csrfError,
  hasSafeMutationOrigin,
  sendError,
  withDeps,
} from './helpers';

const BUDGET_MS = 8_000;
const requestSchema = z.object({
  ids: z.array(z.string().max(200)).min(1).max(60),
  language: z.enum(['ru', 'en']),
});

/** «Проверьте факты» на языке письма; сам факт в профиле остаётся как записан. */
const handleTranslateFacts = async (
  deps: RouteDeps,
  request: FastifyRequest,
  reply: FastifyReply,
) => {
  const { authService, candidateStore, config } = deps;
  if (!hasSafeMutationOrigin(request, config)) return csrfError(request, reply);
  const candidate = await authenticateCandidate(
    request,
    reply,
    candidateStore,
    authService,
    config,
  );
  if (!candidate) return undefined;
  const parsed = requestSchema.safeParse(request.body);
  if (!parsed.success) {
    return sendError(reply, request, 400, 'invalid_fact_translation', t('Неверный запрос.'), false);
  }
  const { ids, language } = parsed.data;
  const wanted = new Set(ids);
  const facts = candidateStore.getSnapshot(candidate.id).memory.filter((fact) => {
    const written = textLanguage(fact.statement);
    return (
      wanted.has(fact.id) && fact.sensitive !== true && written !== null && written !== language
    );
  });
  const translations = await translateLetterFacts(deps.experienceFactRewriter, facts, BUDGET_MS, {
    language,
    line: 'text',
  });
  return {
    data: { translations: Object.fromEntries(translations) },
    meta: { requestId: request.id },
  };
};

export function registerFactTranslationRoutes(app: FastifyInstance, deps: RouteDeps): void {
  const limit = { config: { rateLimit: { max: 30, timeWindow: '1 minute' } } };
  app.post('/api/v1/candidate/memory/translations', limit, withDeps(deps, handleTranslateFacts));
}
