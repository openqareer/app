import { t } from '../../shared/i18n/t';
import { timingSafeEqual } from 'node:crypto';
import type { FastifyReply, FastifyRequest } from 'fastify';
import { ZodError } from 'zod';
import { SESSION_IDLE_DAYS, type AuthPrincipal, type SessionAuth } from '../auth/authService';
import { cabinetB640Features } from '../auth/cabinetB640Access';
import { warmAccount } from '../billing/accountContext';
import type { AccountBoundBilling } from '../billing/accountBoundBilling';
import { type BillingStore, sqliteBillingStore } from '../billing/billingStore';
import type { ServerConfig } from '../config';
import { accountCabinetLanguages, accountInterfaceLanguage } from '../i18n/interfaceLanguageAccess';
import { setRequestLanguage } from '../i18n/requestLanguage';
import type { CandidateIdentity, CandidateStore } from '../data/candidateStore';
import type { RouteDeps } from './deps';

interface ErrorBody {
  error: {
    code: string;
    message: string;
    requestId: string;
    retryable: boolean;
    details?: Record<string, unknown>;
    /**
     * Per-field messages for form submissions. Without these a rejected
     * registration collapses into one anonymous line and the candidate cannot
     * tell which field to fix (B139).
     */
    fields?: Record<string, string>;
  };
}

/**
 * Binds a module-level route handler to its dependencies. Keeps every handler
 * and every registrar under the 50-line function gate: registrars stay flat
 * declaration lists, handlers are plain functions of `(deps, request, reply)`.
 */
export function withDeps<D>(
  deps: D,
  handler: (deps: D, request: FastifyRequest, reply: FastifyReply) => unknown,
): (request: FastifyRequest, reply: FastifyReply) => Promise<unknown> {
  return async (request, reply) => handler(deps, request, reply);
}

export function sendError(
  reply: FastifyReply,
  request: FastifyRequest,
  statusCode: number,
  code: string,
  message: string,
  retryable: boolean,
  fields?: Record<string, string>,
  details?: Record<string, unknown>,
): FastifyReply {
  const body: ErrorBody = {
    error: {
      code,
      message,
      requestId: request.id,
      retryable,
      ...(fields && Object.keys(fields).length > 0 ? { fields } : {}),
      ...(details && Object.keys(details).length > 0 ? { details } : {}),
    },
  };
  return reply.code(statusCode).send(body);
}

/** Turns a Zod failure into the `{ field: message }` map the forms render. */
export function fieldMessages(error: ZodError): Record<string, string> {
  const fields: Record<string, string> = {};
  for (const issue of error.issues) {
    const field = issue.path[0];
    if (typeof field === 'string' && !(field in fields)) {
      fields[field] = issue.message;
    }
  }
  return fields;
}

export function hasAllowedOrigin(request: FastifyRequest, config: ServerConfig): boolean {
  const origin = request.headers.origin;
  if (!origin) {
    // If request carries Bearer authorization, allow desktop/native companion client
    if (request.headers.authorization?.startsWith('Bearer ')) {
      return true;
    }
    return false;
  }
  return config.allowedOrigins.includes(origin);
}

export function hasSafeMutationOrigin(request: FastifyRequest, config: ServerConfig): boolean {
  const authorization = request.headers.authorization;
  if (authorization?.startsWith('Bearer ')) {
    return true;
  }
  return hasAllowedOrigin(request, config);
}

export function csrfError(request: FastifyRequest, reply: FastifyReply): FastifyReply {
  return sendError(
    reply,
    request,
    403,
    'origin_not_allowed',
    t('Запрос отклонён: источник страницы не подтверждён.'),
    false,
  );
}

export function sessionCookieName(secure: boolean): string {
  return secure ? '__Host-openqareer_session' : 'openqareer_session';
}

export function setSessionCookie(reply: FastifyReply, sessionToken: string, secure: boolean): void {
  reply.setCookie(sessionCookieName(secure), sessionToken, {
    path: '/',
    httpOnly: true,
    secure,
    sameSite: 'strict',
    // Cookie живёт столько же, сколько скользящая сессия (PRB-038); её
    // переиздаёт каждый `/auth/me`, так что бездействие меряется одинаково
    // на сервере и в браузере.
    maxAge: SESSION_IDLE_DAYS * 24 * 60 * 60,
  });
}

