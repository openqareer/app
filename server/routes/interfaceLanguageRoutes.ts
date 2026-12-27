import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { z } from 'zod';
import { CABINET_LANGUAGES } from '../../shared/i18n/language';
import { accountCabinetLanguages, interfaceLanguageEnabled } from '../i18n/interfaceLanguageAccess';
import type { RouteDeps } from './deps';
import {
  authenticateSession,
  csrfError,
  hasAllowedOrigin,
  requireVerifiedEmail,
  sendError,
  withDeps,
} from './helpers';
import { t } from '../../shared/i18n/t';

const bodySchema = z.object({ language: z.enum(CABINET_LANGUAGES) }).strict();

type LanguageRouteDeps = Pick<RouteDeps, 'config' | 'authService'>;

async function handleSaveLanguage(
  deps: LanguageRouteDeps,
  request: FastifyRequest,
  reply: FastifyReply,
) {
  if (!hasAllowedOrigin(request, deps.config)) return csrfError(request, reply);
  const principal = await authenticateSession(request, deps.authService, deps.config);
  if (!principal) {
    return sendError(reply, request, 401, 'unauthorized', t('Нужна действующая сессия.'), false);
  }
  if (
    !interfaceLanguageEnabled(deps.config, principal.username) ||
    !deps.authService.saveInterfaceLanguage
  ) {
    return sendError(reply, request, 404, 'route_not_found', t('Такого API-маршрута нет.'), false);
  }
  if (!requireVerifiedEmail(request, reply, principal)) return undefined;
  const body = bodySchema.safeParse(request.body);
  const open = accountCabinetLanguages(deps.config, principal.username);
  if (!body.success || !open.includes(body.data.language)) {
    return sendError(
      reply,
      request,
      400,
      'invalid_interface_language',
      t('Настройка не сохранилась.'),
      false,
    );
  }
  await deps.authService.saveInterfaceLanguage(principal.userId, body.data.language);
  return { data: { language: body.data.language }, meta: { requestId: request.id } };
}

/** B845: язык интерфейса аккаунта — n06 «Приложение»; без флага маршрута для человека нет. */
export function registerInterfaceLanguageRoutes(
  app: FastifyInstance,
  deps: LanguageRouteDeps,
): void {
  app.put(
    '/api/v1/account/interface-language',
    { config: { rateLimit: { max: 60, timeWindow: '1 minute' } } },
    withDeps(deps, handleSaveLanguage),
  );
}
