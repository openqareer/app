import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { FastifyInstance, FastifyRequest } from 'fastify';
import { SITE_ORIGIN } from '../../shared/siteOrigin';
import { isCabinetLanguage } from '../../shared/i18n/language';
import { t, withTranslator } from '../../shared/i18n/t';
import {
  assertInterviewBankPresent,
  localizedInterviewProfessions,
  type InterviewLanguage,
} from '../interviewBank/localized';
import { pointSwitcherAtPairs } from '../../shared/publicSiteChrome';
import { applyLanguageHead } from '../../shared/siteLanguageHead';
import {
  localizedPath,
  SITE_LANGUAGES,
  siteLanguage,
  SOURCE_SITE_LANGUAGE,
  type SiteLanguageCode,
} from '../../shared/siteLanguages';
import { languageTranslator } from '../i18n/requestLanguage';
import {
  interviewEvidence,
  INTERVIEW_HUB_PATH,
  interviewProfession,
  interviewProfessionIndexable,
  interviewProfessionPath,
  interviewProfessionPublished,
  openInterviewQuestions,
  publishedInterviewProfessions,
  type InterviewProfession,
} from '../../shared/interviewQuestions';
import type { SalaryMarketIndexEntry } from '../../shared/salaryMarketSnapshot';
import {
  interviewHubDescription,
  interviewHubFaq,
  interviewHubTitle,
  InterviewHubPage,
  InterviewProfessionPage,
  interviewProfessionDescription,
  interviewProfessionTitle,
  type InterviewHubEntry,
} from '../../src/features/site/InterviewQuestionsPage';
import { SALARY_MARKET_TEMPLATE } from '../../src/features/site/SalaryMarketPage';
import { escapeHtml } from '../vacancies/catalogHtml';
import { withOgImage } from '../../shared/seoHead';
import { loadPublicSalaryIndex } from './salaryMarketRoutes';

export const INTERVIEW_QUIZ_SCRIPT = '/assets/oq-interview-3.js';

interface InterviewRouteOptions {
  readonly staticRoot: string;
  readonly databasePath: string;
  readonly readIndex?: () => readonly SalaryMarketIndexEntry[];
  /** True when the request carries a live session; locked answers render only then. */
  readonly signedIn?: (request: FastifyRequest) => boolean | Promise<boolean>;
}

/** Шаблон страницы языка из сборки: та же шапка и подвал, отрисованные его словарём. */
export const interviewTemplateFile = (code: InterviewLanguage): string =>
  `interview-template-${code}.html`;

interface DocumentMeta {
  readonly title: string;
  readonly description: string;
  readonly canonical: string;
  readonly indexable: boolean;
  readonly structured: Record<string, unknown>[];
  /** Язык страницы; по умолчанию русский. */
  readonly code?: SiteLanguageCode;
  /** Есть пары на других языках: только у раздела, страницы профессий в поиск не отдаются. */
  readonly paired?: boolean;
}

/** Live catalog counts by role slug; the page stays up when the prepared index is missing. */
function hubEntries(readIndex: () => readonly SalaryMarketIndexEntry[]): InterviewHubEntry[] {
  let counts = new Map<string, number>();
  try {
    counts = new Map(readIndex().map((row) => [row.role, row.sampleSize]));
  } catch {
    /* Counts are optional; the bank itself does not depend on the index. */
  }
  return publishedInterviewProfessions()
    .map((profession) => ({
      profession,
      vacancies: counts.get(profession.slug) ?? interviewEvidence(profession.slug)?.vacancies ?? 0,
      hasSalaryPage: counts.has(profession.slug),
    }))
    .sort((a, b) => b.vacancies - a.vacancies);
}

const pageUrl = (path: string, code: SiteLanguageCode): string =>
  `${SITE_ORIGIN}${localizedPath(path, code)}`;

function breadcrumbs(
  code: SiteLanguageCode,
  profession?: InterviewProfession,
): Record<string, unknown> {
  const items = [
    { name: t('Главная'), item: pageUrl('/', code) },
    { name: t('Вопросы на собеседовании'), item: pageUrl(INTERVIEW_HUB_PATH, code) },
    ...(profession
      ? [
          {
            name: profession.label,
            item: pageUrl(interviewProfessionPath(profession.slug), code),
          },
        ]
      : []),
  ];
  return {
    '@type': 'BreadcrumbList',
    itemListElement: items.map((row, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      ...row,
    })),
  };
}

function faqPage(rows: readonly { question: string; answer: string }[]): Record<string, unknown> {
  return {
    '@type': 'FAQPage',
    mainEntity: rows.map((row) => ({
      '@type': 'Question',
      name: row.question,
      acceptedAnswer: { '@type': 'Answer', text: row.answer },
    })),
  };
}

