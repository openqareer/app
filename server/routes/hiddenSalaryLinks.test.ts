/** B921: при выключенных GB, ES, FR ссылок на их страницы нет и в готовых страницах. */
import { Readable } from 'node:stream';
import Fastify from 'fastify';
import { describe, expect, it, vi } from 'vitest';
import { chromeHref } from '../../shared/publicSiteChrome';
import { hideForeignReportLinks, hideForeignSalaryLinks } from './hiddenSalaryLinks';

const page =
  '<footer><a href="/es/tools/resume">CV</a><a href="/es/salaries">Salarios</a>' +
  '<a class="tool" href="/fr/salaries"><span>x</span></a>' +
  '<a href="/en/salaries/united-kingdom">UK</a><a href="/en/salaries">Salaries</a>' +
  '<a href="/de/salaries">Gehälter</a></footer>';

describe('выключенные страницы зарплат', () => {
  it('убирает ссылки из HTML, отданного строкой или потоком, остальное не трогает', async () => {
    const app = Fastify();
    hideForeignSalaryLinks(app);
    app.get('/text', (_request, reply) => reply.type('text/html').send(page));
    app.get('/stream', (_request, reply) => reply.type('text/html').send(Readable.from([page])));
    app.get('/json', () => ({ href: '/es/salaries' }));
    await app.ready();
    for (const url of ['/text', '/stream']) {
      const { body } = await app.inject({ method: 'GET', url });
      expect(body).toBe(
        '<footer><a href="/es/tools/resume">CV</a><a href="/en/salaries">Salaries</a>' +
          '<a href="/de/salaries">Gehälter</a></footer>',
      );
    }
    expect((await app.inject({ method: 'GET', url: '/json' })).json()).toEqual({
      href: '/es/salaries',
    });
    await app.close();
  });
});

describe('выключенные отчёты', () => {
  it('убирает ссылки и помечает страницу, чтобы клиент их не вернул', async () => {
    const app = Fastify();
    hideForeignReportLinks(app);
    app.get('/', (_request, reply) =>
      reply
        .type('text/html')
        .send('<head></head><a href="/de/reports">R</a><a href="/reports">ru</a>'),
    );
    const { body } = await app.inject('/');
    expect(body).toBe(
      '<head><meta name="oq-reports-off" content="1"></head><a href="/reports">ru</a>',
    );
    await app.close();
  });

  it('помеченная страница не строит ссылку на отчёты', () => {
    vi.stubGlobal('document', { querySelector: () => ({}) });
    expect(chromeHref('/reports', 'de')).toBeNull();
    expect(chromeHref('/reports', 'ru')).toBe('/reports');
    vi.unstubAllGlobals();
    expect(chromeHref('/reports', 'de')).toBe('/de/reports');
  });
});
