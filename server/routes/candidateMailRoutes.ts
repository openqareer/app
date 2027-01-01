import { randomBytes, randomInt } from 'node:crypto';
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { z } from 'zod';
import { t } from '../../shared/i18n/t';
import { hasAccountMandate } from '../candidateMail/accountMandate';
import type { CandidateMailConfig } from '../candidateMail/mailConfig';
import { sendUnlockCode, type MailSenderConfig } from '../candidateMail/mailForward';
import { ACCESS_FORWARD_DELAY_MS } from '../candidateMail/mailIntake';
import { MAIL_PLATFORMS } from '../candidateMail/mailPlatforms';
import { createMailProbe } from '../candidateMail/mailProbe';
import { startMailSweep } from '../candidateMail/mailRuntime';
import { MailSeal } from '../candidateMail/mailSeal';
import type { CandidateMailStore, Mailbox, MailClaim } from '../candidateMail/mailStore';
import type { AuthPrincipal } from '../auth/authTypes';
import { requestLanguage } from '../i18n/requestLanguage';
import { notifyOwner } from '../notifications/ownerTelegram';
import { requireCabinetB640 } from './cabinetB640Flag';
import { registerCandidateMailIntake } from './candidateMailIntakeRoutes';
import type { RouteDeps } from './deps';
import { sendError } from './helpers';

const PATH = '/api/v1/candidate/mail';
const CLAIM_LIVES_MS = 30 * 60_000;
const UNLOCK_LIVES_MS = 15 * 60_000;

interface MailContext {
  readonly store: CandidateMailStore;
  readonly config: CandidateMailConfig;
  readonly sender: MailSenderConfig;
  readonly seal: MailSeal;
  readonly accepts: (candidateId: string) => boolean;
  readonly fetchImpl: typeof fetch;
}
export type MailRouteDeps = RouteDeps & { readonly mail: MailContext };
interface Person {
  readonly candidateId: string;
  readonly email: string;
  readonly displayName: string | null;
}
type Handler = (person: Person, request: FastifyRequest, reply: FastifyReply) => Promise<unknown>;

const host = z.string().trim().toLowerCase().max(253).regex(/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/u);
const claimSchema = z.object({
  host,
  company: z.string().trim().min(1).max(200),
  platform: z.enum(MAIL_PLATFORMS),
});
const finishSchema = z.object({ created: z.boolean() });
const unlockSchema = z.object({ code: z.string().regex(/^\d{8}$/u) });
const idSchema = z.object({ id: z.uuid() });

const refuse = (reply: FastifyReply, request: FastifyRequest, status: number, code: string, message: string) =>
  sendError(reply, request, status, code, message, false);
const missing = (reply: FastifyReply, request: FastifyRequest) => refuse(reply, request, 404, 'not_found', t('Письмо или аккаунт не найдены.'));

/** Письма видит только сам кандидат: вход администратора «от имени» получает отказ. */
function personOf(principal: AuthPrincipal, request: FastifyRequest, reply: FastifyReply): Person | null {
  if (principal.impersonatedBy) {
    refuse(reply, request, 403, 'impersonation_forbidden', t('Письма видит только владелец аккаунта.'));
    return null;
  }
  if (!principal.candidate || !principal.email || principal.emailVerified === false) {
    refuse(reply, request, 403, 'email_required', t('Подтвердите почту в аккаунте.'));
    return null;
  }
  return { candidateId: principal.candidate.id, email: principal.email, displayName: principal.displayName };
}

function guard(deps: MailRouteDeps, handler: Handler) {
  return async (request: FastifyRequest, reply: FastifyReply) => {
    const principal = await requireCabinetB640(request, reply, deps);
    if (!principal) return reply;
    const person = personOf(principal, request, reply);
    return person ? handler(person, request, reply) : reply;
  };
}

function claimView(claim: MailClaim) {
  const { id, host: site, state, senderDomain, expiresAt } = claim;
  // До подтверждения отправителя код не отдаём даже приложению: только домен, о котором спросить.
  return { id, host: site, state, senderDomain, expiresAt, secret: state === 'found' ? claim.secret : null };
}