/** FAQPage only from questions printed in full on the page; locked ones never enter it. */
export function professionStructuredData(
  profession: InterviewProfession,
  code: SiteLanguageCode = SOURCE_SITE_LANGUAGE,
): Record<string, unknown>[] {
  return [
    breadcrumbs(code, profession),
    faqPage(
      openInterviewQuestions(profession).map((row) => ({
        question: row.question,
        answer: row.strong,
      })),
    ),
  ];
}

function hubStructuredData(
  entries: readonly InterviewHubEntry[],
  code: SiteLanguageCode,
): Record<string, unknown>[] {
  return [
    breadcrumbs(code),
    {
      '@type': 'CollectionPage',
      name: t('Вопросы на собеседовании по профессиям'),
      inLanguage: code === 'ru' ? 'ru-RU' : siteLanguage(code).htmlLang,
      url: pageUrl(INTERVIEW_HUB_PATH, code),
      mainEntity: {
        '@type': 'ItemList',
        numberOfItems: entries.length,
        itemListElement: entries.map((row, index) => ({
          '@type': 'ListItem',
          position: index + 1,
          url: pageUrl(interviewProfessionPath(row.profession.slug), code),
        })),
      },
    },
    faqPage(interviewHubFaq()),
  ];
}

/** Заголовок, описание, canonical и теги ссылки из шаблона заменяются своими. */
function withPageMeta(html: string, title: string, description: string, canonical: string): string {
  return html
    .replace(/<title>[^<]*<\/title>/u, () => `<title>${title}</title>`)
    .replace(
      /<meta name="description" content="[^"]*">/u,
      () => `<meta name="description" content="${description}">`,
    )
    .replace(
      /<link rel="canonical" href="[^"]*">/u,
      () => `<link rel="canonical" href="${canonical}">`,
    )
    .replace(/<meta name="robots"[^>]*>/gu, '')
    .replace(
      /<meta property="og:url" content="[^"]*">/u,
      () => `<meta property="og:url" content="${canonical}">`,
    )
    .replace(
      /(<meta (?:property|name)="(?:og|twitter):title" content=")[^"]*/gu,
      (_m, prefix: string) => `${prefix}${title}`,
    )
    .replace(
      /(<meta (?:property|name)="(?:og|twitter):description" content=")[^"]*/gu,
      (_m, prefix: string) => `${prefix}${description}`,
    );
}

export function renderInterviewDocument(
  template: string,
  meta: DocumentMeta,
  content: string,
): string {
  const code = meta.code ?? SOURCE_SITE_LANGUAGE;
  const title = escapeHtml(meta.title);
  const description = escapeHtml(meta.description);
  const structured = JSON.stringify({
    '@context': 'https://schema.org',
    '@graph': meta.structured,
  }).replace(/</gu, '\\u003c');
  const robots = meta.indexable || code === 'ru' ? 'index, follow' : 'noindex, follow';
  const pictured = withOgImage(
    template,
    code === 'ru' ? 'interview-questions' : `${code}-interview-questions`,
    t('OpenQareer: вопросы на собеседовании с разбором ответов'),
  );
  const filled = withPageMeta(pictured, title, description, meta.canonical)
    .replace(
      '</head>',
      () =>
        `<meta name="robots" content="${robots}"><script type="application/ld+json">${structured}</script></head>`,
    )
    .replace('%%SALARY_CONTENT%%', () => content)
    .replace(
      '</body>',
      () => `<script type="module" src="${INTERVIEW_QUIZ_SCRIPT}"></script></body>`,
    );
  if (!meta.paired) return filled;
  return pointSwitcherAtPairs(applyLanguageHead(filled, { path: INTERVIEW_HUB_PATH, code }));
}

export function renderInterviewHub(
  template: string,
  entries: readonly InterviewHubEntry[],
  code: SiteLanguageCode = SOURCE_SITE_LANGUAGE,
): string {
  return renderInterviewDocument(
    template,
    {
      title: interviewHubTitle(),
      description: interviewHubDescription(),
      canonical: pageUrl(INTERVIEW_HUB_PATH, code),
      indexable:
        code !== 'ru' || entries.some((row) => interviewProfessionIndexable(row.profession)),
      structured: hubStructuredData(entries, code),
      code,
      paired: true,
    },
    renderToStaticMarkup(React.createElement(InterviewHubPage, { entries })),
  );
}

export function renderInterviewProfession(
  template: string,
  profession: InterviewProfession,
  entries: readonly InterviewHubEntry[],
  unlocked = false,
  code: SiteLanguageCode = SOURCE_SITE_LANGUAGE,
): string {
  const own = entries.find((row) => row.profession.slug === profession.slug);
  const related = entries.filter((row) => row.profession.slug !== profession.slug).slice(0, 7);
  return renderInterviewDocument(
    template,
    {
      title: interviewProfessionTitle(profession),
      description: interviewProfessionDescription(profession),
      canonical: pageUrl(interviewProfessionPath(profession.slug), code),
      // Перевод в поиск не отдаётся: банк на этом языке человек ещё не читал (B920).
      indexable: code === 'ru' && interviewProfessionIndexable(profession),
      structured: professionStructuredData(profession, code),
      code,
    },
    renderToStaticMarkup(
      React.createElement(InterviewProfessionPage, {
        profession,
        vacancies: own?.vacancies ?? 0,
        hasSalaryPage: own?.hasSalaryPage ?? false,
        related,
        unlocked,
      }),
    ),
  );
}

