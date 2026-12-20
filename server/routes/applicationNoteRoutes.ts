import { t } from '../../shared/i18n/t';
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { z } from 'zod';
import { APPLICATION_NOTE_MAX } from '../../shared/applicationNote';
import { requireCabinetB640 } from './cabinetB640Flag';
import type { RouteDeps } from './deps';
import { sendError } from './helpers';

/** B851: заметки к отклику (g20n). Адреса за флагом B640. */
const BASE = '/api/v1/candidate/b640';
const idParams = z.object({ id: z.string().min(1).max(200) });
const noteInput = z.object({ body: z.string().trim().min(1).max(APPLICATION_NOTE_MAX) }).strict();
const limited = { config: { rateLimit: { max: 240, timeWindow: '1 hour' } } };

async function candidateIdFor(request: FastifyRequest, reply: FastifyReply, deps: RouteDeps) {
  const principal = await requireCabinetB640(request, reply, deps);
  if (!principal) return null;
  if (!principal.candidate) {
    sendError(reply, request, 401, 'unauthorized', t('Нужна действующая сессия кандидата.'), false);
    return null;
  }
  return principal.candidate.id;
}

function noteMissing(request: FastifyRequest, reply: FastifyReply) {
  return sendError(reply, request, 404, 'note_not_found', t('Заметка не найдена.'), false);
}

export function registerApplicationNoteRoutes(app: FastifyInstance, deps: RouteDeps): void {
  const store = deps.candidateStore;

  app.get(`${BASE}/application-notes`, async (request, reply) => {
    const candidateId = await candidateIdFor(request, reply, deps);
    if (!candidateId) return reply;
    return { data: store.listApplicationNotes?.(candidateId) ?? [] };
  });

  app.post(`${BASE}/applications/:id/notes`, limited, async (request, reply) => {
    const candidateId = await candidateIdFor(request, reply, deps);
    if (!candidateId) return reply;
    const { id } = idParams.parse(request.params);
    const { body } = noteInput.parse(request.body);
    return reply.code(201).send({ data: store.addApplicationNote!(candidateId, id, body) });
  });

  app.patch(`${BASE}/application-notes/:id`, limited, async (request, reply) => {
    const candidateId = await candidateIdFor(request, reply, deps);
    if (!candidateId) return reply;
    const { id } = idParams.parse(request.params);
    const { body } = noteInput.parse(request.body);
    const note = store.updateApplicationNote!(candidateId, id, body);
    return note ? { data: note } : noteMissing(request, reply);
  });

  app.delete(`${BASE}/application-notes/:id`, limited, async (request, reply) => {
    const candidateId = await candidateIdFor(request, reply, deps);
    if (!candidateId) return reply;
    const { id } = idParams.parse(request.params);
    if (!store.deleteApplicationNote!(candidateId, id)) return noteMissing(request, reply);
    return reply.code(204).send();
  });
}
