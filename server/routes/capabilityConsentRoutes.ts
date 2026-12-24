import { t } from '../../shared/i18n/t';
import { DatabaseSync } from 'node:sqlite';
import { userDirectoryFor } from '../auth/userDirectory';
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { z } from 'zod';
import {
  type CandidateCapability,
  CAPABILITY_CONSENTS_APPROVED,
  CAPABILITY_CONSENT_CURRENT_VERSION,
  MANUAL_APPLY_MANDATES,
  isCandidateCapability,
  DEFAULT_ON_CAPABILITIES,
} from '../../src/features/legal/capabilityConsents';
import type { RouteDeps } from './deps';
import {
  authenticateSession,
  csrfError,
  hasSafeMutationOrigin,
  requireVerifiedEmail,
  sendError,
  withDeps,
} from './helpers';
import { renewConsent } from './consentRenewal';
import { cancelFootprintRunForUser } from '../osint/candidateFootprintWorker';

const postConsentSchema = z.object({
  versionId: z.string().min(1),
  /** «Обновить согласие»: только замена действующего, отозванное не возвращается. */
  renew: z.boolean().optional(),
});

type ConsentSubmissionResult =
  | { versionId: string; renew: boolean }
  | { error: { status: number; code: string; message: string } };

/**
 * Принимается действующая версия. Установленное раньше приложение показывает прежнее поручение: его
 * тоже принимаем, и разрешает оно только то, что в нём названо (B922).
 */
function isAcceptable(capability: CandidateCapability, versionId: string): boolean {
  return (
    versionId === CAPABILITY_CONSENT_CURRENT_VERSION[capability] ||
    (capability === 'actions_on_behalf' && MANUAL_APPLY_MANDATES.includes(versionId))
  );
}

function validateConsentSubmission(
  capability: CandidateCapability,
  body: unknown,
): ConsentSubmissionResult {
  if (!CAPABILITY_CONSENTS_APPROVED) {
    return {
      error: {
        status: 409,
        code: 'consent_text_not_approved',
        message: t('Текст согласия находится на согласовании и пока не может быть принят.'),
      },
    };
  }
  const parsed = postConsentSchema.safeParse(body ?? {});
  if (!parsed.success) {
    return {
      error: {
        status: 400,
        code: 'invalid_request',
        message: t('Поле versionId обязательно.'),
      },
    };
  }
  const { versionId, renew = false } = parsed.data;
  const isCurrent = versionId === CAPABILITY_CONSENT_CURRENT_VERSION[capability];
  if (renew ? !isCurrent : !isAcceptable(capability, versionId)) {
    return {
      error: {
        status: 409,
        code: 'invalid_consent_version',
        message: t('Версия согласия устарела или не существует.'),
      },
    };
  }
  return { versionId, renew };
}