/** Профессии языка в том же порядке, что на русской: по числу вакансий; сами числа не печатаются. */
function localizedEntries(
  code: InterviewLanguage,
  source: readonly InterviewHubEntry[],
): InterviewHubEntry[] {
  const translated = new Map(localizedInterviewProfessions(code).map((row) => [row.slug, row]));
  return source.flatMap((entry) => {
    const profession = translated.get(entry.profession.slug);
    return profession ? [{ profession, vacancies: 0, hasSalaryPage: false }] : [];
  });
}

const HTML = 'text/html; charset=utf-8';

function registerLocalizedInterviewRoutes(
  app: FastifyInstance,
  options: InterviewRouteOptions,
  readIndex: () => readonly SalaryMarketIndexEntry[],
  code: InterviewLanguage,
): void {
  const read = (file: string): string | undefined => {
    const path = join(options.staticRoot, file);
    return existsSync(path) ? readFileSync(path, 'utf8') : undefined;
  };
  const language = siteLanguage(code).htmlLang;
  if (!isCabinetLanguage(language)) return;
  const translator = languageTranslator(language);
  const template = read(interviewTemplateFile(code));
  const notFound = read(`${code}/not-found.html`);
  const hub = localizedPath(INTERVIEW_HUB_PATH, code);
  app.get(hub, (_request, reply) => {
    if (!template) return reply.code(503).header('X-Robots-Tag', 'noindex').send();
    const entries = localizedEntries(code, hubEntries(readIndex));
    return reply
      .type(HTML)
      .header('Cache-Control', 'no-cache')
      .send(withTranslator(translator, () => renderInterviewHub(template, entries, code)));
  });
  app.get<{ Params: { profession: string } }>(`${hub}/:profession`, async (request, reply) => {
    const entries = localizedEntries(code, hubEntries(readIndex));
    const profession = entries.find(
      (row) => row.profession.slug === request.params.profession,
    )?.profession;
    if (!profession)
      return reply
        .code(404)
        .header('X-Robots-Tag', 'noindex')
        .type(HTML)
        .send(notFound ?? '');
    if (!template) return reply.code(503).header('X-Robots-Tag', 'noindex').send();
    const unlocked = (await options.signedIn?.(request)) ?? false;
    return reply
      .type(HTML)
      .header('Cache-Control', unlocked ? 'private, no-cache' : 'no-cache')
      .send(
        withTranslator(translator, () =>
          renderInterviewProfession(template, profession, entries, unlocked, code),
        ),
      );
  });
}

/** Язык публичной страницы задаёт адрес, а не кабинет вошедшего. */
function inSource<T>(render: () => T): T {
  return withTranslator(languageTranslator('ru'), render);
}

export function registerInterviewQuestionRoutes(
  app: FastifyInstance,
  options: InterviewRouteOptions,
): void {
  const templatePath = join(options.staticRoot, SALARY_MARKET_TEMPLATE);
  // Build artifact with the public header and footer, read once per release.
  const template = existsSync(templatePath) ? readFileSync(templatePath, 'utf8') : undefined;
  const readIndex = options.readIndex ?? (() => loadPublicSalaryIndex(options.databasePath));
  const unavailable = 'Страница временно недоступна';
  assertInterviewBankPresent();
  for (const { code, translatedPaths } of SITE_LANGUAGES) {
    if (code !== 'ru' && translatedPaths.includes(INTERVIEW_HUB_PATH))
      registerLocalizedInterviewRoutes(app, options, readIndex, code);
  }
  app.get(INTERVIEW_HUB_PATH, (_request, reply) => {
    if (!template) return reply.code(503).header('X-Robots-Tag', 'noindex').send(unavailable);
    return reply
      .type('text/html; charset=utf-8')
      .header('Cache-Control', 'no-cache')
      .send(inSource(() => renderInterviewHub(template, hubEntries(readIndex))));
  });
  app.get<{ Params: { profession: string } }>(
    `${INTERVIEW_HUB_PATH}/:profession`,
    async (request, reply) => {
      const profession = interviewProfession(request.params.profession);
      if (!profession || !interviewProfessionPublished(profession))
        return reply.code(404).header('X-Robots-Tag', 'noindex').send('Профессия не найдена');
      if (!template) return reply.code(503).header('X-Robots-Tag', 'noindex').send(unavailable);
      const unlocked = (await options.signedIn?.(request)) ?? false;
      return reply
        .type('text/html; charset=utf-8')
        .header('Cache-Control', unlocked ? 'private, no-cache' : 'no-cache')
        .send(
          inSource(() =>
            renderInterviewProfession(template, profession, hubEntries(readIndex), unlocked),
          ),
        );
    },
  );
}
