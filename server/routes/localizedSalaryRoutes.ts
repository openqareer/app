/**
 * B921: зарплаты на других языках. Данные только из готовых выборок потока обновления
 * (страна, профессии США): веб-запрос базу не обходит. Все страницы `noindex, follow`, без
 * hreflang и вне карты сайта (замер 29.12).
 */
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { FastifyInstance, FastifyReply } from 'fastify';
import {
  FOREIGN_SALARY_MARKETS,
  SALARY_LANGUAGES,
  marketsOfLanguage,
  type ForeignSalaryMarket,
  type SalaryLanguage,
} from '../../shared/foreignSalary';
import {
  foreignCountryView,
  foreignHubView,
  foreignRoleView,
  foreignWaitingTexts,
} from '../../shared/foreignSalaryViews';
import type { PageLink, SalaryFaq } from '../../shared/salaryPublicPages';
import { faqStructuredData } from '../../shared/salaryPublicPages';
import { isCabinetLanguage } from '../../shared/i18n/language';
import { withTranslator } from '../../shared/i18n/t';
import { interviewProfession } from '../../shared/interviewQuestions';
import { localizedPath, siteLanguage, type SiteLanguageCode } from '../../shared/siteLanguages';
import { SITE_ORIGIN } from '../../shared/siteOrigin';
import { SalaryForeignHub, SalaryForeignRole } from '../../src/features/site/SalaryForeignPages';
import { Crumbs, SalaryPoolCountryPage } from '../../src/features/site/SalaryPublicPages';
import { localizedInterviewProfessions } from '../interviewBank/localized';
import { languageTranslator } from '../i18n/requestLanguage';
import { cachedCountryCatalog } from '../salaryMarket/countryCatalogCache';
import { cachedUsRoles } from '../salaryMarket/countryRoles';
import { foreignCatalogCodes } from '../salaryMarket/countryCatalog';
import { escapeHtml } from '../vacancies/catalogHtml';
import { fitDescription } from './salaryMarketRoutes';

/** Шаблон с шапкой и подвалом языка, собирается пререндером. */
export const salaryTemplateFile = (code: SalaryLanguage): string => `salary-template-${code}.html`;

export interface LocalizedSalaryOptions {
  readonly staticRoot: string;
  /** `false` убирает страницы GB, ES, FR: они отвечают 404. */
  readonly foreignSalary?: boolean;
}

interface LocalizedDocument {
  readonly title: string;
  readonly description: string;
  readonly path: string;
  readonly code: SiteLanguageCode;
  readonly crumbs: readonly PageLink[];
  readonly faqs: readonly SalaryFaq[];
  readonly content: string;
}

export function renderLocalizedDocument(template: string, page: LocalizedDocument): string {
  const canonical = `${SITE_ORIGIN}${localizedPath(page.path, page.code)}`;
  const title = escapeHtml(`${page.title} | OpenQareer`);
  const description = escapeHtml(page.description);
  const graph = [
    {
      '@type': 'BreadcrumbList',
      itemListElement: page.crumbs.map((crumb, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        name: crumb.label,
        item: crumb.href ? `${SITE_ORIGIN}${crumb.href}` : canonical,
      })),
    },
    ...(page.faqs.length ? [faqStructuredData(page.faqs)] : []),
  ];
  const structured = JSON.stringify({
    '@context': 'https://schema.org',
    '@graph': graph,
  }).replace(/</gu, '\\u003c');
  return template
    .replace(/<title>[^<]*<\/title>/u, () => `<title>${title}</title>`)
    .replace(
      /<meta name="description" content="[^"]*">/u,
      () => `<meta name="description" content="${description}">`,
    )
    .replace(/<link rel="canonical" href="[^"]*">/u, '')
    .replace(/<meta name="robots"[^>]*>/gu, '')
    .replace(
      /<meta property="og:url" content="[^"]*">/u,
      () => `<meta property="og:url" content="${canonical}">`,
    )
    .replace(
      /(<meta (?:property|name)="(?:og|twitter):title" content=")[^"]*/gu,
      (_match, prefix: string) => `${prefix}${title}`,
    )
    .replace(
      /(<meta (?:property|name)="(?:og|twitter):description" content=")[^"]*/gu,
      (_match, prefix: string) => `${prefix}${description}`,
    )
    .replace(
      '</head>',
      () =>
        `<link rel="canonical" href="${canonical}"><meta name="robots" content="noindex, follow">` +
        `<script type="application/ld+json">${structured}</script></head>`,
    )
    .replace('%%SALARY_CONTENT%%', () => page.content);
}

const HTML = 'text/html; charset=utf-8';

function sendHtml(reply: FastifyReply, html: string): FastifyReply {
  return reply.type(HTML).header('Cache-Control', 'no-cache').send(html);
}

/** Выборка ещё не пришла из потока: временный ответ вместо обхода базы в запросе. */
function notReady(reply: FastifyReply, page = ''): FastifyReply {
  reply.code(503).header('Retry-After', '120').header('X-Robots-Tag', 'noindex');
  return page ? reply.type(HTML).header('Cache-Control', 'no-store').send(page) : reply.send();
}

