/**
 * B919: инструменты на других языках — те же страницы приложения, отрисованные со словарём
 * языка: те же блоки, поля и кнопки, скрипт приложения на месте.
 */
import { writeFile } from 'node:fs/promises';
import React from 'react';
import type { TranslatedLanguage } from '../shared/i18n/language';
import { createTranslator, withTranslator } from '../shared/i18n/t';
import { deferEntryScript } from '../shared/landingStats';
import { applyLanguageHead } from '../shared/siteLanguageHead';
import {
  localizedDocumentFile,
  localizedPath,
  SITE_LANGUAGES,
  SOURCE_SITE_LANGUAGE,
  type SiteLanguageCode,
} from '../shared/siteLanguages';
import { DICTIONARIES } from '../src/features/i18n/dictionaries';
import {
  relocationDescription,
  RelocationPage,
  relocationTitle,
} from '../src/features/site/RelocationPage';
import { ResumeBuilderPage } from '../src/features/site/resumeBuilder/ResumeBuilderPage';
import {
  RESUME_BUILDER_PATH,
  resumeBuilderDescription,
  resumeBuilderTitle,
} from '../src/features/site/resumeBuilder/resumeBuilderContent';
import { SalaryCalculatorPage } from '../src/features/site/SalaryCalculatorPage';
import { calcDescription, calcTitle } from '../src/features/site/salaryCalculatorData';
import type { Manifest } from 'vite';
import {
  bootstrapRoot,
  EMPTY_ROOT,
  pageAssets,
  pageHead,
  renderAt,
  withPageStyles,
} from './prerender-career-shell';

interface LocalizedTool {
  /** Русский адрес инструмента. */
  readonly path: string;
  /** Маршрут приложения, чьи стили нужны первому экрану. */
  readonly route: string;
  readonly title: () => string;
  readonly description: () => string;
  readonly page: () => React.ReactElement;
}

const TOOLS: readonly LocalizedTool[] = [
  {
    path: '/tools/salary-calculator',
    route: 'salaryCalculatorRoute',
    title: calcTitle,
    description: calcDescription,
    page: () => <SalaryCalculatorPage onNavigate={() => {}} />,
  },
  {
    path: RESUME_BUILDER_PATH,
    route: 'resumeBuilderRoute',
    title: resumeBuilderTitle,
    description: resumeBuilderDescription,
    page: () => <ResumeBuilderPage onNavigate={() => {}} />,
  },
  {
    path: '/tools/relocation',
    route: 'relocationRoute',
    title: relocationTitle,
    description: relocationDescription,
    page: () => <RelocationPage onNavigate={() => {}} />,
  },
];

/** Имя файла русского документа; у инструментов оно не повторяет адрес. */
export function russianDocumentFile(path: string): string {
  if (path === '/') return 'index.html';
  if (path === '/tools/salary-calculator') return 'salary-calculator.html';
  if (path === RESUME_BUILDER_PATH) return 'resume-builder.html';
  if (path === '/tools/relocation') return 'relocation.html';
  return `${path.slice(1).replace('/', '-')}.html`;
}

/**
 * Из шаблона убираются русские комментарии и картинки ссылок: свою картинку языка
 * ставит `applyLocalizedOgImages`.
 */
function translatedTemplate(html: string): string {
  return html
    .replace(/<!--[^]*?-->/gu, (comment) => (/[а-яё]/iu.test(comment) ? '' : comment))
    .replace(/<meta (?:property|name)="(?:og|twitter):image[^>]*>/gu, '');
}

/** Документ инструмента на языке словаря, который сейчас действует. */
function toolDocument(
  html: string,
  tool: LocalizedTool,
  code: SiteLanguageCode,
  manifest?: Manifest,
): string {
  const address = localizedPath(tool.path, code);
  const head = pageHead(translatedTemplate(html), {
    path: address,
    title: tool.title(),
    description: tool.description(),
  });
  const translatedHead = applyLanguageHead(head, { path: tool.path, code });
  return deferEntryScript(withPageStyles(translatedHead, pageAssets(manifest, tool.route))).replace(
    EMPTY_ROOT,
    bootstrapRoot(renderAt(address, tool.page())),
  );
}

export async function writeLocalizedTools(
  html: string,
  distDirectory: string,
  manifest?: Manifest,
): Promise<void> {
  for (const { code, htmlLang, translatedPaths } of SITE_LANGUAGES) {
    if (code === SOURCE_SITE_LANGUAGE) continue;
    const translated = TOOLS.filter((tool) => translatedPaths.includes(tool.path));
    if (!translated.length) continue;
    const language = htmlLang as TranslatedLanguage;
    const { messages } = await DICTIONARIES[language]();
    const translator = createTranslator(language, messages);
    for (const tool of translated) {
      const document = withTranslator(translator, () => toolDocument(html, tool, code, manifest));
      await writeFile(`${distDirectory}/${localizedDocumentFile(code, tool.path)}`, document);
    }
  }
}
