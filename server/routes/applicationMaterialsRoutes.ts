import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { z } from 'zod';
import { registerApprovedResumeFileRoute } from './approvedResumeFileRoutes';
import type { RouteDeps } from './deps';
import { authenticateCandidate, csrfError, hasSafeMutationOrigin, withDeps } from './helpers';
import { recordNotificationFromSource } from './notificationRepositoryAccess';
import { registerSentMaterialsRoute } from './sentMaterialsRoutes';

type Handler = (deps: RouteDeps, request: FastifyRequest, reply: FastifyReply) => Promise<unknown>;

const linkMaterialSchema = z.object({ documentId: z.string().trim().min(1).max(200) });
const roleParamSchema = z.enum(['cover_letter', 'resume']);

const handleLinkMaterial: Handler = async (deps, request, reply) => {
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
  const params = request.params as { id: string; role: string };
  const role = roleParamSchema.parse(params.role);
  const body = linkMaterialSchema.parse(request.body);
  const linked = candidateStore.linkApplicationMaterial(
    candidate.id,
    params.id,
    role,
    body.documentId,
  );
  if (role === 'cover_letter') {
    recordNotificationFromSource(deps, request, candidate.id, {
      kind: 'email_approval',
      sourceType: 'application_material',
      sourceId: params.id,
      idempotencyKey: `email-approval:${params.id}:${body.documentId}`,
      createdAt: linked.linkedAt,
    });
  }
  return { data: linked, meta: { requestId: request.id } };
};

/** `PUT /applications/:id/materials/:role` (B251, S2, architecture.md §3–4). */
export function registerApplicationMaterialsRoutes(app: FastifyInstance, deps: RouteDeps): void {
  registerSentMaterialsRoute(app, deps);
  registerApprovedResumeFileRoute(app, deps);
  app.put(
    '/api/v1/candidate/applications/:id/materials/:role',
    { config: { rateLimit: { max: 240, timeWindow: '1 hour' } } },
    withDeps(deps, handleLinkMaterial),
  );
}