/** Страница языка с шапкой и подвалом вместо пустого экрана. */
function waitingDocument(template: string, code: SalaryLanguage): string {
  const { title, phrase, crumbs, crumbsLabel } = foreignWaitingTexts(code);
  return renderLocalizedDocument(template, {
    title,
    description: phrase,
    path: '/salaries',
    code,
    crumbs: [],
    faqs: [],
    content: renderToStaticMarkup(
      React.createElement(
        'main',
        { className: 'sp', id: 'main' },
        React.createElement(Crumbs, { items: crumbs, label: crumbsLabel }),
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

function countryDocument(template: string, market: ForeignSalaryMarket): string | undefined {
  const catalog = cachedCountryCatalog(market.code);
  if (!catalog) return undefined;
  const view = foreignCountryView(market, catalog);
  return renderLocalizedDocument(template, {
    title: view.texts.heading,
    description: fitDescription(view.answer),
    path: marketPath(market),
    code: market.language,
    crumbs: view.texts.crumbs,
    faqs: view.faqs,
    content: renderToStaticMarkup(React.createElement(SalaryPoolCountryPage, { view })),
  });
}

/** У en страна живёт под хабом, у остальных страна и есть раздел. */
const marketPath = (market: ForeignSalaryMarket): string =>
  market.language === 'en' ? `/salaries/${market.slug}` : '/salaries';

function hubDocument(
  template: string,
  shown: (market: ForeignSalaryMarket) => boolean,
): string | undefined {
  const roles = cachedUsRoles();
  if (!roles) return undefined;
  const view = foreignHubView('en', cachedCountryCatalog, roles, shown);
  return renderLocalizedDocument(template, {
    title: view.heading,
    description: view.intro,
    path: '/salaries',
    code: 'en',
    crumbs: view.crumbs,
    faqs: [],
    content: renderToStaticMarkup(React.createElement(SalaryForeignHub, { view })),
  });
}

/** `null` — такой профессии выше порога нет: 404, а не ошибка. */
function roleDocument(template: string, slug: string): string | null | undefined {
  const roles = cachedUsRoles();
  if (!roles) return undefined;
  const role = roles.find((row) => row.role === slug);
  if (!role) return null;
  const interview = localizedInterviewProfessions('en').some((row) => row.slug === role.role);
  const view = foreignRoleView(role, interview && interviewProfession(role.role) !== undefined);
  return renderLocalizedDocument(template, {
    title: view.heading,
    description: fitDescription(view.answer),
    path: `/salaries/${role.role}`,
    code: 'en',
    crumbs: view.crumbs,
    faqs: view.faqs,
    content: renderToStaticMarkup(React.createElement(SalaryForeignRole, { view })),
  });
}

export function registerLocalizedSalaryRoutes(
  app: FastifyInstance,
  options: LocalizedSalaryOptions,
): void {
  const shown = (market: ForeignSalaryMarket): boolean =>
    options.foreignSalary !== false || !foreignCatalogCodes().includes(market.code);
  const read = (file: string): string | undefined => {
    const path = join(options.staticRoot, file);
    return existsSync(path) ? readFileSync(path, 'utf8') : undefined;
  };
  for (const code of SALARY_LANGUAGES) {
    const htmlLang = siteLanguage(code).htmlLang;
    if (!isCabinetLanguage(htmlLang)) continue;
    const translator = languageTranslator(htmlLang);
    const template = read(salaryTemplateFile(code));
    const notFound = read(`${code}/not-found.html`) ?? '';
    const root = localizedPath('/salaries', code);
    const gone = (reply: FastifyReply) =>
      reply.code(404).header('X-Robots-Tag', 'noindex').type(HTML).send(notFound);
    const send = (reply: FastifyReply, render: (file: string) => string | null | undefined) => {
      if (!template) return notReady(reply);
      const html = withTranslator(translator, () => render(template));
      if (html === undefined)
        return notReady(
          reply,
          withTranslator(translator, () => waitingDocument(template, code)),
        );
      if (html === null) return gone(reply);
      return sendHtml(reply, html);
    };
    if (code !== 'en') {
      const market = marketsOfLanguage(code)[0]!;
      app.get(root, (_request, reply) =>
        shown(market) ? send(reply, (file) => countryDocument(file, market)) : gone(reply),
      );
      continue;
    }
    app.get(root, (_request, reply) => send(reply, (file) => hubDocument(file, shown)));
    app.get<{ Params: { page: string } }>(`${root}/:page`, (request, reply) => {
      const slug = request.params.page;
      const market = FOREIGN_SALARY_MARKETS.find(
        (item) => item.language === 'en' && item.slug === slug,
      );
      if (market && !shown(market)) return gone(reply);
      return send(reply, (file) =>
        market ? countryDocument(file, market) : roleDocument(file, slug),
      );
    });
  }
}