/** Сессия пришла в cookie, а не в Bearer десктопа — значит, cookie есть что продлевать. */
export function sessionCameFromCookie(request: FastifyRequest, config: ServerConfig): boolean {
  const authorization = request.headers.authorization;
  if (authorization?.startsWith('Bearer ') && !authorization.slice('Bearer '.length).trim().startsWith('oqc_')) {
    return false;
  }
  return Boolean(request.cookies[sessionCookieName(config.secureCookies)]);
}

export function clearSessionCookie(reply: FastifyReply, secure: boolean): void {
  reply.clearCookie(sessionCookieName(secure), {
    path: '/',
    httpOnly: true,
    secure,
    sameSite: 'strict',
  });
}

export function extractSessionToken(request: FastifyRequest, config: ServerConfig): string {
  const authorization = request.headers.authorization;
  if (authorization?.startsWith('Bearer ')) {
    const bearer = authorization.slice('Bearer '.length).trim();
    if (bearer && !bearer.startsWith('oqc_')) {
      return bearer;
    }
  }
  return request.cookies[sessionCookieName(config.secureCookies)] ?? '';
}

export async function authenticateSession(
  request: FastifyRequest,
  authService: SessionAuth,
  config: ServerConfig,
): Promise<AuthPrincipal | null> {
  const sessionToken = extractSessionToken(request, config);
  const principal = await authService.authenticate(sessionToken);
  const language = principal && accountInterfaceLanguage(config, principal);
  if (language) setRequestLanguage(request, language);
  return principal;
}

declare module 'fastify' {
  interface FastifyRequest {
    /** Кандидат запроса после проверки сессии; читает пересчёт ролей (B941). */
    candidateId?: string;
  }
}

export async function authenticateCandidate(
  request: FastifyRequest,
  reply: FastifyReply,
  candidateStore: CandidateStore,
  authService: SessionAuth,
  config: ServerConfig,
): Promise<CandidateIdentity | null> {
  return (
    (await authenticateCandidateSession(request, reply, candidateStore, authService, config))
      ?.candidate ?? null
  );
}

/** The candidate and the session it came with, from one session read (B725: the B640 flag). */
export async function authenticateCandidateSession(
  request: FastifyRequest,
  reply: FastifyReply,
  candidateStore: CandidateStore,
  authService: SessionAuth,
  config: ServerConfig,
): Promise<{
  readonly candidate: CandidateIdentity;
  readonly principal: AuthPrincipal | null;
} | null> {
  const authorization = request.headers.authorization;
  const accessToken = authorization?.startsWith('Bearer ')
    ? authorization.slice('Bearer '.length)
    : '';
  const bearerCandidate = candidateStore.authenticate(accessToken);
  const principal = await authenticateSession(request, authService, config);
  if (!requireVerifiedEmail(request, reply, principal)) return null;
  const sessionCandidate = principal?.candidate ?? null;
  const candidate = bearerCandidate ?? sessionCandidate;
  if (!candidate) {
    sendError(reply, request, 401, 'unauthorized', t('Нужна действующая сессия кандидата.'), false);
    return null;
  }
  await warmAccount(candidate.id);
  request.candidateId = candidate.id;
  return { candidate, principal };
}

type AccountDeps = Partial<Pick<RouteDeps, 'config' | 'billingRepository' | 'billingStore'>>;

const wrappedStores = new WeakMap<object, BillingStore>();

/** Хранилище денег запроса: заданное приложением, иначе обёртка над SQLite-репозиторием (тесты, без PostgreSQL). */
export function moneyStore(deps: AccountDeps): BillingStore | undefined {
  if (deps.billingStore) return deps.billingStore;
  const repository = deps.billingRepository;
  if (!repository) return undefined;
  const known = wrappedStores.get(repository);
  if (known) return known;
  const created = sqliteBillingStore(repository);
  wrappedStores.set(repository, created);
  return created;
}

/**
 * Квоты, лестница и консультации на аккаунте, прочитанном один раз за запрос из хранилища денег
 * (SQLite или PostgreSQL). `undefined` — счётчиков нет (база `:memory:`).
 */
export async function billingFor(
  deps: AccountDeps,
  candidateId: string,
  now: string,
): Promise<AccountBoundBilling | undefined> {
  const { billingRepository } = deps;
  const store = moneyStore(deps);
  if (!billingRepository || !store) return undefined;
  return billingRepository.withAccount(await store.accountOfCandidate(candidateId, now));
}

