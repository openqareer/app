/**
 * B920: шаблоны страниц вопросов на других языках. Шапка и подвал — те же, что у серверных
 * страниц, отрисованы словарём языка; сами страницы собирает маршрут из того же компонента,
 * что и русские.
 */
import { writeFile } from 'node:fs/promises';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { TranslatedLanguage } from '../shared/i18n/language';
import { createTranslator, t, withTranslator } from '../shared/i18n/t';
import { INTERVIEW_HUB_PATH } from '../shared/interviewQuestions';
import {
  brandLabel,
  chromeHomeHref,
  renderChromeFooterHtml,
  renderChromeHeaderHtml,
  renderPlanBarHtml,
} from '../shared/publicSiteChrome';
import { localizedPath, SALARY_ROOT_PATH, SITE_LANGUAGES } from '../shared/siteLanguages';
import type { SalaryLanguage } from '../shared/foreignSalary';
import { salaryTemplateFile } from '../server/routes/localizedSalaryRoutes';
import { reportTemplateFile } from '../server/routes/localizedReportRoutes';
import { REPORT_ROOT_PATH, type ReportLanguage } from '../shared/foreignReport';
import type { InterviewLanguage } from '../server/interviewBank/localized';
import { withOgImage, type LocalizedOgImageName } from '../shared/seoHead';
import { interviewTemplateFile } from '../server/routes/interviewQuestionRoutes';
import { BrandMark } from '../src/features/brand/BrandMark';
import { DICTIONARIES } from '../src/features/i18n/dictionaries';

function brand(): string {
  return (
    `<a class="ps-brand" href="${chromeHomeHref()}" aria-label="${brandLabel()}">` +
    `${renderToStaticMarkup(<BrandMark variant="lockup" size={26} />)}</a>`
  );
}

/** Из index.html уходит всё русское, что маршрут не перепишет сам. */
function translatedTemplate(html: string, htmlLang: string): string {
  return (
    html
      // Как у русской страницы: приложение здесь не запускается.
      .replace(/<script type="module"[^>]*><\/script>|<link rel="modulepreload"[^>]*>/gu, '')
      .replace(/<!--[^]*?-->/gu, (comment) => (/[а-яё]/iu.test(comment) ? '' : comment))
      .replace(/<meta (?:property|name)="(?:og|twitter):image[^>]*>/gu, '')
      .replace(/<html lang="[^"]*"/u, `<html lang="${htmlLang}"`)
      .replace(/(<meta property="og:locale" content=")[^"]*/u, `$1${htmlLang.replace('-', '_')}`)
      .replace('</head>', '<meta name="robots" content="noindex"></head>')
  );
}

/** Документ без содержимого: его подставляет маршрут на место `%%SALARY_CONTENT%%`. */
function templateDocument(
  html: string,
  code: InterviewLanguage,
  htmlLang: string,
  page: ServerPage,
): string {
  const path = localizedPath(page.path, code);
  const body =
    `<div class="ps sm-public"><a class="ps-skip" href="#main">${t('К содержимому')}</a>` +
    renderChromeHeaderHtml(brand(), 'tools', { path }) +
    '%%SALARY_CONTENT%%' +
    renderPlanBarHtml() +
    renderChromeFooterHtml(brand(), new Date().getFullYear()) +
    '</div>';
  return withOgImage(translatedTemplate(html, htmlLang), page.image(code))
    .replace('</body>', '<script src="/assets/oq-chrome-4.js" defer></script></body>')
    .replace('<div id="root"></div>', () => body);
}

interface ServerPage {
  readonly path: string;
  readonly file: (code: InterviewLanguage) => string;
  readonly image: (code: InterviewLanguage) => LocalizedOgImageName;
}

/** B920/B921: серверные разделы, которым нужна шапка и подвал на языке. */
const SERVER_PAGES: readonly ServerPage[] = [
  {
    path: INTERVIEW_HUB_PATH,
    file: interviewTemplateFile,
    image: (code) => `${code}-interview-questions`,
  },
  {
    path: SALARY_ROOT_PATH,
    file: (code) => salaryTemplateFile(code as SalaryLanguage),
    image: (code) => `${code}-home`,
  },
  {
    path: REPORT_ROOT_PATH,
    file: (code) => reportTemplateFile(code as ReportLanguage),
    image: (code) => `${code}-home`,
  },
];

export async function writeInterviewTemplates(
  html: string,
  distDirectory: string,
  styles: string,
): Promise<void> {
  for (const { code, htmlLang, translatedPaths } of SITE_LANGUAGES) {
    const pages = SERVER_PAGES.filter((page) => translatedPaths.includes(page.path));
    if (code === 'ru' || !pages.length) continue;
    const language = htmlLang as TranslatedLanguage;
    const { messages } = await DICTIONARIES[language]();
    const styled = html.replace('</head>', () => `${styles}</head>`);
    for (const page of pages) {
      const document = withTranslator(createTranslator(language, messages), () =>
        templateDocument(styled, code, htmlLang, page),
      );
      await writeFile(`${distDirectory}/${page.file(code)}`, document);
    }
  }
}
