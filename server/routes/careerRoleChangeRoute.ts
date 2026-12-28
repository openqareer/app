import { t } from '../../shared/i18n/t';
import type { FastifyReply, FastifyRequest } from 'fastify';
import { z } from 'zod';
import { careerRoleId } from '../../shared/roleProposals';
import type { CandidateWorkspaceState } from '../domain/candidateWorkspace';
import { workspaceForWrite } from '../domain/workspacePlaceholder';
import { campaignMeta, readCampaign } from './campaignContext';
import { CAREER_ROLE_REJECTION_PREFIX, MAX_CHOSEN_ROLES } from './campaignRolePick';
import type { RouteDeps } from './deps';
import {
  checkCampaignRoles,
  recordRoleChange,
  sendCampaignRoleRefusal,
  sendRoleChangeBusy,
  sendTooManyRoles,
} from './campaignRoleGuard';
import { authenticateCandidate, csrfError, hasSafeMutationOrigin, sendError } from './helpers';


const careerRoleChangeSchema = z
  .object({
    action: z.enum(['add', 'remove']),
    title: z.string().trim().min(2).max(200),
  })
  .strict();

/**
 * Роль «Карьеры», добавленная или убранная кандидатом — по предложению
 * консультанта или сама (замечание владельца 26.10). Добавленная роль
 * становится выбором кандидата в кампании и снимает прежнее отклонение;
 * убранная — отклонением, которое исключает её и из «Карьеры», и из подбора.
 */
export async function handleChangeCareerRole(
  deps: RouteDeps,
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<unknown> {
  if (!hasSafeMutationOrigin(request, deps.config)) return csrfError(request, reply);
  const candidate = await authenticateCandidate(
    request,
    reply,
    deps.candidateStore,
    deps.authService,
    deps.config,
  );
  if (!candidate) return undefined;
  const parsed = careerRoleChangeSchema.safeParse(request.body);
  if (!parsed.success) {
    return sendError(reply, request, 400, 'invalid_role', t('Название роли не прочиталось.'), false);
  }
  const stored = workspaceForWrite(deps.candidateStore, candidate.id);
  const now = new Date().toISOString();
  const guard = checkCampaignRoles(deps, candidate.id, (current) => nextRoles(current, parsed.data), now);
  if (guard.refused) return sendCampaignRoleRefusal(reply, request, guard.refusal);
  // Закрыто по умолчанию: смена записывается до сохранения ролей; не записалась — роли не меняем.
  if (guard.changed && !recordRoleChange(deps, candidate.id, now)) {
    return sendRoleChangeBusy(reply, request);
  }
  const applied = applyRoleChange(deps, candidate.id, stored, parsed.data);
  if (!applied) {
    return sendTooManyRoles(reply, request);
  }
  deps.matchedPoolPrecompute?.prioritizeCampaign(candidate.id);
  return {
    data: campaignMeta(readCampaign(deps.candidateStore, candidate.id)),
    meta: { requestId: request.id },
  };
}

/** `false` — добавлять некуда: выбор кандидата уже держит десять ролей. */
function applyRoleChange(
  deps: RouteDeps,
  candidateId: string,
  stored: CandidateWorkspaceState,
  { action, title }: z.infer<typeof careerRoleChangeSchema>,
): boolean {
  const id = careerRoleId(title);
  const rejectionKey = `${CAREER_ROLE_REJECTION_PREFIX}${id}`;
  const campaign = stored.campaign ?? {
    roles: [],
    regions: [],
    revision: 0,
    updatedAt: new Date().toISOString(),
  };
  const others = campaign.roles.filter((role) => careerRoleId(role) !== id);
  if (action === 'add' && others.length >= MAX_CHOSEN_ROLES) return false;
  if (action === 'add') deps.candidateStore.withdrawConsultantRejection(candidateId, rejectionKey);
  else deps.candidateStore.rejectConsultantProposal(candidateId, rejectionKey, 'Роль убрана кандидатом');
  deps.candidateStore.saveCandidateWorkspace(candidateId, {
    ...stored,
    campaign: {
      ...campaign,
      roles: action === 'add' ? [...others, title] : others,
      revision: campaign.revision + 1,
      updatedAt: new Date().toISOString(),
    },
  });
  return true;
}

/** Набор ролей после действия, от тех же ролей, что видит проверка тарифа. */
function nextRoles(
  current: readonly string[],
  { action, title }: z.infer<typeof careerRoleChangeSchema>,
): string[] {
  const id = careerRoleId(title);
  const others = current.filter((role) => careerRoleId(role) !== id);
  return action === 'add' ? [...others, title] : others;
}