/**
 * Stop every candidate AI boundary at the server when the stored account is Free.
 * Асинхронна: вызывающий обязан `await` — Promise в условии всегда истинен и открыл бы платное всем.
 */
export async function candidateHasLlmAccess(deps: AccountDeps, candidateId: string): Promise<boolean> {
  if (deps.config?.billingEnforcement !== true) return true;
  const store = moneyStore(deps);
  if (!store) return false;
  return (await store.accountOfCandidate(candidateId, new Date().toISOString()))?.llmAccess ?? false;
}

/** Записанный тариф аккаунта независимо от включённого биллинга; `undefined` — хранилища денег нет. */
export async function storedPlan(deps: AccountDeps, candidateId: string): Promise<'free' | 'basic' | 'pro' | 'max' | undefined> {
  const store = moneyStore(deps);
  if (!store) return undefined;
  return (await store.accountOfCandidate(candidateId, new Date().toISOString()))?.plan ?? 'free';
}

/**
 * Without billing enforcement every candidate gets the paid behaviour, as with LLM access.
 * Асинхронна: см. `candidateHasLlmAccess`.
 */
export async function candidatePlan(deps: AccountDeps, candidateId: string): Promise<'free' | 'basic' | 'pro' | 'max'> {
  const store = moneyStore(deps);
  if (deps.config?.billingEnforcement !== true || !store) return 'pro';
  return (await store.accountOfCandidate(candidateId, new Date().toISOString()))?.plan ?? 'free';
}

export function requireVerifiedEmail(
  request: FastifyRequest,
  reply: FastifyReply,
  principal: AuthPrincipal | null,
): boolean {
  if (principal?.emailVerified !== false) return true;
  sendError(
    reply,
    request,
    403,
    'email_unverified',
    t('Подтвердите email, чтобы открыть кабинет.'),
    false,
  );
  return false;
}

export function publicPrincipal(
  principal: AuthPrincipal,
  config: Pick<ServerConfig, 'cabinetB640Usernames' | 'englishUsernames'>,
) {
  const interfaceLanguage = accountInterfaceLanguage(config, principal);
  return {
    username: principal.username,
    email: principal.email,
    displayName: principal.displayName,
    role: principal.role,
    isTest: principal.isTest,
    candidateId: principal.candidate?.id ?? null,
    features: cabinetB640Features(config, principal),
    ...(interfaceLanguage
      ? {
          interfaceLanguage,
          interfaceLanguages: accountCabinetLanguages(config, principal.username),
        }
      : {}),
    ...(principal.emailVerified === undefined ? {} : { emailVerified: principal.emailVerified }),
    ...(principal.emailVerified === false
      ? {
          emailVerificationEmailSent: principal.emailVerificationEmailSent ?? false,
          ...(principal.emailVerificationResendAfterSeconds === undefined
            ? {}
            : { emailVerificationResendAfterSeconds: principal.emailVerificationResendAfterSeconds }),
        }
      : {}),
  };
}

export function hasPreviewAccess(request: FastifyRequest, expectedToken: string): boolean {
  const authorization = request.headers.authorization;
  const suppliedToken = authorization?.startsWith('Bearer ')
    ? authorization.slice('Bearer '.length)
    : '';
  return secureEqual(suppliedToken, expectedToken);
}

/**
 * Охранный хук. Отказ возвращает reply: без этого onSend с настоящим await откладывает
 * отправку, и Fastify зовёт обработчик после 401 (B781).
 */
export function previewAuth(expectedToken: string) {
  return async (request: FastifyRequest, reply: FastifyReply): Promise<FastifyReply | void> => {
    if (!hasPreviewAccess(request, expectedToken)) {
      return sendError(reply, request, 401, 'unauthorized', t('Нужна действующая сессия.'), false);
    }
  };
}

function secureEqual(left: string, right: string): boolean {
  const leftBuffer = Buffer.from(left);
  const rightBuffer = Buffer.from(right);
  return leftBuffer.length === rightBuffer.length && timingSafeEqual(leftBuffer, rightBuffer);
}

export function encodeHeaderFileName(fileName: string): string {
  return encodeURIComponent(fileName).replace(
    /[!'()*]/gu,
    (character) => `%${character.charCodeAt(0).toString(16).toUpperCase()}`,
  );
}
