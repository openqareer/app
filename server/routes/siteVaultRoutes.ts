import { createHash } from 'node:crypto';
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { z } from 'zod';
import { t } from '../../shared/i18n/t';
import { hashToken } from '../auth/authCoreUtils';
import type { SiteVaultKeyStore, VaultRequest } from '../auth/siteVaultKeys';
import { hasAccountMandate } from '../candidateMail/accountMandate';
import { requireCabinetB640 } from './cabinetB640Flag';
import type { RouteDeps } from './deps';
import { sendError } from './helpers';
import { closeSiteVaultKeysFor, siteVaultKeysFor } from './siteVaultAccess';

const PATH = '/api/v1/desktop/site-vault';
/** `register`: ключ нужен, чтобы создать новый аккаунт, а не войти в уже созданный. */
const bodySchema = z.strictObject({ account: z.string().regex(/^[0-9a-f]{64}$/u), vaultId: z.uuid(), purpose: z.literal('register').optional() });
/** Ключ доступа приложения; ключ кандидата `oqc_` и cookie страницы сюда не подходят. */
const APP_TOKEN = /^Bearer (?!oqc_)(\S+)$/u;

/** В журнале только действие и итог: ни ключа, ни номера хранилища, ни адреса. */
const note = (request: FastifyRequest, result: string): void =>
  request.log.info({ action: request.routeOptions.url?.slice(PATH.length + 1), result }, 'site-vault-key');

/** Код читает само приложение; текст кандидату не показывается. */
const refuse = (reply: FastifyReply, request: FastifyRequest, status: number, code: string) => {
  note(request, code);
  return sendError(reply, request, status, code, t('Не получилось'), false);
};

/** Дополнительная преграда, не замена сессии: страница в браузере всегда оставляет эти заголовки. */
const cameFromPage = (request: FastifyRequest): boolean =>
  Object.keys(request.headers).some((name) => name === 'origin' || name.startsWith('sec-fetch-'));

/** Тот же отпечаток, под которым приложение держит файл: `connectorAccountKey` в кабинете. */
const accountOf = (username: string): string =>
  createHash('sha256').update(`openqareer-connector:${username.toLowerCase()}`).digest('hex');

interface VaultCaller extends VaultRequest {
  readonly candidateId: string;
  readonly isRegistering: boolean;
}

async function callerOf(deps: RouteDeps, request: FastifyRequest, reply: FastifyReply): Promise<VaultCaller | null> {
  reply.header('cache-control', 'no-store');
  const token = APP_TOKEN.exec(request.headers.authorization ?? '')?.[1];
  if (!token || cameFromPage(request)) {
    await refuse(reply, request, 403, 'app_only');
    return null;
  }
  const principal = await requireCabinetB640(request, reply, deps);
  if (!principal) return null;
  if (principal.impersonatedBy || !principal.candidate) {
    await refuse(reply, request, 403, 'impersonation_forbidden');
    return null;
  }
  const { account, vaultId, purpose } = bodySchema.parse(request.body);
  // Токен уже нового человека, а окна приложения ещё прежнего: файл одного не получит ключ другого.
  if (account !== accountOf(principal.username)) {
    await refuse(reply, request, 409, 'vault_other_account');
    return null;
  }
  return {
    userId: principal.userId, candidateId: principal.candidate.id, vaultId, tokenHash: hashToken(token), isRegistering: purpose === 'register',
  };
}

/**
 * Поручение и пауза проверяются перед каждым новым аккаунтом, а не один раз при создании файла.
 * Адрес отдаёт сервер: страница кабинета не выбирает, на какую почту создать аккаунт. `null` — отказ уже отправлен.
 */
async function registrationEmail(deps: RouteDeps, candidateId: string, request: FastifyRequest, reply: FastifyReply): Promise<string | null> {
  if (!hasAccountMandate(deps.capabilityConsentStore, candidateId) || deps.accountDeletionStore?.get(candidateId)) {
    await refuse(reply, request, 403, 'mandate_required');
    return null;
  }
  if (deps.candidateActionRepository?.isKillSwitchActive(undefined, candidateId)) {
    await refuse(reply, request, 403, 'actions_paused');
    return null;
  }
  const box = await deps.candidateMailStore?.mailbox(candidateId);
  if (!box || box.locked) {
    await refuse(reply, request, 409, 'mailbox_missing');
    return null;
  }
  return box.address;
}

function registerVault(app: FastifyInstance, deps: RouteDeps, keys: SiteVaultKeyStore): void {
  app.post(`${PATH}/create`, async (request, reply) => {
    const caller = await callerOf(deps, request, reply);
    if (!caller) return reply;
    const email = await registrationEmail(deps, caller.candidateId, request, reply);
    if (!email) return reply;
    const key = await keys.create(caller, new Date());
    if (!key) return refuse(reply, request, 429, 'vaults_too_many');
    note(request, 'issued');
    return { data: { key, email }, meta: { requestId: request.id } };
  });
  // Отозванное согласие не отнимает у кандидата уже созданные пароли.
  app.post(`${PATH}/open`, async (request, reply) => {
    const caller = await callerOf(deps, request, reply);
    if (!caller) return reply;
    const email = caller.isRegistering ? await registrationEmail(deps, caller.candidateId, request, reply) : undefined;
    if (email === null) return reply;
    const found = await keys.find(caller, new Date());
    if (found.state === 'found') {
      note(request, 'issued');
      return { data: { key: found.key, email }, meta: { requestId: request.id } };
    }
    return found.state === 'missing'
      ? refuse(reply, request, 404, 'vault_key_missing')
      : refuse(reply, request, 409, 'vault_other_account');
  });
}

/** B1013: ключ к паролям площадок получает только приложение; без почты для кодов маршрутов нет. */
export function registerSiteVaultRoutes(app: FastifyInstance, deps: RouteDeps): void {
  app.addHook('onClose', async () => closeSiteVaultKeysFor(deps));
  const keys = deps.config.candidateMail?.enabled ? siteVaultKeysFor(deps) : undefined;
  if (keys) registerVault(app, deps, keys);
}
