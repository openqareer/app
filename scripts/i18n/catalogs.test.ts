// @vitest-environment node
import { globSync, readFileSync } from 'node:fs';
import { createCompiledCatalog, getCatalogs } from '@lingui/cli/api';
import { getConfig } from '@lingui/conf';
import { describe, expect, it } from 'vitest';
import { CABINET_LANGUAGES, SOURCE_LANGUAGE } from '../../shared/i18n/language';
import { catalogJson } from './catalogForm.mjs';
import { catalogProblems } from './catalogProblems.mjs';
import { collectMessages } from './messages.mjs';

const translated = CABINET_LANGUAGES.filter((language) => language !== SOURCE_LANGUAGE);

/** Обычно это пара секунд: читается всё дерево, разбираются файлы с `t()`. */
const TREE_WALK_TIMEOUT_MS = 60_000;

describe('B845: словари сходятся с кодом (исправить — npm run i18n:extract и перевести)', () => {
  it.each(translated)(
    '%s',
    async (language) => {
      const config = getConfig({ cwd: process.cwd() });
      const [catalog] = await getCatalogs(config);
      const entries = (await catalog.read(language)) ?? {};
      const messages = collectMessages(globSync('{src,server,shared}/**/*.{ts,tsx}'));
      expect(catalogProblems(messages, entries, language)).toEqual([]);

      const translations = Object.fromEntries(
        Object.entries(entries).map(([id, entry]) => [id, entry.translation ?? '']),
      );
      const compiled = createCompiledCatalog(language, translations, {
        strict: true,
        namespace: 'ts',
      });
      expect(compiled.errors).toEqual([]);
      // Сравнивается смысл, а не байты: после слияния веток одна строка может стоять дважды.
      const stored = readFileSync(`shared/i18n/catalogs/${language}.ts`, 'utf8');
      expect(JSON.parse(catalogJson(stored))).toEqual(JSON.parse(catalogJson(compiled.source)));
      expect(stored.split('\n').length).toBeGreaterThan(Object.keys(entries).length);
      // Номера строк менялись у всех веток сразу и делали каждое слияние конфликтом.
      expect(readFileSync(`shared/i18n/catalogs/${language}.po`, 'utf8')).not.toMatch(/^#: /mu);
    },
    TREE_WALK_TIMEOUT_MS,
  );
});

describe('B845: запасной язык новых словарей — английский', () => {
  it.each(translated.filter((language) => language !== 'en'))(
    '%s: строка без перевода берётся из английского словаря, не из русского',
    async (language) => {
      const config = getConfig({ cwd: process.cwd() });
      const [catalog] = await getCatalogs(config);
      const id = 'Сохранить условия';
      const entries = {
        ru: { [id]: { message: id, translation: id } },
        en: { [id]: { message: id, translation: 'Save preferences' } },
        [language]: { [id]: { message: id, translation: '' } },
      };
      const stub = Object.assign(Object.create(catalog), {
        readAll: async () => entries,
        readTemplate: async () => ({}),
      });
      const { messages } = await stub.getTranslations(language, {
        sourceLocale: config.sourceLocale,
        fallbackLocales: config.fallbackLocales,
      });
      expect(messages[id]).toBe('Save preferences');
    },
  );
});
