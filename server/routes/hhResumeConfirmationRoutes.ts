import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { z } from 'zod';
import { HH_RESUME_ID } from '../../shared/hhCandidateSession';
import { t } from '../../shared/i18n/t';
import { SqliteHhSessionRepository } from '../candidate/sqliteHhSessionRepository';
import { hhConfirmationState, hhResumeTextMark, hhWholeSections } from '../domain/hhResumeConfirmation';
import { hhSpoiledCopyIds } from '../domain/hhSpoiledCopies';
import type { RouteDeps } from './deps';
import { sendError, withDeps } from './helpers';
import { experienceMarkOf, hhConfirmationInput, type HhConfirmationDeps } from './hhConfirmedResumes';
import { hhCandidateOf } from './hhSessionRoutes';

type Handler = (deps: HhConfirmationDeps, request: FastifyRequest, reply: FastifyReply) => Promise<unknown>;

const confirmationSchema = z.discriminatedUnion('confirmed', [
  /** `mark` — отпечаток текста, который кандидат видел. */
  z.object({ confirmed: z.literal(true), resumeId: z.string().regex(HH_RESUME_ID), mark: z.string().min(1).max(100) }).strict(),
  z.object({ confirmed: z.literal(false), resumeId: z.string().regex(HH_RESUME_ID) }).strict(),
]);

/** Резюме hh.ru с текстом и тем, подтверждено ли каждое для автооткликов. */
function confirmableResumes(deps: HhConfirmationDeps, candidateId: string) {
  const snapshot = deps.hh.getSnapshot(candidateId);
  if (!snapshot) return [];
  const spoiled = hhSpoiledCopyIds(snapshot);
  const input = hhConfirmationInput(deps, candidateId, snapshot);
  return snapshot.resumes.flatMap((resume) => {
    if (spoiled.has(resume.id)) return [];
    const sections = hhWholeSections(snapshot, resume.id);
    const text = sections ? { sections, mark: hhResumeTextMark(input.key, sections) } : {};
    return [{ ...resume, state: hhConfirmationState(input, resume.id), ...text }];
  });
}

const getConfirmations: Handler = async (deps, request, reply) => {
  const candidateId = await hhCandidateOf(deps, request, reply);
  if (!candidateId) return reply;
  return { data: { resumes: confirmableResumes(deps, candidateId) }, meta: { requestId: request.id } };
};

const putConfirmation: Handler = async (deps, request, reply) => {
  const candidateId = await hhCandidateOf(deps, request, reply);
  if (!candidateId) return reply;
  const parsed = confirmationSchema.safeParse(request.body ?? {});
  if (!parsed.success) return sendError(reply, request, 400, 'invalid_hh_choice', t('Выберите резюме hh.ru.'), false);
  const { data } = parsed;
  if (data.confirmed) {
    const shown = confirmableResumes(deps, candidateId).find(({ id }) => id === data.resumeId);
    // Текст не прочитан или успел измениться: подтвердить можно только то, что кандидат видел.
    if (!shown?.mark || shown.mark !== data.mark) {
      return sendError(reply, request, 409, 'hh_resume_changed', t('Резюме hh.ru не прочитались. Повторите.'), true);
    }
    deps.hh.confirmResume(candidateId, {
      resumeId: data.resumeId,
      textMark: shown.mark,
      experienceMark: experienceMarkOf(deps, candidateId),
      confirmedAt: new Date().toISOString(),
    });
  } else {
    deps.hh.withdrawResume(candidateId, data.resumeId);
  }
  return { data: { resumes: confirmableResumes(deps, candidateId) }, meta: { requestId: request.id } };
};

export function registerHhResumeConfirmationRoutes(app: FastifyInstance, deps: RouteDeps): void {
  const hh = new SqliteHhSessionRepository({
    databasePath: deps.config.databasePath,
    encryptionKey: deps.config.dataEncryptionKey,
  });
  app.addHook('onClose', async () => hh.close());
  const bound: HhConfirmationDeps = { ...deps, hh };
  const path = '/api/v1/candidate/hh/resumes/auto-apply';
  app.get(path, withDeps(bound, getConfirmations));
  app.put(path, { config: { rateLimit: { max: 30, timeWindow: '1 minute' } } }, withDeps(bound, putConfirmation));
}
