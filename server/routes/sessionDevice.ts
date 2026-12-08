import type { FastifyReply, FastifyRequest } from 'fastify';
import { deviceLabelOf } from '../auth/deviceLabel';
import { geoipDatabasePathOf, lookupCity } from '../geoip/cityLookup';
import type { RouteDeps } from './deps';
import { extractSessionToken, setSessionCookie } from './helpers';

/** B754: название устройства сессии из user agent; пишется один раз, первым — при входе. */
export function labelDevice(
  deps: RouteDeps,
  request: FastifyRequest,
  sessionToken: string = extractSessionToken(request, deps.config),
): void {
  const label = deviceLabelOf(request.headers['user-agent'], request.headers.origin);
  if (label) deps.authService.labelSession?.(sessionToken, label);
}

/** B843: `request.ip` верит X-Forwarded-For только от локального прокси. */
export function locateDevice(deps: RouteDeps, request: FastifyRequest, sessionToken: string): void {
  try {
    const { ip } = request;
    const city = lookupCity(geoipDatabasePathOf(deps.config), ip);
    deps.authService.locateSession?.(sessionToken, { ip, city });
  } catch (error) {
    // Сессия уже создана: занятая база не должна превращать вход в ошибку. Адрес не логируется.
    request.log.warn(
      { reason: error instanceof Error ? error.name : 'unknown' },
      'session-city-skipped',
    );
  }
}

/** Новая сессия: cookie, название устройства и город из запроса, которым она открыта. */
export function startSession(
  deps: RouteDeps,
  request: FastifyRequest,
  reply: FastifyReply,
  sessionToken: string,
): void {
  setSessionCookie(reply, sessionToken, deps.config.secureCookies);
  labelDevice(deps, request, sessionToken);
  locateDevice(deps, request, sessionToken);
}
