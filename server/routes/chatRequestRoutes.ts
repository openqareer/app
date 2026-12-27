import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { z } from 'zod';
import {
  CHAT_MESSAGE_MAX_LENGTH,
  type ChatRequestKind,
  type ChatRequestTask,
} from '../../shared/applicationChat';
import { chatView, ok, signed, type ChatDeps, type Signed } from './applicationChatRoutes';
import { autoReplyAllowed, noteAutoSent } from './autoReply';
import { authenticateCandidate, csrfError, hasSafeMutationOrigin, sendError } from './helpers';
import { t } from '../../shared/i18n/t';

/**
 * B795: ответ работодателю и открытие непрочитанного. Просьбу ставит кандидат своей кнопкой с
 * любого устройства, исполняет настольное приложение в его сессии на площадке.
 */
const replySchema = z
  .object({ text: z.string().trim().min(1).max(CHAT_MESSAGE_MAX_LENGTH) })
  .strict();
const resultSchema = z.object({ outcome: z.enum(['done', 'failed', 'busy']) }).strict();
const requestId = z.object({ id: z.string().uuid() });
const claimSchema = z.object({ auto: z.boolean().optional() }).strict();
const write = { config: { rateLimit: { max: 600, timeWindow: '1 hour' } } };

function enqueue(
  deps: ChatDeps,
  request: FastifyRequest,
  reply: FastifyReply,
  who: Signed,
  kind: ChatRequestKind,
  text: string,
) {
  const chat = deps.chats.get(who.candidateId, who.applicationId);
  // Отвечают в прочитанный открытый диалог; открывают только непрочитанный.
  const allowed = kind === 'open' ? chat?.unread : chat && !chat.closed && !chat.unread;
  if (!allowed) {
    return sendError(reply, request, 409, 'chat_not_writable', t('Переписка изменилась.'), false);
  }
  const queued = deps.requests.enqueue(who.candidateId, who.applicationId, kind, text, new Date());
  // Нажал сам кандидат: это уже не ответ по поручению, даже если текст тот же.
  if (queued) deps.auto.detach(who.candidateId, queued.id);
  if (!queued && kind === 'reply') {
    return sendError(
      reply,
      request,
      409,
      'reply_in_flight',
      t('Прошлый ответ ещё не ушёл.'),
      false,
    );
  }
  return ok(request, chatView(deps, who));
}

function registerCandidateAsks(app: FastifyInstance, deps: ChatDeps): void {
  const base = '/api/v1/candidate/applications/:id/chat';
  app.post(`${base}/replies`, write, async (request, reply) => {
    if (!hasSafeMutationOrigin(request, deps.config)) return csrfError(request, reply);
    const who = await signed(deps, request, reply);
    if (!who) return reply;
    const parsed = replySchema.safeParse(request.body ?? {});
    if (!parsed.success) {
      return sendError(reply, request, 400, 'invalid_reply', t('Проверьте ответ.'), false);
    }
    return enqueue(deps, request, reply, who, 'reply', parsed.data.text);
  });
  app.post(`${base}/open`, write, async (request, reply) => {
    if (!hasSafeMutationOrigin(request, deps.config)) return csrfError(request, reply);
    const who = await signed(deps, request, reply);
    return who ? enqueue(deps, request, reply, who, 'open', '') : reply;
  });
}

