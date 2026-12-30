import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { z } from 'zod';
import { HH_RESUME_ID, HH_RESUME_VISIBILITY, type HhConfirmableResume } from '../../shared/hhCandidateSession';
import { t } from '../../shared/i18n/t';
import { SqliteHhSessionRepository } from '../candidate/sqliteHhSessionRepository';
import { hhConfirmationState, hhResumeMark } from '../domain/hhResumeConfirmation';
import { hhWholeRead, withHhReading } from '../domain/hhResumeRead';
import { hhSpoiledCopyIds } from '../domain/hhSpoiledCopies';
import { autoApplyCandidateOf } from './autoApplyRoutes';
import type { RouteDeps } from './deps';
import { sendError, withDeps } from './helpers';
import { experienceMarkOf, hhConfirmationInput, type HhConfirmationDeps } from './hhConfirmedResumes';
import { hhContentSchema, hhSummariesSchema, RESUMES_BODY_LIMIT } from './hhSessionRoutes';

type Handler = (deps: HhConfirmationDeps, request: FastifyRequest, reply: FastifyReply) => Promise<unknown>;

const confirmationSchema = z.discriminatedUnion('confirmed', [
  /** `mark` — отпечаток текста, который кандидат видел. */
  z.object({ confirmed: z.literal(true), resumeId: z.string().regex(HH_RESUME_ID), mark: z.string().min(1).max(100) }).strict(),
  z.object({ confirmed: z.literal(false), resumeId: z.string().regex(HH_RESUME_ID) }).strict(),
]);

/** Одно резюме, прочитанное в окне hh.ru: текст и видимость. Список есть, когда читали и его. */
const readingSchema = z
  .object({ resumes: hhSummariesSchema.optional(), resume: hhContentSchema, visibility: z.enum(HH_RESUME_VISIBILITY) })
  .strict();

/** Резюме hh.ru с текстом и тем, подтверждено ли каждое для автооткликов. */
function confirmableResumes(deps: HhConfirmationDeps, candidateId: string): readonly HhConfirmableResume[] {
  const snapshot = deps.hh.getSnapshot(candidateId);
  if (!snapshot) return [];
  const spoiled = hhSpoiledCopyIds(snapshot);
  const input = hhConfirmationInput(deps, candidateId, snapshot);
  return snapshot.resumes.flatMap((resume) => {
    if (spoiled.has(resume.id)) return [];
    const read = hhWholeRead(snapshot, resume.id);
    const text = read ? { sections: read.sections, mark: hhResumeMark(input.key, read.sections, read.isHidden) } : {};
    const hidden = read?.isHidden ? { hidden: true as const } : {};
    return [{ ...resume, state: hhConfirmationState(input, resume.id), ...hidden, ...text }];
  });
}

const getConfirmations: Handler = async (deps, request, reply) => {
  const who = await autoApplyCandidateOf(deps, request, reply);
  if (!who) return reply;
  const { candidateId } = who;
  return { data: { resumes: confirmableResumes(deps, candidateId) }, meta: { requestId: request.id } };
};

const putConfirmation: Handler = async (deps, request, reply) => {
  const who = await autoApplyCandidateOf(deps, request, reply);
  if (!who) return reply;
  const { candidateId } = who;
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

const putReading: Handler = async (deps, request, reply) => {
  const who = await autoApplyCandidateOf(deps, request, reply);
  if (!who) return reply;
  const { candidateId } = who;
  const parsed = readingSchema.safeParse(request.body ?? {});
  const notRead = t('Резюме hh.ru не прочитались. Повторите.');
  if (!parsed.success) return sendError(reply, request, 400, 'invalid_hh_resumes', notRead, false);
  const next = withHhReading(deps.hh.getSnapshot(candidateId), parsed.data, new Date());
  if (!next) return sendError(reply, request, 409, 'hh_resume_not_whole', notRead, true);
  deps.hh.saveSnapshot(candidateId, next);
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
  app.put(path, withDeps(bound, putConfirmation));
  app.put(`${path}/read`, { bodyLimit: RESUMES_BODY_LIMIT }, withDeps(bound, putReading));
}
