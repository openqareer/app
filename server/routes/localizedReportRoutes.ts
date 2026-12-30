/**
 * B921: отчёт о рынке на других языках — `/{язык}/reports`. Данные только из готовых снимков
 * потока обновления. Страницы `noindex, follow`, без hreflang и вне карты сайта.
 */
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { FastifyInstance, FastifyReply } from 'fastify';
import {
  REPORT_LANGUAGES,
  REPORT_MARKETS,
  REPORT_ROOT_PATH,
  type ReportLanguage,
} from '../../shared/foreignReport';
import { foreignReportView, reportWaitingTexts } from '../../shared/foreignReportViews';
import { isCabinetLanguage } from '../../shared/i18n/language';
import { t, withTranslator } from '../../shared/i18n/t';
import { localizedPath, siteLanguage } from '../../shared/siteLanguages';
import { ForeignReportPage } from '../../src/features/site/ForeignReportPage';
import { Crumbs } from '../../src/features/site/SalaryPublicPages';
import { languageTranslator } from '../i18n/requestLanguage';
import { cachedCountryReport } from '../salaryMarket/countryReportCache';
import { renderLocalizedDocument } from './localizedSalaryRoutes';

/** Шаблон с шапкой и подвалом языка, собирается пререндером. */
export const reportTemplateFile = (code: ReportLanguage): string => `report-template-${code}.html`;

export interface LocalizedReportOptions {
  readonly staticRoot: string;
  /** `OPENQAREER_FOREIGN_SALARY=off` убирает и отчёты: адреса отвечают 404. */
  readonly foreignSalary?: boolean;
}

const HTML = 'text/html; charset=utf-8';

function reportDocument(template: string, code: ReportLanguage): string | undefined {
  const rows = REPORT_MARKETS.filter((market) => market.language === code).flatMap((market) => {
    const report = cachedCountryReport(market.code);
    return report ? [{ market, report }] : [];
  });
  if (rows.length < REPORT_MARKETS.filter((market) => market.language === code).length)
    return undefined;
  const view = foreignReportView(code, rows);
  return renderLocalizedDocument(template, {
    title: view.heading,
    description: view.lead,
    path: REPORT_ROOT_PATH,
    code,
    crumbs: view.crumbs,
    faqs: [],
    content: renderToStaticMarkup(React.createElement(ForeignReportPage, { view })),
  });
}

function waitingDocument(template: string, code: ReportLanguage): string {
  const { title, phrase, crumbs, path } = reportWaitingTexts(code);
  return renderLocalizedDocument(template, {
    title,
    description: phrase,
    path,
    code,
    crumbs: [],
    faqs: [],
    content: renderToStaticMarkup(
      React.createElement(
        'main',
        { className: 'sp', id: 'main' },
        React.createElement(Crumbs, { items: crumbs, label: t('Хлебные крошки') }),
        React.createElement(
          'section',
          { className: 'sp-hero' },
          React.createElement('h1', null, title),
          React.createElement('p', { className: 'sp-answer sp-callout' }, phrase),
        ),
      ),
    ),
  });
}

function gone(reply: FastifyReply, notFound: string): FastifyReply {
  return reply.code(404).header('X-Robots-Tag', 'noindex').type(HTML).send(notFound);
}

export function registerLocalizedReportRoutes(
  app: FastifyInstance,
  options: LocalizedReportOptions,
): void {
  const read = (file: string): string | undefined => {
    const path = join(options.staticRoot, file);
    return existsSync(path) ? readFileSync(path, 'utf8') : undefined;
  };
  for (const code of REPORT_LANGUAGES) {
    const htmlLang = siteLanguage(code).htmlLang;
    if (!isCabinetLanguage(htmlLang)) continue;
    const translator = languageTranslator(htmlLang);
    const template = read(reportTemplateFile(code));
    const notFound = read(`${code}/not-found.html`) ?? '';
    app.get(localizedPath(REPORT_ROOT_PATH, code), (_request, reply) => {
      if (options.foreignSalary === false) return gone(reply, notFound);
      const html = template
        ? withTranslator(translator, () => reportDocument(template, code))
        : undefined;
      if (html) return reply.type(HTML).header('Cache-Control', 'no-cache').send(html);
      reply.code(503).header('Retry-After', '120').header('X-Robots-Tag', 'noindex');
      if (!template) return reply.send();
      return reply
        .type(HTML)
        .header('Cache-Control', 'no-store')
        .send(withTranslator(translator, () => waitingDocument(template, code)));
    });
  }
}
