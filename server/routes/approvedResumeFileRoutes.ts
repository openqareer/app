import { DatabaseSync } from 'node:sqlite';
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { z } from 'zod';
import { wasSent } from '../../shared/applicationSent';
import type { ApprovedResumeFile } from '../../shared/approvedResumeFile';
import { t } from '../../shared/i18n/t';
import { sheetFromDocument } from '../../shared/resumeBuilder/documentSheet';
import { builderResumeSchema, type ResumeTemplate } from '../../shared/resumeBuilder/model';
import { DEFAULT_RESUME_TEMPLATE } from '../../shared/resumeVacancyEdits';
import { SqliteResumeEditChoicesRepository } from '../candidate/sqliteResumeEditChoicesRepository';
import type { ResumeDocument } from '../domain/resumeStudioTypes';
import { isResumeDocument } from '../domain/resumeVersions';
import { renderResumeDocx } from '../resumeBuilder/resumeDocx';
import { renderResumePdf } from '../resumeBuilder/resumePdf';
import { appliesOnHh } from '../vacancies/applyOnHh';
import { resolveRowVacancyCluster } from '../vacancies/poolVacancyCluster';
import type { RouteDeps } from './deps';
import { approvedDocument } from './generalResume';
import {
  authenticateCandidate,
  csrfError,
  hasSafeMutationOrigin,
  sendError,
  withDeps,
} from './helpers';
import { attachedGeneral, attachedVersion, SNAPSHOT_PREFIX } from './letterApprovalResume';
import { isComposedAfter } from './resumeComposed';
import type { ResumeEditDeps } from './resumeEditRoutes';
import { isResumeOutdated } from './resumeOutdated';

const bodySchema = z.object({ format: z.enum(['pdf', 'docx']) }).strict();

type ExportFormat = z.infer<typeof bodySchema>['format'];

const CONTENT_TYPES = {
  pdf: 'application/pdf',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
} as const;

const snapshotSchema = z.object({
  kind: z.enum(['targeted', 'master']),
  resumeVersionId: z.string().nullable(),
  vacancyId: z.string(),
  applicationId: z.string(),
  snapshot: z.object({ document: z.custom<ResumeDocument>(isResumeDocument) }),
});

interface Approved extends z.infer<typeof snapshotSchema> {
  readonly documentId: string;
  /** Имя снимка: в нём отклик и версия резюме. */
  readonly version: string;
  readonly snapshotAt: string;
  readonly sent: boolean;
}

/** Снимок, который кандидат одобрил для своего отклика; другого документа здесь нет. */
function readApproved(deps: RouteDeps, candidateId: string, documentId: string): Approved | null {
  const stored = deps.candidateStore.getDocument(candidateId, documentId);
  if (stored?.source !== 'generated' || !stored.fileName.startsWith(SNAPSHOT_PREFIX)) return null;
  try {
    const json: unknown = JSON.parse(Buffer.from(stored.contentBase64, 'base64').toString('utf8'));
    const { success, data } = snapshotSchema.safeParse(json);
    const application =
      success && deps.candidateStore.getApplication(candidateId, data.applicationId);
    if (!application) return null;
    return { ...data, documentId, version: stored.fileName, snapshotAt: stored.createdAt, sent: wasSent(application) };
  } catch {
    return null;
  }
}

/** К отклику приложили другую версию: прежняя больше не уходит. */
function isReplaced(deps: RouteDeps, candidateId: string, approved: Approved): boolean {
  const { applicationId, documentId, resumeVersionId } = approved;
  const current =
    attachedVersion(deps, candidateId, applicationId) ??
    attachedGeneral(deps, candidateId, applicationId);
  if (!current || current.documentId === documentId) return false;
  return resumeVersionId === null || current.versionId !== resumeVersionId;
}

/** Текст, который одобрен: до отправки тот же, что на шаге «Резюме», после неё — ушедший снимок. */
function textOf(deps: RouteDeps, candidateId: string, approved: Approved): ResumeDocument | null {
  const { snapshot, sent, resumeVersionId, documentId } = approved;
  if (sent) return snapshot.document;
  if (!resumeVersionId) return approvedDocument(deps, candidateId, documentId)?.document ?? null;
  const version = deps.candidateStore.getResumeVersion(candidateId, resumeVersionId);
  return version?.snapshot.document ?? null;
}

/**
 * Единственное место, где у файла отклика определяется шаблон: до отправки — выбор кандидата, после
 * неё — записанный при выдаче. Нет ни того ни другого — «Строгий».
 */
function templateOf(deps: ResumeEditDeps, candidateId: string, approved: Approved): ResumeTemplate {
  const { vacancyId, applicationId, version } = approved;
  if (approved.sent) {
    const issued = deps.resumeEdits.read(candidateId, vacancyId).issued?.[applicationId];
    return issued?.version === version ? issued.template : DEFAULT_RESUME_TEMPLATE;
  }
  const id = resolveRowVacancyCluster(deps.multiSourceEngine, vacancyId)?.id ?? vacancyId;
  return deps.resumeEdits.read(candidateId, id).template ?? DEFAULT_RESUME_TEMPLATE;
}