function deviceHash(mail: MailContext, request: FastifyRequest): string | null {
  const device = request.headers['x-openqareer-device-id'];
  return typeof device === 'string' && device.length >= 8 && device.length <= 200 ? mail.seal.fingerprint('device', device) : null;
}

/** Заявка читается только с того устройства, где идёт регистрация. */
async function ownClaim(mail: MailContext, person: Person, request: FastifyRequest): Promise<MailClaim | null> {
  const claim = await mail.store.claim(person.candidateId, idSchema.parse(request.params).id);
  return claim && claim.deviceHash === deviceHash(mail, request) && Date.parse(claim.expiresAt) > Date.now() ? claim : null;
}

function registerClaims(app: FastifyInstance, deps: MailRouteDeps): void {
  const { mail } = deps;
  const { store } = mail;
  app.post(`${PATH}/claims`, guard(deps, async (person, request, reply) => {
    const body = claimSchema.parse(request.body);
    const device = deviceHash(mail, request);
    if (!device) return refuse(reply, request, 400, 'device_required', t('Откройте приложение OpenQareer на Mac.'));
    if (!mail.accepts(person.candidateId)) {
      return refuse(reply, request, 403, 'account_mandate_required', t('Обновите согласие, чтобы создавать аккаунты на сайтах.'));
    }
    const box = await store.openMailbox({ candidateId: person.candidateId, personalEmail: person.email, language: requestLanguage(), displayName: person.displayName }, new Date());
    if (box.locked) return lockedReply(reply, request);
    await store.refreshMailbox(person.candidateId, person.email, requestLanguage());
    const now = new Date();
    const claim = await store.createClaim({ ...body, candidateId: person.candidateId, deviceHash: device }, now, new Date(now.getTime() + CLAIM_LIVES_MS));
    return reply.code(201).send({ data: { ...claimView(claim), address: box.address } });
  }));
  app.get(`${PATH}/claims/:id`, guard(deps, async (person, request, reply) => {
    const claim = await ownClaim(mail, person, request);
    return claim ? { data: claimView(claim) } : missing(reply, request);
  }));
  app.post(`${PATH}/claims/:id/accept`, guard(deps, async (person, request, reply) => {
    const claim = await ownClaim(mail, person, request);
    const now = new Date();
    const forwardAfter = new Date(now.getTime() + ACCESS_FORWARD_DELAY_MS);
    const accepted = claim && (await store.acceptReview(person.candidateId, claim.id, now, forwardAfter));
    if (!accepted) return missing(reply, request);
    return { data: claimView({ ...claim, state: 'found' }) };
  }));
  app.post(`${PATH}/claims/:id/finish`, guard(deps, async (person, request, reply) => {
    const { created } = finishSchema.parse(request.body);
    const claim = await ownClaim(mail, person, request);
    if (!claim || claim.state === 'closed') return missing(reply, request);
    await store.finishClaim(claim, created, new Date());
    return reply.code(204).send();
  }));
}

const lockedReply = (reply: FastifyReply, request: FastifyRequest) =>
  refuse(reply, request, 423, 'mail_locked', t('Подтвердите доступ к письмам кодом с личной почты.'));

async function mailView(store: CandidateMailStore, candidateId: string, box: Mailbox | null) {
  if (!box) return { address: null, locked: false, accounts: [], letters: [] };
  const accounts = await store.accounts(candidateId);
  return { address: box.address, locked: box.locked, accounts, letters: box.locked ? [] : await store.letters(candidateId) };
}

