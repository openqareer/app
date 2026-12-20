// @vitest-environment node
import { globSync, readFileSync } from 'node:fs';
import { createCompiledCatalog, getCatalogs } from '@lingui/cli/api';
import { getConfig } from '@lingui/conf';
import { describe, expect, it } from 'vitest';
import { CABINET_LANGUAGES, SOURCE_LANGUAGE } from '../../shared/i18n/language';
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
      expect(readFileSync(`shared/i18n/catalogs/${language}.ts`, 'utf8')).toBe(compiled.source);
    },
    TREE_WALK_TIMEOUT_MS,
  );
});
