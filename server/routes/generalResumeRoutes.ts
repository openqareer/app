import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { z } from 'zod';
import { t } from '../../shared/i18n/t';
import { letterFactSource } from '../domain/letterFreshness';
import { resolveRowVacancyCluster } from '../vacancies/poolVacancyCluster';
import type { RouteDeps } from './deps';
import { approvedDocument, documentForVacancy, residenceVacancy, withDigest } from './generalResume';
import { authenticateCandidate, sendError, withDeps } from './helpers';
import { latestLetterApproval } from './letterApprovalRead';
import { currentMaster } from './resumeMaster';

const querySchema = z.object({ of: z.enum(['approved', 'current']) });

function approvedGeneral(deps: RouteDeps, candidateId: string, vacancyId: string) {
  const source = letterFactSource(deps.candidateStore.getSnapshot(candidateId));
  const approval = latestLetterApproval(deps, candidateId, vacancyId, source);
  if (approval?.resume?.kind !== 'master') return null;
  const saved = approvedDocument(deps, candidateId, approval.resume.documentId);
  if (!saved) return null;
  const approved = withDigest(saved.document);
  if (!saved.vacancy) return { ...approved, changed: false };
  const current = withDigest(documentForVacancy(currentMaster(deps, candidateId).document, saved.vacancy));
  return { ...approved, changed: approved.digest !== current.digest };
}

/** Общее резюме отклика: одобренный снимок или то, что приложится при одобрении. Ничего не пишет. */
async function handleReadGeneralResume(deps: RouteDeps, request: FastifyRequest, reply: FastifyReply) {
  const candidate = await authenticateCandidate(request, reply, deps.candidateStore, deps.authService, deps.config);
  if (!candidate) return undefined;
  const { id: vacancyId } = request.params as { id: string };
  const query = querySchema.safeParse(request.query);
  if (!query.success) return sendError(reply, request, 400, 'invalid_request', t('Не удалось подготовить резюме. Подготовьте его, чтобы одобрить письмо.'), false);
  const meta = { requestId: request.id };
  if (query.data.of === 'current') {
    const vacancy = residenceVacancy(resolveRowVacancyCluster(deps.multiSourceEngine, vacancyId));
    return { data: { ...withDigest(documentForVacancy(currentMaster(deps, candidate.id).document, vacancy)), changed: false }, meta };
  }
  const approved = approvedGeneral(deps, candidate.id, vacancyId);
  if (approved) return { data: approved, meta };
  return sendError(reply, request, 404, 'approved_resume_missing', t('К отклику приложено другое резюме. Откройте шаг «Резюме» ещё раз.'), false);
}

export function registerGeneralResumeRoutes(app: FastifyInstance, deps: RouteDeps): void {
  app.get('/api/v1/candidate/vacancies/:id/general-resume', withDeps(deps, handleReadGeneralResume));
}
