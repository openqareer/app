import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { z } from 'zod';
import { SILENT_DAYS } from '../../shared/silentResponses';
import { silentToArchive } from '../domain/silentApplications';
import { workspaceForWrite } from '../domain/workspacePlaceholder';
import { ApplicationVersionConflictError } from '../data/store/errors';
import type { RouteDeps } from './deps';
import { authenticateCandidate, csrfError, hasSafeMutationOrigin } from './helpers';

/** Скрытых карточек хранится не больше: старые события уже не вернутся на экран. */
const DISMISSED_LIMIT = 200;
/** Один запрос архивирует или возвращает не больше стольких откликов. */
const SILENT_LIMIT = 500;

const dismissalSchema = z
  .object({ key: z.string().min(1).max(300), hidden: z.boolean() })
  .strict();
const restoreSchema = z
  .object({ ids: z.array(z.string().min(1).max(120)).min(1).max(SILENT_LIMIT) })
  .strict();

async function writer(deps: RouteDeps, request: FastifyRequest, reply: FastifyReply) {
  if (!hasSafeMutationOrigin(request, deps.config)) {
    csrfError(request, reply);
    return null;
  }
  return authenticateCandidate(
    request,
    reply,
    deps.candidateStore,
    deps.authService,
    deps.config,
  );
}

function registerDismissalRoute(app: FastifyInstance, deps: RouteDeps): void {
  app.post(
    '/api/v1/candidate/today/dismissals',
    { config: { rateLimit: { max: 240, timeWindow: '1 hour' } } },
    async (request, reply) => {
      const candidate = await writer(deps, request, reply);
      if (!candidate) return reply;
      const { key, hidden } = dismissalSchema.parse(request.body);
      const workspace = workspaceForWrite(deps.candidateStore, candidate.id);
      const others = (workspace.todayDismissed ?? []).filter((item) => item !== key);
      const todayDismissed = hidden ? [...others, key].slice(-DISMISSED_LIMIT) : others;
      deps.candidateStore.saveCandidateWorkspace(candidate.id, { ...workspace, todayDismissed });
      return { data: { todayDismissed }, meta: { requestId: request.id } };
    },
  );
}

/** Отклики, изменённые между чтением и записью, пропускаются: следующее нажатие их заберёт. */
function eachUnchanged(ids: readonly string[], change: (id: string) => void): string[] {
  return ids.filter((id) => {
    try {
      change(id);
      return true;
    } catch (error) {
      if (error instanceof ApplicationVersionConflictError) return false;
      throw error;
    }
  });
}

function registerSilentRoutes(app: FastifyInstance, deps: RouteDeps): void {
  const limit = { config: { rateLimit: { max: 60, timeWindow: '1 hour' } } };
  app.post('/api/v1/candidate/applications/silent/archive', limit, async (request, reply) => {
    const candidate = await writer(deps, request, reply);
    if (!candidate) return reply;
    const silent = silentToArchive(deps.candidateStore.listApplications(candidate.id), SILENT_DAYS);
    const ids = eachUnchanged(
      silent.slice(0, SILENT_LIMIT).map((item) => item.id),
      (id) => deps.candidateStore.archiveSilentApplication(candidate.id, id, 0),
    );
    return { data: { ids }, meta: { requestId: request.id } };
  });
  app.post('/api/v1/candidate/applications/silent/restore', limit, async (request, reply) => {
    const candidate = await writer(deps, request, reply);
    if (!candidate) return reply;
    const wanted = new Set(restoreSchema.parse(request.body).ids);
    // Только свои и только убранные из-за молчания: другой архив эта кнопка не трогает.
    const archived = deps.candidateStore
      .listApplications(candidate.id)
      .filter((item) => wanted.has(item.id) && item.archiveReason === 'stale');
    const versions = new Map(archived.map((item) => [item.id, item.version]));
    const ids = eachUnchanged([...versions.keys()], (id) => {
      deps.candidateStore.restoreApplication(candidate.id, id, versions.get(id) as number);
    });
    return { data: { ids }, meta: { requestId: request.id } };
  });
}

/** B942: крестик на карточке «Сегодня» и «В архив» для всех давних откликов разом. */
export function registerTodayCardRoutes(app: FastifyInstance, deps: RouteDeps): void {
  registerDismissalRoute(app, deps);
  registerSilentRoutes(app, deps);
}
