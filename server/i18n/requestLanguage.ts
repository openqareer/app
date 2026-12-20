import { AsyncLocalStorage } from 'node:async_hooks';
import type { FastifyInstance, FastifyRequest } from 'fastify';
import { messages as english } from '../../shared/i18n/catalogs/en';
import {
  isInterfaceLanguage,
  SOURCE_LANGUAGE,
  type InterfaceLanguage,
} from '../../shared/i18n/language';
import { createTranslator, setTranslatorSource } from '../../shared/i18n/t';

interface LanguageContext {
  language: InterfaceLanguage;
}

const translators = { ru: createTranslator('ru'), en: createTranslator('en', english) } as const;
const current = new AsyncLocalStorage<LanguageContext>();
const contexts = new WeakMap<FastifyRequest, LanguageContext>();

/** Язык, на котором `t()` отвечает в этом запросе. */
export function requestLanguage(): InterfaceLanguage {
  return current.getStore()?.language ?? SOURCE_LANGUAGE;
}

/** Язык становится известен вместе с сессией; до этого запрос русский. */
export function setRequestLanguage(request: FastifyRequest, language: InterfaceLanguage): void {
  const context = contexts.get(request);
  if (context) context.language = language;
}

/** Вход, регистрация, подтверждение почты и сброс пароля: человек ещё без аккаунта или без языка в нём. */
const GUEST_AUTH_PATH = /^\/api\/v1\/auth\//u;

/**
 * B874: гость отвечает на языке своей страницы. Страница сама говорит о нём заголовком:
 * кука `oq_lang` осталась бы от прошлого выбора и заставила бы русскую форму получать английские ошибки.
 */
export function guestLanguage(request: FastifyRequest): InterfaceLanguage | null {
  if (!GUEST_AUTH_PATH.test(request.url)) return null;
  const header = request.headers['x-openqareer-page-language'];
  const chosen = Array.isArray(header) ? header[0] : header;
  return isInterfaceLanguage(chosen) ? chosen : null;
}

/**
 * B845: один процесс отвечает на двух языках одновременно, поэтому язык живёт в контексте
 * запроса, а не в модуле. Второй вход — после чтения тела: разбор тела продолжается из событий
 * сокета и может потерять контекст, открытый в `onRequest`.
 */
export function registerRequestLanguage(app: FastifyInstance): void {
  setTranslatorSource(() => translators[requestLanguage()]);
  app.addHook('onRequest', (request, _reply, done) => {
    const context: LanguageContext = { language: SOURCE_LANGUAGE };
    contexts.set(request, context);
    current.run(context, done);
  });
  app.addHook('preValidation', (request, _reply, done) => {
    const context = contexts.get(request);
    if (!context) return done();
    const guest = guestLanguage(request);
    if (guest) context.language = guest;
    current.run(context, done);
  });
}