/** Согласие даёт только вошедший пользователь: токен кандидата без строки в users не годится. */
async function resolveUserId(
  deps: RouteDeps,
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<string | null | false> {
  const principal = await authenticateSession(request, deps.authService, deps.config);
  if (principal && !requireVerifiedEmail(request, reply, principal)) return false;
  return principal?.userId ?? null;
}

function resolveCapability(request: FastifyRequest, reply: FastifyReply): CandidateCapability | null {
  const { capability } = request.params as { capability?: string };
  if (!capability || !isCandidateCapability(capability)) {
    sendError(reply, request, 404, 'unknown_capability', t('Неизвестная возможность профиля.'), false);
    return null;
  }
  return capability;
}

async function handleGetConsent(
  deps: RouteDeps,
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<unknown> {
  const resolvedUserId = await resolveUserId(deps, request, reply);
  if (resolvedUserId === false) return undefined;
  const userId = resolvedUserId;
  if (!userId) {
    return sendError(reply, request, 401, 'unauthorized', t('Нужна действующая сессия.'), false);
  }
  const capability = resolveCapability(request, reply);
  if (!capability) return undefined;

  const store = deps.capabilityConsentStore;
  const consent = store ? store.getActiveConsent(userId, capability) : null;
  return {
    data: {
      capability,
      granted:
        consent !== null ||
        (DEFAULT_ON_CAPABILITIES.includes(capability) && !store?.listConsents(userId, capability).length),
      consent,
    },
    meta: { requestId: request.id },
  };
}

async function handleListConsents(
  deps: RouteDeps,
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<unknown> {
  const resolvedUserId = await resolveUserId(deps, request, reply);
  if (resolvedUserId === false) return undefined;
  const userId = resolvedUserId;
  if (!userId) {
    return sendError(reply, request, 401, 'unauthorized', t('Нужна действующая сессия.'), false);
  }
  const store = deps.capabilityConsentStore;
  const consents = store ? store.listConsents(userId) : [];
  return {
    data: { consents },
    meta: { requestId: request.id },
  };
}

async function handlePostConsent(
  deps: RouteDeps,
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<unknown> {
  if (!hasSafeMutationOrigin(request, deps.config)) {
    return csrfError(request, reply);
  }
  const resolvedUserId = await resolveUserId(deps, request, reply);
  if (resolvedUserId === false) return undefined;
  const userId = resolvedUserId;
  if (!userId) {
    return sendError(reply, request, 401, 'unauthorized', t('Нужна действующая сессия.'), false);
  }
  const capability = resolveCapability(request, reply);
  if (!capability) return undefined;

  const validation = validateConsentSubmission(capability, request.body);
  if ('error' in validation) {
    const { status, code, message } = validation.error;
    return sendError(reply, request, status, code, message, false);
  }
  if (!deps.capabilityConsentStore) {
    return sendError(
      reply,
      request,
      503,
      'capability_consent_unavailable',
      t('Сохранение согласия временно недоступно.'),
      true,
    );
  }
  const store = deps.capabilityConsentStore;
  const consent = validation.renew
    ? renewConsent(deps.config, store, {
        userId,
        candidateId: await candidateIdOfUser(deps, userId),
        capability,
      })
    : store.recordConsent({ userId, capability, versionId: validation.versionId });
  if (!consent) {
    return sendError(reply, request, 409, 'consent_not_active', t('Согласие не сохранилось'), false);
  }
  return {
    data: { capability, granted: true, consent },
    meta: { requestId: request.id },
  };
}

/** Сбой чтения пользователей роняет отзыв согласия целиком: «не нашли кандидата» не должно оставить аудиты. */
async function candidateIdOfUser(deps: RouteDeps, userId: string): Promise<string | undefined> {
  const path = deps.config.databasePath;
  const database = new DatabaseSync(path, { readOnly: path !== ':memory:' });
  try {
    return await userDirectoryFor(deps.config, database).candidateIdOfUser(userId);
  } finally {
    database.close();
  }
}

async function handleDeleteConsent(
  deps: RouteDeps,
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<unknown> {
  if (!hasSafeMutationOrigin(request, deps.config)) {
    return csrfError(request, reply);
  }
  const resolvedUserId = await resolveUserId(deps, request, reply);
  if (resolvedUserId === false) return undefined;
  const userId = resolvedUserId;
  if (!userId) {
    return sendError(reply, request, 401, 'unauthorized', t('Нужна действующая сессия.'), false);
  }
  const capability = resolveCapability(request, reply);
  if (!capability) return undefined;

  if (!deps.capabilityConsentStore) {
    return sendError(
      reply,
      request,
      503,
      'capability_consent_unavailable',
      t('Отзыв согласия временно недоступен.'),
      true,
    );
  }

  if (capability === 'digital_footprint') {
    cancelFootprintRunForUser(userId);
    deps.candidateReputationRepo?.deleteFootprintAuditsByUserId(userId, await candidateIdOfUser(deps, userId));
  }
  const consent = deps.capabilityConsentStore.revokeConsent(userId, capability);
  return {
    data: {
      capability,
      granted: false,
      revoked: true,
      consent,
    },
    meta: { requestId: request.id },
  };
}

export function registerCapabilityConsentRoutes(app: FastifyInstance, deps: RouteDeps): void {
  app.get('/api/v1/me/consents', withDeps(deps, handleListConsents));
  app.get('/api/v1/me/consents/:capability', withDeps(deps, handleGetConsent));
  const mutationLimit = { config: { rateLimit: { max: 60, timeWindow: '1 hour' } } };
  app.post(
    '/api/v1/me/consents/:capability',
    mutationLimit,
    withDeps(deps, handlePostConsent),
  );
  app.delete(
    '/api/v1/me/consents/:capability',
    mutationLimit,
    withDeps(deps, handleDeleteConsent),
  );
}