async function candidateId(
  deps: ChatDeps,
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<string | null> {
  const { candidateStore, authService, config } = deps;
  return (
    (await authenticateCandidate(request, reply, candidateStore, authService, config))?.id ?? null
  );
}

/**
 * Берётся один раз. С нажатия могло пройти время: в закрытый или получивший новое сообщение чат
 * ответ вслепую не уходит.
 */
function claim(
  deps: ChatDeps,
  owner: string,
  id: string,
  rereads: boolean,
): ChatRequestTask | null {
  const auto = deps.auto.byRequest(owner, id);
  // Приложение, не умеющее перечитать чат перед отправкой, автоответ не получает.
  if (auto && !rereads) return null;
  const taken = deps.requests.claim(owner, id, new Date());
  if (!taken) return null;
  const chatId = deps.chats.chatId(owner, taken.applicationId);
  const chat = deps.chats.get(owner, taken.applicationId);
  // B947: прочитанный вместе с историей чат не «непрочитанный», поэтому смотрим и на сами сообщения.
  const wroteAgain = chat?.messages.some(
    (message) => message.from === 'employer' && message.sentAt > taken.createdAt,
  );
  // Ответ по поручению перечитывает чат сам и проверяется ниже и ещё раз перед отправкой.
  const blind = !auto && taken.kind === 'reply' && (chat?.closed || chat?.unread || wroteAgain);
  if (!chatId || blind) {
    deps.requests.fail(owner, id, new Date());
    return null;
  }
  const { applicationId, kind, text } = taken;
  if (!auto) return { id, applicationId, kind, chatId, text };
  if (!autoReplyAllowed(deps, owner, auto)) {
    deps.requests.remove(owner, id);
    return null;
  }
  return { id, applicationId, kind, chatId, text, auto: true };
}

/** Последний вопрос перед самой отправкой, после того как приложение перечитало чат. */
function verify(deps: ChatDeps, owner: string, id: string): boolean {
  const auto = deps.auto.byRequest(owner, id);
  if (auto && autoReplyAllowed(deps, owner, auto)) return true;
  if (auto) deps.requests.remove(owner, id);
  return false;
}

function settle(deps: ChatDeps, owner: string, id: string, outcome: 'done' | 'failed' | 'busy') {
  const now = new Date();
  if (outcome === 'busy') return deps.requests.release(owner, id, now);
  if (outcome === 'failed') return deps.requests.fail(owner, id, now);
  const done = deps.requests.complete(owner, id);
  if (done?.kind !== 'reply') return;
  deps.chats.appendReply(owner, done.applicationId, done, now);
  noteAutoSent(deps, owner, id, done.applicationId, now);
}

function registerAppSide(app: FastifyInstance, deps: ChatDeps): void {
  const base = '/api/v1/candidate/chat-requests';
  app.get(base, async (request, reply) => {
    const owner = await candidateId(deps, request, reply);
    if (!owner) return reply;
    const queued = deps.requests.queued(owner, new Date());
    return ok(
      request,
      queued.map(({ id, applicationId, kind }) => ({ id, applicationId, kind })),
    );
  });
  app.post(`${base}/:id/claim`, write, async (request, reply) => {
    if (!hasSafeMutationOrigin(request, deps.config)) return csrfError(request, reply);
    const owner = await candidateId(deps, request, reply);
    if (!owner) return reply;
    const body = claimSchema.safeParse(request.body ?? {});
    const rereads = body.success && body.data.auto === true;
    return ok(request, { task: claim(deps, owner, requestId.parse(request.params).id, rereads) });
  });
  app.post(`${base}/:id/verify`, write, async (request, reply) => {
    if (!hasSafeMutationOrigin(request, deps.config)) return csrfError(request, reply);
    const owner = await candidateId(deps, request, reply);
    if (!owner) return reply;
    return ok(request, { send: verify(deps, owner, requestId.parse(request.params).id) });
  });
  app.post(`${base}/:id/result`, write, async (request, reply) => {
    if (!hasSafeMutationOrigin(request, deps.config)) return csrfError(request, reply);
    const owner = await candidateId(deps, request, reply);
    if (!owner) return reply;
    const parsed = resultSchema.safeParse(request.body ?? {});
    if (!parsed.success) {
      return sendError(reply, request, 400, 'invalid_result', t('Неизвестный исход.'), false);
    }
    settle(deps, owner, requestId.parse(request.params).id, parsed.data.outcome);
    return ok(request, {});
  });
}

export function registerChatRequestRoutes(app: FastifyInstance, deps: ChatDeps): void {
  registerCandidateAsks(app, deps);
  registerAppSide(app, deps);
}
