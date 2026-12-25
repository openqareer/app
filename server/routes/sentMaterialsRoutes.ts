import { DatabaseSync } from 'node:sqlite';
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { wasSent } from '../../shared/applicationSent';
import { t } from '../../shared/i18n/t';
import type { SentMaterials } from '../../shared/sentMaterials';
import { SqliteCandidateAutomationRepository } from '../candidate/sqliteCandidateAutomationRepository';
import { SqliteApplicationMaterialsRepository } from '../data/sqliteApplicationMaterialsRepository';
import { sentRecordedAt } from '../data/sentRecordedAt';
import { hhVacancyIdFromUrl } from '../../shared/hhCandidateSession';
import type { RouteDeps } from './deps';
import { authenticateCandidate, sendError, withDeps } from './helpers';
import { sentLetterApproval } from './letterApprovalRead';

interface Sources {
  readonly database: DatabaseSync;
  readonly queue: SqliteCandidateAutomationRepository;
}

type Application = NonNullable<ReturnType<RouteDeps['candidateStore']['getApplication']>>;

const NOTHING: SentMaterials = { letter: null, resume: null };

/**
 * Резюме-файл, ушедший с откликом. На hh.ru уходит резюме с самой площадки, не наш файл.
 * Привязанное к отклику считается ушедшим, только если привязано не позже отправки: позже его могли
 * сменить и на файл старше отправки. Тогда — резюме из одобрения, бывшего до отправки.
 */
function sentResume(
  deps: RouteDeps,
  { database }: Sources,
  candidateId: string,
  application: Application,
  approvedId: string | undefined,
  sentAt: string,
): SentMaterials['resume'] {
  if (hhVacancyIdFromUrl(application.vacancy?.url ?? '') !== null) return null;
  const linked = new SqliteApplicationMaterialsRepository(database)
    .list(application.id)
    .find((material) => material.role === 'resume');
  const documentId = linked && linked.linkedAt <= sentAt ? linked.documentId : approvedId;
  const document = documentId ? deps.candidateStore.getDocument(candidateId, documentId) : null;
  return document ? { documentId: document.id } : null;
}

/** B963: что ушло работодателю с этим откликом. Вакансия для этого не нужна: она могла быть снята. */
export function sentMaterialsOf(
  deps: RouteDeps,
  sources: Sources,
  candidateId: string,
  application: Application,
): SentMaterials {
  if (!wasSent(application)) return NOTHING;
  const sentAt =
    sentRecordedAt(sources.database, candidateId, application.id) ?? application.appliedAt;
  if (!sentAt) return NOTHING;
  const approval = sentLetterApproval(deps, candidateId, application.id, sentAt);
  const letter =
    sources.queue.sentLetterText(candidateId, application.id) ?? approval?.body ?? null;
  return {
    letter: letter === null ? null : { body: letter },
    resume: sentResume(
      deps,
      sources,
      candidateId,
      application,
      approval?.resume?.documentId,
      sentAt,
    ),
  };
}

async function handleSentMaterials(
  deps: RouteDeps & Sources,
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<unknown> {
  const { authService, candidateStore, config } = deps;
  const candidate = await authenticateCandidate(
    request,
    reply,
    candidateStore,
    authService,
    config,
  );
  if (!candidate) return undefined;
  const { id } = request.params as { id: string };
  const application = candidateStore.getApplication(candidate.id, id);
  if (!application)
    return sendError(reply, request, 404, 'application_not_found', t('Отклик не найден.'), false);
  return {
    data: sentMaterialsOf(deps, deps, candidate.id, application),
    meta: { requestId: request.id },
  };
}

/** `GET /api/v1/candidate/applications/:id/sent-materials`. */
export function registerSentMaterialsRoute(app: FastifyInstance, deps: RouteDeps): void {
  const database = new DatabaseSync(deps.config.databasePath);
  database.exec('PRAGMA journal_mode = WAL;');
  app.addHook('onClose', async () => database.close());
  const queue = new SqliteCandidateAutomationRepository(database, deps.config.dataEncryptionKey);
  app.get(
    '/api/v1/candidate/applications/:id/sent-materials',
    withDeps({ ...deps, database, queue }, handleSentMaterials),
  );
}
