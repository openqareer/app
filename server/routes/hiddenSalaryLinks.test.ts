/** B921: при выключенных GB, ES, FR ссылок на их страницы нет и в готовых страницах. */
import { Readable } from 'node:stream';
import Fastify from 'fastify';
import { describe, expect, it, vi } from 'vitest';
import { chromeHref } from '../../shared/publicSiteChrome';
import { hideForeignLinks } from './hiddenSalaryLinks';

const page =
  '<footer><a href="/es/tools/resume">CV</a><a href="/es/salaries">Salarios</a>' +
  '<a class="tool" href="/fr/salaries"><span>x</span></a>' +
  '<a href="/en/salaries/united-kingdom">UK</a><a href="/en/salaries">Salaries</a>' +
  '<a href="/de/salaries">Gehälter</a></footer>';

const MARK = '<meta name="oq-foreign-off" content="1">';

describe('выключатель OPENQAREER_FOREIGN_SALARY=off', () => {
  it('убирает ссылки на зарплаты и отчёты из HTML строкой и потоком, русское не трогает', async () => {
    const app = Fastify();
    hideForeignLinks(app);
    const html = `<head></head>${page}<a href="/de/reports">R</a><a href="/reports">ru</a>`;
    app.get('/text', (_request, reply) => reply.type('text/html').send(html));
    app.get('/stream', (_request, reply) => reply.type('text/html').send(Readable.from([html])));
    app.get('/json', () => ({ href: '/es/salaries' }));
    await app.ready();
    for (const url of ['/text', '/stream']) {
      const { body } = await app.inject({ method: 'GET', url });
      expect(body).toBe(
        `<head>${MARK}</head><footer><a href="/es/tools/resume">CV</a>` +
          '<a href="/en/salaries">Salaries</a><a href="/de/salaries">Gehälter</a></footer>' +
          '<a href="/reports">ru</a>',
      );
    }
    expect((await app.inject({ method: 'GET', url: '/json' })).json()).toEqual({
      href: '/es/salaries',
    });
    await app.close();
  });

  it('помеченная страница не строит эти ссылки после отрисовки', () => {
    vi.stubGlobal('document', { querySelector: () => ({}) });
    expect(chromeHref('/reports', 'de')).toBeNull();
    expect(chromeHref('/salaries', 'es')).toBeNull();
    expect(chromeHref('/salaries', 'de')).toBe('/de/salaries');
    expect(chromeHref('/reports', 'ru')).toBe('/reports');
    vi.unstubAllGlobals();
    expect(chromeHref('/reports', 'de')).toBe('/de/reports');
  });
});
