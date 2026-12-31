import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { z } from 'zod';
import { enabledFormHosts } from '../domain/formsTunnelHosts';
import type { RouteDeps } from './deps';
import { authenticateCandidate, csrfError, hasSafeMutationOrigin, withDeps } from './helpers';

const refusalSchema = z
  .object({
    platform: z.string().regex(/^[a-z]{2,32}$/),
    reason: z.enum(['captcha', 'not_opened']),
  })
  .strict();

async function handleFormsTunnel(deps: RouteDeps, request: FastifyRequest, reply: FastifyReply) {
  const candidate = await authenticateCandidate(
    request,
    reply,
    deps.candidateStore,
    deps.authService,
    deps.config,
  );
  if (!candidate) return;
  reply.header('cache-control', 'no-store');
  const tunnel = deps.config.formsTunnel;
  const hosts = tunnel ? enabledFormHosts(tunnel.disabled) : null;
  return {
    data: tunnel && hosts ? { ...tunnel.config, ...hosts } : null,
    meta: { requestId: request.id },
  };
}

/** How often a platform refuses through the proxy: no address, no candidate. */
async function handleRefusal(deps: RouteDeps, request: FastifyRequest, reply: FastifyReply) {
  if (!hasSafeMutationOrigin(request, deps.config)) return csrfError(request, reply);
  const candidate = await authenticateCandidate(
    request,
    reply,
    deps.candidateStore,
    deps.authService,
    deps.config,
  );
  if (!candidate) return;
  const body = refusalSchema.safeParse(request.body);
  if (!body.success) return reply.code(400).send();
  request.log.warn(body.data, 'forms_tunnel_refused');
  return reply.code(204).send();
}

export function registerFormsTunnelRoutes(app: FastifyInstance, deps: RouteDeps): void {
  app.get(
    '/api/v1/candidate/forms-tunnel',
    { config: { rateLimit: { max: 60, timeWindow: '15 minutes' } } },
    withDeps(deps, handleFormsTunnel),
  );
  app.post(
    '/api/v1/candidate/forms-tunnel/refused',
    { config: { rateLimit: { max: 60, timeWindow: '15 minutes' } } },
    withDeps(deps, handleRefusal),
  );
}
