import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import Fastify from 'fastify';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { writeInterviewTemplates } from '../../scripts/prerender-interview-templates';
import { authHrefFor } from '../../shared/authLanguagePath';
import { publishedInterviewProfessions } from '../../shared/interviewQuestions';
import type { InterviewLanguage } from '../../shared/interviewQuestions/localized';
import { siteLanguage } from '../../shared/siteLanguages';
import { SALARY_MARKET_TEMPLATE } from '../../src/features/site/SalaryMarketPage';
import { registerRequestLanguage, setRequestLanguage } from '../i18n/requestLanguage';
import { registerInterviewQuestionRoutes } from './interviewQuestionRoutes';

const LANGUAGES: readonly InterviewLanguage[] = ['en', 'de', 'es', 'fr', 'pt-br'];
const HUB = '/tools/interview-questions';
const SITE = 'https://openqareer.com';

/** Названия языков на них самих и адрес русской пары в `hreflang` — единственное русское. */
function withoutLanguageSwitch(html: string): string {
  return html
    .replace(/<details class="ps-lang[^]*?<\/details>/gu, '')
    .replace(/<link rel="alternate" hreflang="[^"]*"[^>]*>/gu, '');
}

/** Внутренние ссылки, которые уводят с языка страницы на русский адрес. */
function russianLinks(html: string, code: InterviewLanguage): string[] {
  const allowed = [
    `/${code}`,
    '/en/legal/',
    '/assets/',
    '/favicon',
    '/downloads/',
    '/app',
    '/admin',
  ];
  const auth = ['/signup', '/login'].map((path) => authHrefFor(path, code));
  return [...withoutLanguageSwitch(html).matchAll(/<a [^>]*?href="([^"]*)"/gu)]
    .map((match) => match[1]!.replaceAll('&amp;', '&'))
    .filter((href) => href.startsWith('/'))
    .filter((href) => !allowed.some((start) => href.startsWith(start)))
    .filter((href) => !auth.some((start) => href.startsWith(start)));
}

describe('B920: interview questions in the site languages', () => {
  const dir = mkdtempSync(join(tmpdir(), 'interview-languages-'));
  const app = Fastify();
  const get = async (url: string) => app.inject(url);

  beforeAll(async () => {
    const index = readFileSync('index.html', 'utf8');
    await writeInterviewTemplates(index, dir, '');
    writeFileSync(
      join(dir, SALARY_MARKET_TEMPLATE),
      index.replace('<div id="root"></div>', '%%SALARY_CONTENT%%'),
    );
    registerInterviewQuestionRoutes(app, {
      staticRoot: dir,
      databasePath: join(dir, 'missing.sqlite'),
      readIndex: () => [],
    });
    await app.ready();
  });
  afterAll(async () => {
    await app.close();
    rmSync(dir, { recursive: true, force: true });
  });

  it.each(LANGUAGES)('%s: the hub and every profession stay inside the language', async (code) => {
    const slugs = publishedInterviewProfessions().map((profession) => profession.slug);
    for (const path of [HUB, ...slugs.map((slug) => `${HUB}/${slug}`)]) {
      const url = `/${code}${path}`;
      const response = await get(url);
      expect(response.statusCode, url).toBe(200);
      const own = withoutLanguageSwitch(response.body);
      expect(own.match(/.{0,60}[\u0400-\u04FF].{0,60}/u)?.[0], url).toBeUndefined();
      expect(own, url).not.toMatch(/hh\.ru/iu);
      expect(russianLinks(response.body, code), url).toEqual([]);
      expect(response.body, url).toContain(`<html lang="${siteLanguage(code).htmlLang}"`);
      expect(response.body, url).toContain(`<link rel="canonical" href="${SITE}${url}">`);
      expect(response.body, url).toContain(`/og/${code}-interview-questions-`);
    }
  });

  it.each(LANGUAGES)('%s: only the hub is offered to search engines', async (code) => {
    const hub = await get(`/${code}${HUB}`);
    expect(hub.body).toContain('content="index, follow"');
    for (const [hreflang, path] of [
      ['ru', HUB],
      ['x-default', `/en${HUB}`],
      [siteLanguage(code).htmlLang, `/${code}${HUB}`],
    ])
      expect(hub.body).toContain(`hreflang="${hreflang}" href="${SITE}${path}"`);
    const profession = await get(`/${code}${HUB}/accountant`);
    expect(profession.body).toContain('content="noindex, follow"');
    expect(profession.body).not.toContain('rel="alternate"');
    expect((await get(`/${code}${HUB}/astronaut`)).statusCode).toBe(404);
  });

  it.each([HUB, `${HUB}/accountant`])(
    '%s: an English account gets the same Russian page as a guest',
    async (url) => {
      const signed = Fastify();
      registerRequestLanguage(signed);
      registerInterviewQuestionRoutes(signed, {
        staticRoot: dir,
        databasePath: join(dir, 'missing.sqlite'),
        readIndex: () => [],
        signedIn: async () => true,
      });
      // Язык аккаунта становится известен при разборе сессии, до отрисовки страницы.
      signed.addHook('preHandler', async (request) => {
        if (request.headers['x-test-english']) setRequestLanguage(request, 'en');
      });
      const guest = await signed.inject(url);
      const english = await signed.inject({ url, headers: { 'x-test-english': '1' } });
      expect(guest.statusCode).toBe(200);
      expect(english.body).toBe(guest.body);
      await signed.close();
    },
  );

  it('pairs the Russian hub with every language', async () => {
    const russian = readFileSync('index.html', 'utf8').replace(
      '<div id="root"></div>',
      '%%SALARY_CONTENT%%',
    );
    const { renderInterviewHub } = await import('./interviewQuestionRoutes');
    const html = renderInterviewHub(russian, []);
    for (const code of LANGUAGES) expect(html).toContain(`href="${SITE}/${code}${HUB}"`);
  });
});
