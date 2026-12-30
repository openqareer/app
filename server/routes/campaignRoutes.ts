import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { CANDIDATE_REGIONS } from '../../src/features/workspace/candidateRegions';
import { campaignMeta, readCampaign } from './campaignContext';
import type { RouteDeps } from './deps';
import {
  authenticateCandidate,
  csrfError,
  hasSafeMutationOrigin,
  withDeps,
} from './helpers';
import { workspaceForWrite } from '../domain/workspacePlaceholder';
import { rebuildCampaignRoles } from '../vacancies/rebuildCampaignRoles';
import {
  checkCampaignRoles,
  recordRoleChange,
  sendCampaignRoleRefusal,
  sendRoleChangeBusy,
  sendTooManyRoles,
} from './campaignRoleGuard';
import { campaignRolePick, MAX_CHOSEN_ROLES } from './campaignRolePick';
import { handleChangeCareerRole } from './careerRoleChangeRoute';
import { registerRoleRefresh } from './roleRefreshHook';

type Handler = (
  deps: RouteDeps,
  request: import('fastify').FastifyRequest,
  reply: import('fastify').FastifyReply,
) => Promise<unknown>;

/**
 * Явный выбор кампании (B247, срез 1) — чтение и запись рядом со стратегией,
 * тем же стилем: `candidateWorkspace` остаётся единственным местом хранения,
 * без отдельной таблицы и без миграции (решение архитектора).
 */
const handleReadCampaign: Handler = async (deps, request, reply) => {
  const candidate = await authenticateCandidate(request, reply, deps.candidateStore, deps.authService, deps.config);
  if (!candidate) return undefined;
  return {
    data: campaignMeta(readCampaign(deps.candidateStore, candidate.id)),
    meta: { requestId: request.id },
  };
};

const campaignRoleChoiceSchema = z.union([
  z.string().trim().min(1).max(200),
  z
    .object({
      id: z.string().min(1).optional(),
      title: z.string().trim().min(1).max(200),
    })
    .passthrough(),
]);

const campaignChoiceSchema = z.object({
  roles: z.array(campaignRoleChoiceSchema).max(MAX_CHOSEN_ROLES),
  regions: z.array(z.enum(CANDIDATE_REGIONS)).max(CANDIDATE_REGIONS.length),
  remoteOnly: z.boolean().optional(),
});

const MAX_SHOWN_ROLES = 50;
const roleTitleSchema = z.string().trim().min(1).max(200);

/** Окно «Роли поиска» (B940): что отмечено и что снято; география и «удалённо» не меняются. */
const campaignPickSchema = z
  .object({
    roles: z.array(roleTitleSchema).max(MAX_SHOWN_ROLES),
    removedRoles: z.array(roleTitleSchema).max(MAX_SHOWN_ROLES),
  })
  .strict();

/** Прежнее тело — весь выбор целиком: его шлют мастер и установленное приложение. */
const campaignBodySchema = z.union([campaignPickSchema, campaignChoiceSchema]);

const handleSaveCampaign: Handler = async (deps, request, reply) => {
  const { authService, candidateStore, config } = deps;
  if (!hasSafeMutationOrigin(request, config)) return csrfError(request, reply);
  const candidate = await authenticateCandidate(request, reply, candidateStore, authService, config);
  if (!candidate) return undefined;
  const body = campaignBodySchema.parse(request.body);

  // B863: без пройденного мастера записи нет — её заводит само сохранение роли.
  const stored = workspaceForWrite(candidateStore, candidate.id);
  const previousRevision = stored.campaign?.revision ?? 0;
  const titles = body.roles.map((role) => (typeof role === 'string' ? role : role.title));
  const pick =
    'removedRoles' in body
      ? campaignRolePick(deps, candidate.id, stored, titles, body.removedRoles)
      : null;
  const roles = [...(pick?.chosen ?? titles)];
  if (roles.length > MAX_CHOSEN_ROLES) return sendTooManyRoles(reply, request);
  const now = new Date().toISOString();
  const guard = checkCampaignRoles(deps, candidate.id, roles, now);
  if (guard.refused) return sendCampaignRoleRefusal(reply, request, guard.refusal);
  // Закрыто по умолчанию: смена записывается до сохранения кампании; не записалась — кампанию не меняем.
  if (guard.changed && !recordRoleChange(deps, candidate.id, now)) {
    return sendRoleChangeBusy(reply, request);
  }
  for (const key of pick?.withdrawn ?? []) candidateStore.withdrawConsultantRejection(candidate.id, key);
  const dismissed = [...(pick?.dismissed ?? stored.campaign?.dismissed ?? [])];
  candidateStore.saveCandidateWorkspace(candidate.id, {
    ...stored,
    campaign: {
      roles,
      regions: 'regions' in body ? body.regions : (stored.campaign?.regions ?? []),
      remoteOnly: ('remoteOnly' in body ? body.remoteOnly : undefined) ?? stored.campaign?.remoteOnly ?? false,
      revision: previousRevision + 1,
      updatedAt: new Date().toISOString(),
      ...(stored.campaign?.auto ? { auto: stored.campaign.auto } : {}),
      ...(stored.campaign?.careerRoles ? { careerRoles: stored.campaign.careerRoles } : {}),
      ...(stored.campaign?.careerRolesKept ? { careerRolesKept: true } : {}),
      ...(stored.campaign?.roleTitlesRu ? { roleTitlesRu: stored.campaign.roleTitlesRu } : {}),
      ...(stored.campaign?.titlesRuVersion
        ? { titlesRuVersion: stored.campaign.titlesRuVersion }
        : {}),
      // A saved list is not a refusal: the premises form replaces it with one role. 03.11 that
      // dismissed CTO and CIO for adenisov.test. A role is declined by removing it on «Карьера».
      ...(dismissed.length ? { dismissed } : {}),
    },
  });
  deps.matchedPoolPrecompute?.prioritizeCampaign(candidate.id);
  return {
    data: campaignMeta(readCampaign(candidateStore, candidate.id)),
    meta: { requestId: request.id },
  };
};

const handleRebuildCampaignRoles: Handler = async (deps, request, reply) => {
  const candidate = await authenticateCandidate(request, reply, deps.candidateStore, deps.authService, deps.config);
  if (!candidate) return undefined;
  if (!hasSafeMutationOrigin(request, deps.config)) return csrfError(request, reply);
  void rebuildCampaignRoles(deps, candidate.id, {
    force: true,
    log: (fields, message) => request.log.info(fields, message),
  }).catch((error) => {
    request.log.error({ error }, 'campaign_roles_rebuild_failed');
  });
  return reply.code(202).send({ data: { status: 'queued' }, meta: { requestId: request.id } });
};

export function registerCampaignRoutes(app: FastifyInstance, deps: RouteDeps): void {
  // B941: изменения профиля ставят пересчёт ролей кампании.
  registerRoleRefresh(app, deps);
  app.get('/api/v1/candidate/campaign', withDeps(deps, handleReadCampaign));
  app.post(
    '/api/v1/candidate/career-roles',
    { config: { rateLimit: { max: 60, timeWindow: '1 hour' } } },
    withDeps(deps, handleChangeCareerRole),
  );
  app.post(
    '/api/v1/candidate/campaign',
    { config: { rateLimit: { max: 30, timeWindow: '1 hour' } } },
    withDeps(deps, handleSaveCampaign),
  );
  app.post(
    '/api/v1/candidate/campaign/roles/rebuild',
    { config: { rateLimit: { max: 5, timeWindow: '1 hour' } } },
    withDeps(deps, handleRebuildCampaignRoles),
  );
}
