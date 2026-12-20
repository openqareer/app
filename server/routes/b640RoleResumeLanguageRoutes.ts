import { t } from '../../shared/i18n/t';
import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import {
  ROLE_RESUME_LANGUAGE_NAME_MAX,
  ROLE_RESUME_LANGUAGES_MAX,
  ROLE_RESUME_TITLE_MAX,
} from '../../shared/b640RoleResumeLanguages';
import { SqliteRoleResumeLanguageRepository } from '../data/sqliteRoleResumeLanguageRepository';
import { sessionCandidate } from './b640VacancyContext';
import { requireCabinetB640 } from './cabinetB640Flag';
import type { RouteDeps } from './deps';
import { sendError, withDeps } from './helpers';

const bodySchema = z
  .object({
    title: z.string().trim().min(1).max(ROLE_RESUME_TITLE_MAX),
    languages: z
      .array(z.string().trim().min(1).max(ROLE_RESUME_LANGUAGE_NAME_MAX))
      .min(1)
      .max(ROLE_RESUME_LANGUAGES_MAX)
      .nullable(),
  })
  .strict();

/** B854: языки резюме под роль из карточки «Готовые резюме»; всё за флагом B640. */
export function registerB640RoleResumeLanguageRoutes(app: FastifyInstance, deps: RouteDeps): void {
  const repository = new SqliteRoleResumeLanguageRepository({
    databasePath: deps.config.databasePath,
  });
  app.addHook('onClose', async () => repository.close());
  const url = '/api/v1/candidate/b640/role-resume-languages';
  const handle = (write: boolean) =>
    withDeps(deps, async (routeDeps, request, reply) => {
      const principal = await requireCabinetB640(request, reply, routeDeps);
      if (!principal) return reply;
      const candidate = sessionCandidate(request, reply, principal.candidate);
      if (!candidate) return reply;
      reply.header('Cache-Control', 'no-store');
      if (write) {
        const body = bodySchema.safeParse(request.body);
        if (!body.success)
          return sendError(reply, request, 400, 'invalid_body', t('Языки не сохранились.'), false);
        repository.set(candidate.id, body.data.title, body.data.languages);
      }
      return { data: { items: repository.list(candidate.id) }, meta: { requestId: request.id } };
    });
  app.get(url, handle(false));
  app.put(url, { config: { rateLimit: { max: 60, timeWindow: '1 minute' } } }, handle(true));
}
