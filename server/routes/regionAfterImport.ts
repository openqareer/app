import { evaluateUserRegionFor } from '../auth/userRegion/userRegionRuntime';
import { authenticateCandidate } from './helpers';
import type { Handler } from './candidateRoutes';

/**
 * B861: после успешного импорта резюме пересчитываем регион (страна и город профиля стали
 * известны). Пользователю ничего не показывается, ошибки расчёта гасятся внутри.
 */
export function regionAfterImport(handler: Handler): Handler {
  return async (deps, request, reply) => {
    const result = await handler(deps, request, reply);
    if (reply.statusCode >= 300) return result;
    const candidate = await authenticateCandidate(request, reply, deps.candidateStore, deps.authService, deps.config);
    if (candidate) void evaluateUserRegionFor(deps, request, { candidateId: candidate.id, force: true });
    return result;
  };
}