/** С каким шаблоном выдана версия; у отправленного отклика запись больше не меняется. */
function recordIssued(
  deps: ResumeEditDeps,
  candidateId: string,
  approved: Approved,
  template: ResumeTemplate,
): void {
  const { vacancyId, applicationId, version } = approved;
  const application = deps.candidateStore.getApplication(candidateId, applicationId);
  if (!application || wasSent(application)) return;
  const choices = deps.resumeEdits.read(candidateId, vacancyId);
  const issued = { ...choices.issued, [applicationId]: { version, template } };
  deps.resumeEdits.save(candidateId, vacancyId, { ...choices, issued }, new Date().toISOString());
}

type Refusal = readonly [status: number, code: string, message: string];

const INVALID = (): Refusal => [
  400,
  'invalid_format',
  t('Не удалось собрать файл. Попробуйте ещё раз.'),
];
const MISSING = (): Refusal => [404, 'approved_resume_missing', t('Сначала одобрите резюме')];
const REPLACED = (): Refusal => [
  409,
  'approved_resume_replaced',
  t('К отклику приложено другое резюме. Откройте шаг «Резюме» ещё раз.'),
];
const OUTDATED = (): Refusal => [
  409,
  'approved_resume_outdated',
  t('Профиль изменился, проверьте новое резюме'),
];

/**
 * B953: строку или навык резюме убрали из профиля: ни форма, ни автоотклик, ни PDF его не получают до
 * нового одобрения. На hh.ru уходит резюме hh.ru, а без вакансии новое не собрать: одобрять нечего.
 */
function awaitsApproval(deps: ResumeEditDeps, candidateId: string, approved: Approved): boolean {
  const { kind, resumeVersionId: versionId, documentId, vacancyId, snapshotAt } = approved;
  if (!isResumeOutdated(deps, candidateId, { kind, versionId, documentId, snapshotAt })) return false;
  const cluster = resolveRowVacancyCluster(deps.multiSourceEngine, vacancyId);
  return Boolean(cluster && !appliesOnHh(deps, candidateId, vacancyId, cluster));
}

interface Ready {
  readonly approved: Approved;
  readonly document: ResumeDocument;
}

/** Одобренное резюме этого кандидата, которое сейчас и уйдёт; иначе — почему файла нет. */
function readyResume(deps: ResumeEditDeps, candidateId: string, documentId: string): Ready | Refusal {
  const approved = readApproved(deps, candidateId, documentId);
  const document = approved && textOf(deps, candidateId, approved);
  if (!approved || !document) return MISSING();
  if (!approved.sent && isReplaced(deps, candidateId, approved)) return REPLACED();
  const { kind, resumeVersionId: versionId, vacancyId } = approved;
  const resume = { kind, versionId, documentId };
  if (!approved.sent && isComposedAfter(deps, candidateId, vacancyId, resume)) return REPLACED();
  if (!approved.sent && awaitsApproval(deps, candidateId, approved)) return OUTDATED();
  return { approved, document };
}

async function buildFile(
  deps: ResumeEditDeps,
  candidateId: string,
  { approved, document }: Ready,
  format: ExportFormat,
): Promise<ApprovedResumeFile> {
  const template = templateOf(deps, candidateId, approved);
  const sheet = builderResumeSchema.parse(sheetFromDocument(document));
  const file = await (format === 'pdf' ? renderResumePdf : renderResumeDocx)(sheet, template);
  recordIssued(deps, candidateId, approved, template);
  return { fullName: sheet.fullName, type: CONTENT_TYPES[format], base64: file.toString('base64') };
}

async function handleFile(deps: ResumeEditDeps, request: FastifyRequest, reply: FastifyReply) {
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
  const refuse = ([status, code, message]: Refusal) =>
    sendError(reply, request, status, code, message, false);
  const body = bodySchema.safeParse(request.body);
  if (!body.success) return refuse(INVALID());
  const { documentId } = request.params as { documentId: string };
  const ready = readyResume(deps, candidate.id, documentId);
  if (!('approved' in ready)) return refuse(ready);
  try {
    const data = await buildFile(deps, candidate.id, ready, body.data.format);
    reply.header('cache-control', 'private, no-store');
    return { data, meta: { requestId: request.id } };
  } catch (error) {
    request.log.error({ error, format: body.data.format }, 'approved_resume_file_failed');
    return sendError(
      reply,
      request,
      500,
      'resume_export_failed',
      t('Не удалось собрать файл. Попробуйте ещё раз.'),
      true,
    );
  }
}

/** B975: одобренное резюме отклика готовым файлом. Шаблон берётся с сервера, а не из запроса. */
export function registerApprovedResumeFileRoute(app: FastifyInstance, deps: RouteDeps): void {
  const database = new DatabaseSync(deps.config.databasePath);
  database.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
  app.addHook('onClose', async () => database.close());
  const resumeEdits = new SqliteResumeEditChoicesRepository(
    database,
    deps.config.dataEncryptionKey,
  );
  app.post(
    '/api/v1/candidate/approved-resumes/:documentId/file',
    { bodyLimit: 1_024, config: { rateLimit: { max: 240, timeWindow: '1 hour' } } },
    withDeps({ ...deps, resumeEdits }, handleFile),
  );
}
