import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { z } from 'zod';
import { PROFILE_PACKAGE_MAX_LINES, PROFILE_PACKAGE_TEXT_MAX } from '../../shared/profilePackage';
import { t } from '../../shared/i18n/t';
import type { StoredProfilePackage } from '../data/sqliteProfilePackageRepository';
import { CandidateStoreConflictError } from '../data/store/errors';
import { InvalidPackageEditError, restoredContent } from '../domain/profilePackageApply';
import {
  canRetry,
  profilePackageView,
  runProfilePackage,
} from '../orchestration/profilePackageRun';
import { requireCabinetB640 } from './cabinetB640Flag';
import type { RouteDeps } from './deps';
import { csrfError, hasSafeMutationOrigin, sendError, withDeps } from './helpers';

/** B930: пакет правок профиля из рассказа — внести целиком, отклонить, вернуть, отменить, собрать заново. */
type Handler = (deps: RouteDeps, request: FastifyRequest, reply: FastifyReply) => Promise<unknown>;

interface PackageCall {
  readonly deps: RouteDeps;
  readonly request: FastifyRequest;
  readonly reply: FastifyReply;
  readonly candidateId: string;
  readonly item: StoredProfilePackage;
}

const BASE = '/api/v1/candidate/consultant/packages/:packageId';
const paramsSchema = z.object({ packageId: z.string().uuid() }).strict();
const lineId = z.string().min(1).max(40);
const decisionSchema = z
  .object({
    excluded: z.array(lineId).max(PROFILE_PACKAGE_MAX_LINES).default([]),
    edits: z
      .array(z.object({ id: lineId, text: z.string().max(PROFILE_PACKAGE_TEXT_MAX) }).strict())
      .max(PROFILE_PACKAGE_MAX_LINES)
      .default([]),
  })
  .strict();

const conflict = ({ reply, request }: Pick<PackageCall, 'reply' | 'request'>) =>
  sendError(
    reply,
    request,
    409,
    'package_state_changed',
    t('Эти правки уже изменились. Обновите беседу.'),
    false,
  );

function current({ deps, request, candidateId, item }: PackageCall) {
  const stored = deps.candidateStore.profilePackages.get(candidateId, item.id);
  return { data: stored ? profilePackageView(stored) : null, meta: { requestId: request.id } };
}

/** Общий вход: флаг кабинета, источник запроса, кандидат и его пакет. */
function packageHandler(run: (call: PackageCall) => unknown, mutates = true): Handler {
  return async (deps, request, reply) => {
    const principal = await requireCabinetB640(request, reply, deps);
    if (!principal) return reply;
    if (!principal.candidate) {
      return sendError(
        reply,
        request,
        401,
        'unauthorized',
        t('Нужна действующая сессия кандидата.'),
        false,
      );
    }
    if (mutates && !hasSafeMutationOrigin(request, deps.config)) return csrfError(request, reply);
    const params = paramsSchema.safeParse(request.params);
    const candidateId = principal.candidate.id;
    const item = params.success
      ? deps.candidateStore.profilePackages.get(candidateId, params.data.packageId)
      : null;
    if (!item) {
      return sendError(reply, request, 404, 'package_not_found', t('Правки не найдены.'), false);
    }
    return run({ deps, request, reply, candidateId, item });
  };
}

function applyPackage(call: PackageCall): unknown {
  const { deps, request, reply, candidateId, item } = call;
  const decision = decisionSchema.safeParse(request.body ?? {});
  const invalid = () =>
    sendError(reply, request, 400, 'invalid_package_edit', t('Проверьте текст правок.'), false);
  if (!decision.success) return invalid();
  try {
    deps.candidateStore.profilePackages.apply(candidateId, item.id, decision.data);
    return current(call);
  } catch (error) {
    if (error instanceof InvalidPackageEditError) return invalid();
    if (error instanceof CandidateStoreConflictError) return conflict(call);
    throw error;
  }
}

const dismissPackage = (call: PackageCall): unknown =>
  call.deps.candidateStore.profilePackages.update(call.candidateId, call.item.id, 'proposed', {
    status: 'dismissed',
  })
    ? current(call)
    : conflict(call);

/** «Вернуть»: отклонённый или отменённый пакет снова ждёт решения, выключенные строки на месте. */
const restorePackage = (call: PackageCall): unknown => {
  const { status } = call.item;
  if (status !== 'dismissed' && status !== 'reverted') return conflict(call);
  call.deps.candidateStore.profilePackages.update(call.candidateId, call.item.id, status, {
    status: 'proposed',
    content: restoredContent(call.item.content),
  });
  return current(call);
};

const revertPackage = (call: PackageCall): unknown => {
  try {
    const reverted = call.deps.candidateStore.profilePackages.revert(
      call.candidateId,
      call.item.id,
    );
    return reverted ? current(call) : conflict(call);
  } catch (error) {
    if (error instanceof CandidateStoreConflictError) return conflict(call);
    throw error;
  }
};

const retryPackage = (call: PackageCall): unknown => {
  const { deps, request, reply, candidateId, item } = call;
  const composer = deps.profilePackageComposer;
  if (!composer || !canRetry(item)) return conflict(call);
  const own = new Set(
    deps.candidateStore.profilePackages.conversationMessageIds(candidateId, item.messageId),
  );
  const messages = deps.candidateStore
    .getMessages(candidateId)
    .filter((message) => own.has(message.id));
  const at = messages.findIndex((message) => message.id === item.messageId);
  if (at < 0) return conflict(call);
  deps.candidateStore.profilePackages.update(candidateId, item.id, 'preparing', {
    status: 'failed',
  });
  void runProfilePackage(
    { store: deps.candidateStore, composer, log: (event) => request.log.info(event) },
    candidateId,
    messages.slice(0, at + 1),
  ).catch((error: unknown) => request.log.error(error));
  const started = deps.candidateStore.profilePackages
    .list(candidateId)
    .find((stored) => stored.messageId === item.messageId);
  return reply
    .code(202)
    .send({ data: started ? profilePackageView(started) : null, meta: { requestId: request.id } });
};

export function registerProfilePackageRoutes(app: FastifyInstance, deps: RouteDeps): void {
  app.get(BASE, withDeps(deps, packageHandler(current, false)));
  app.post(`${BASE}/apply`, withDeps(deps, packageHandler(applyPackage)));
  app.post(`${BASE}/dismiss`, withDeps(deps, packageHandler(dismissPackage)));
  app.post(`${BASE}/restore`, withDeps(deps, packageHandler(restorePackage)));
  app.post(`${BASE}/revert`, withDeps(deps, packageHandler(revertPackage)));
  app.post(`${BASE}/retry`, withDeps(deps, packageHandler(retryPackage)));
}
