import type { FastifyRequest } from 'fastify';
import {
  CABINET_B640_EVERYONE,
  cabinetB640Enabled,
  usernameListed,
} from '../auth/cabinetB640Access';
import type { AuthPrincipal, SessionAuth } from '../auth/authTypes';
import { currentIpCountryResolver } from '../auth/userRegion/ipCountrySchedule';
import type { ServerConfig } from '../config';
import {
  CABINET_LANGUAGES,
  chooseInterfaceLanguage,
  isCabinetLanguage,
  LANGUAGE_COOKIE,
  releasedCabinetLanguage,
  RELEASED_CABINET_LANGUAGES,
  SOURCE_LANGUAGE,
  type CabinetLanguage,
} from '../../shared/i18n/language';

type LanguageConfig = Pick<ServerConfig, 'cabinetB640Usernames' | 'englishUsernames'>;

/**
 * B845: выбор языка виден только именам из `OPENQAREER_ENGLISH_USERNAMES` (по умолчанию никому),
 * пока не переведён весь кабинет, и только в новом кабинете: прежний не переводится.
 */
export function interfaceLanguageEnabled(config: LanguageConfig, username: string): boolean {
  return usernameListed(config.englishUsernames, username) && cabinetB640Enabled(config, username);
}

/**
 * Языки, открытые аккаунту. Названному в списке по имени — все языки кабинета (проверка до
 * выпуска), допущенному через `*` — только выпущенные.
 */
export function accountCabinetLanguages(
  config: LanguageConfig,
  username: string,
): readonly CabinetLanguage[] {
  const named = config.englishUsernames?.filter((name) => name !== CABINET_B640_EVERYONE);
  return usernameListed(named, username) ? CABINET_LANGUAGES : RELEASED_CABINET_LANGUAGES;
}

/** Язык аккаунта; `null` — выбирать ему не дано. Кто не выбирал, остаётся на русском. */
export function accountInterfaceLanguage(
  config: LanguageConfig,
  principal: Pick<AuthPrincipal, 'username' | 'interfaceLanguage'>,
): CabinetLanguage | null {
  if (!interfaceLanguageEnabled(config, principal.username)) return null;
  const chosen = principal.interfaceLanguage;
  if (!isCabinetLanguage(chosen)) return SOURCE_LANGUAGE;
  return releasedCabinetLanguage(chosen, accountCabinetLanguages(config, principal.username));
}

/** Язык письма или сообщения кандидату вне запроса; сбой чтения не мешает доставке: она уйдёт по-русски. */
export async function candidateLetterLanguage(
  deps: {
    readonly config: LanguageConfig;
    readonly authService: Pick<SessionAuth, 'getCandidateLanguage'>;
  },
  candidateId: string,
): Promise<CabinetLanguage> {
  try {
    const choice = await deps.authService.getCandidateLanguage?.(candidateId);
    return (choice && accountInterfaceLanguage(deps.config, choice)) ?? SOURCE_LANGUAGE;
  } catch {
    return SOURCE_LANGUAGE;
  }
}

function countryOf(request: FastifyRequest): string | null {
  try {
    return currentIpCountryResolver()?.(request.ip) ?? null;
  } catch {
    return null; // страна — последний признак, без неё язык всё равно определён
  }
}

/** `.app` регистрирует мимо браузера и присылает языки системы своим заголовком. */
function appLanguages(request: FastifyRequest): string | undefined {
  const value = request.headers['x-openqareer-languages'];
  return Array.isArray(value) ? value[0] : value;
}

interface RegistrationDeps {
  readonly config: LanguageConfig;
  readonly authService: Pick<SessionAuth, 'saveInterfaceLanguage'>;
}

/**
 * Язык нового аккаунта: выбор гостя, затем браузер, затем страна. Страна нигде не сохраняется.
 * Язык, на котором кабинет ещё не выпущен, заменяется английским.
 * Сбой записи регистрацию не роняет: аккаунт останется русским, выбрать язык можно в кабинете.
 */
export async function withRegisteredLanguage(
  deps: RegistrationDeps,
  request: FastifyRequest,
  principal: AuthPrincipal,
): Promise<AuthPrincipal> {
  if (!interfaceLanguageEnabled(deps.config, principal.username)) return principal;
  const preferred = chooseInterfaceLanguage(
    {
      chosen: request.cookies[LANGUAGE_COOKIE],
      acceptLanguage: appLanguages(request) ?? request.headers['accept-language'],
      country: countryOf(request),
    },
    CABINET_LANGUAGES,
  );
  const interfaceLanguage = releasedCabinetLanguage(
    preferred,
    accountCabinetLanguages(deps.config, principal.username),
  );
  try {
    await deps.authService.saveInterfaceLanguage?.(principal.userId, interfaceLanguage);
    return { ...principal, interfaceLanguage };
  } catch (error) {
    request.log.warn({ err: error }, 'interface-language-save-failed');
    return principal;
  }
}
