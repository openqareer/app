import { AsyncLocalStorage } from 'node:async_hooks';
import type { I18n } from '@lingui/core';
import type { FastifyInstance, FastifyRequest } from 'fastify';
import { messages as english } from '../../shared/i18n/catalogs/en';
import { SOURCE_LANGUAGE, type CabinetLanguage } from '../../shared/i18n/language';
import { createTranslator, setTranslatorSource } from '../../shared/i18n/t';

interface LanguageContext {
  language: CabinetLanguage;
}

const translators: Readonly<Record<CabinetLanguage, I18n>> = {
  ru: createTranslator('ru'),
  en: createTranslator('en', english),
};
const current = new AsyncLocalStorage<LanguageContext>();
const contexts = new WeakMap<FastifyRequest, LanguageContext>();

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
    if (context) current.run(context, done);
    else done();
  });
}
