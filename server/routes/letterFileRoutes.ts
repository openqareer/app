import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { z } from 'zod';
import type { LetterFile } from '../../shared/approvedResumeFile';
import { t } from '../../shared/i18n/t';
import { renderLetterPdf } from '../resumeBuilder/letterPdf';
import type { AutoApplyLetters } from './autoApplyFillJob';
import type { RouteDeps } from './deps';
import { approvedLetterText } from './letterApprovalRead';
import {
  authenticateCandidate,
  csrfError,
  hasSafeMutationOrigin,
  sendError,
  withDeps,
} from './helpers';

/** Письмо кандидата бывает длиннее нашего: он правит его сам. */
const TEXT_MAX = 10_000;
const BODY_LIMIT = 64 * 1_024;
/** Текст с экрана: файл собирается, только когда он и есть одобренное письмо этого отклика. */
const bodySchema = z.object({ text: z.string().trim().min(1).max(TEXT_MAX) }).strict();
const plain = (text: string) => text.replace(/\r\n?/gu, '\n').trim();

const failure = () => t('Не удалось собрать файл. Попробуйте ещё раз.');

export interface LetterFileDeps extends RouteDeps {
  /** Письма автооткликов: их одобряет кандидат или его правило. */
  readonly autoApplyLetters: AutoApplyLetters | null;
}

/** Одобренное письмо этого отклика, если экран прислал именно его. */
export function approvedTextOf(
  deps: LetterFileDeps,
  candidateId: string,
  applicationId: string,
  shown: string,
): string | null {
  const application = deps.candidateStore.getApplication(candidateId, applicationId);
  if (!application) return null;
  const { clusterId } = application;
  const going = clusterId
    ? deps.autoApplyLetters?.goingText(candidateId, clusterId, applicationId)
    : null;
  const letters = [approvedLetterText(deps, candidateId, applicationId), going];
  return letters.find((text) => text && plain(text) === plain(shown)) ?? null;
}

async function handleLetterFile(
  deps: LetterFileDeps,
  request: FastifyRequest,
  reply: FastifyReply,
) {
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
  const body = bodySchema.safeParse(request.body);
  if (!body.success) return sendError(reply, request, 400, 'invalid_letter', failure(), false);
  const { id } = request.params as { id: string };
  const letter = approvedTextOf(deps, candidate.id, id, body.data.text);
  if (!letter) return sendError(reply, request, 404, 'approved_letter_missing', failure(), false);
  try {
    const file = await renderLetterPdf(letter);
    const data: LetterFile = { type: 'application/pdf', base64: file.toString('base64') };
    return { data, meta: { requestId: request.id } };
  } catch (error) {
    // Текст письма в журнал не попадает.
    request.log.error({ error }, 'letter_file_failed');
    return sendError(reply, request, 500, 'letter_file_failed', failure(), true);
  }
}

/** B922: одобренное письмо отклика в PDF для формы сайта работодателя. */
export function registerLetterFileRoute(app: FastifyInstance, deps: LetterFileDeps): void {
  app.post(
    '/api/v1/candidate/applications/:id/letter-file',
    { bodyLimit: BODY_LIMIT, config: { rateLimit: { max: 240, timeWindow: '1 hour' } } },
    withDeps(deps, handleLetterFile),
  );
}