function registerCabinet(app: FastifyInstance, deps: MailRouteDeps): void {
  const { store } = deps.mail;
  app.get(PATH, guard(deps, async ({ candidateId, email }) => {
    const box = await store.mailbox(candidateId);
    // Личную почту сменил сам человек: дальше письма идут на новую.
    if (box && !box.locked && box.personalEmail !== email) await store.refreshMailbox(candidateId, email, requestLanguage());
    return { data: await mailView(store, candidateId, box) };
  }));
  const remove = (action: (candidateId: string, id: string) => Promise<boolean>) =>
    guard(deps, async ({ candidateId }, request, reply) => {
      const { id } = idSchema.parse(request.params);
      if ((await store.mailbox(candidateId))?.locked) return lockedReply(reply, request);
      return (await action(candidateId, id)) ? reply.code(204).send() : missing(reply, request);
    });
  app.delete(`${PATH}/letters/:id`, remove((candidateId, id) => store.deleteLetter(candidateId, id, new Date())));
  app.delete(`${PATH}/accounts/:id`, remove((candidateId, id) => store.deleteAccount(candidateId, id)));
}

/**
 * Код уходит на прежнюю личную почту: новый пароль или новая почта от администратора доступа не дают.
 * Число кодов и попыток ограничивает хранилище: общий предел частоты не действует для вошедших.
 */
function registerUnlock(app: FastifyInstance, deps: MailRouteDeps): void {
  const { store, seal, sender, fetchImpl } = deps.mail;
  const codeHash = (candidateId: string, code: string) => seal.fingerprint(`unlock:${candidateId}`, code);
  app.post(`${PATH}/unlock`, guard(deps, async ({ candidateId }, request, reply) => {
    const box = await store.mailbox(candidateId);
    if (!box?.locked) return missing(reply, request);
    const code = String(randomInt(100_000_000)).padStart(8, '0');
    const now = new Date();
    if (!(await store.startUnlock(candidateId, codeHash(candidateId, code), now, new Date(now.getTime() + UNLOCK_LIVES_MS)))) {
      return refuse(reply, request, 429, 'unlock_too_often', t('Код уже отправлен. Новый можно запросить позже.'));
    }
    await sendUnlockCode(sender, box, code, randomBytes(16).toString('hex'), fetchImpl);
    return reply.code(202).send({ data: { sent: true } });
  }));
  app.post(`${PATH}/unlock/confirm`, guard(deps, async ({ candidateId, email }, request, reply) => {
    const { code } = unlockSchema.parse(request.body);
    const opened = await store.finishUnlock(candidateId, codeHash(candidateId, code), email, new Date());
    return opened ? reply.code(204).send() : refuse(reply, request, 400, 'code_invalid', t('Код не подошёл. Запросите новый.'));
  }));
}

/** Без настройки маршрутов нет вовсе; прежний кабинет о письмах не знает. */
export function registerCandidateMailRoutes(app: FastifyInstance, deps: RouteDeps, fetchImpl: typeof fetch = fetch): void {
  const { candidateMailStore: store, config } = deps;
  if (!store || !config.candidateMail?.enabled || !config.accountEmail) return;
  const accepts = (candidateId: string): boolean =>
    hasAccountMandate(deps.capabilityConsentStore, candidateId) && !deps.accountDeletionStore?.get(candidateId);
  const sender: MailSenderConfig = {
    apiKey: config.accountEmail.apiKey,
    publicBaseUrl: config.accountEmail.publicBaseUrl,
    from: config.candidateMail.forwardFrom,
  };
  const mail: MailContext = { store, sender, accepts, fetchImpl, config: config.candidateMail, seal: new MailSeal(config.dataEncryptionKey) };
  const bound: MailRouteDeps = { ...deps, mail };
  registerCandidateMailIntake(app, bound);
  registerClaims(app, bound);
  registerCabinet(app, bound);
  registerUnlock(app, bound);
  let stop: (() => void) | undefined;
  app.addHook('onReady', async () => {
    const address = mail.config.probeAddress;
    const alert = async (text: string): Promise<boolean> => {
      app.log.error({ text }, 'candidate-mail-probe-alert');
      return (await notifyOwner(config, text, fetchImpl)).status !== 'failed';
    };
    stop = startMailSweep({ store, sender, accepts, fetchImpl, log: app.log, ...(address ? { probe: createMailProbe({ store, sender, address, alert, fetchImpl }) } : {}) });
  });
  app.addHook('onClose', async () => stop?.());
}
