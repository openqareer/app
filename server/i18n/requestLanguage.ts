import { AsyncLocalStorage } from 'node:async_hooks';
import type { I18n } from '@lingui/core';
import type { FastifyInstance, FastifyRequest } from 'fastify';
import { messages as german } from '../../shared/i18n/catalogs/de';
import { messages as english } from '../../shared/i18n/catalogs/en';
import { messages as spanish } from '../../shared/i18n/catalogs/es';
import { messages as french } from '../../shared/i18n/catalogs/fr';
import { messages as portuguese } from '../../shared/i18n/catalogs/pt-BR';
import {
  isCabinetLanguage,
  SOURCE_LANGUAGE,
  type CabinetLanguage,
} from '../../shared/i18n/language';
import { createTranslator, setTranslatorSource } from '../../shared/i18n/t';

interface LanguageContext {
  language: CabinetLanguage;
}

const translators: Readonly<Record<CabinetLanguage, I18n>> = {
  ru: createTranslator('ru'),
  en: createTranslator('en', english),
  de: createTranslator('de', german),
  es: createTranslator('es', spanish),
  'pt-BR': createTranslator('pt-BR', portuguese),
  fr: createTranslator('fr', french),
};
const current = new AsyncLocalStorage<LanguageContext>();
const contexts = new WeakMap<FastifyRequest, LanguageContext>();

/** Переводчик языка: для страниц, язык которых задаёт адрес, а не запрос. */
export function languageTranslator(language: CabinetLanguage): I18n {
  return translators[language];
}

/** Язык, на котором `t()` отвечает в этом запросе. */
export function requestLanguage(): CabinetLanguage {
  return current.getStore()?.language ?? SOURCE_LANGUAGE;
}

/** Выполняет `read` на заданном языке: для текста, который сохраняется, а не показывается. */
export function inLanguage<T>(language: CabinetLanguage, read: () => T): T {
  return current.run({ language }, read);
}

/** Язык становится известен вместе с сессией; до этого запрос русский. */
export function setRequestLanguage(request: FastifyRequest, language: CabinetLanguage): void {
  const context = contexts.get(request);
  if (context) context.language = language;
}

/** Вход, регистрация, подтверждение почты и сброс пароля: человек ещё без аккаунта или без языка в нём. */
const GUEST_AUTH_PATH = /^\/api\/v1\/auth\//u;

/**
 * B874: гость отвечает на языке своей страницы. Страница сама говорит о нём заголовком:
 * кука `oq_lang` осталась бы от прошлого выбора и заставила бы русскую форму получать английские ошибки.
 */
export function guestLanguage(request: FastifyRequest): CabinetLanguage | null {
  if (!GUEST_AUTH_PATH.test(request.url)) return null;
  const header = request.headers['x-openqareer-page-language'];
  const chosen = Array.isArray(header) ? header[0] : header;
  return isCabinetLanguage(chosen) ? chosen : null;
}

/**
 * B845: один процесс отвечает на разных языках одновременно, поэтому язык живёт в контексте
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
