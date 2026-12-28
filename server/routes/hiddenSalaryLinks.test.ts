/** B921: при выключенных GB, ES, FR ссылок на их страницы нет и в готовых страницах. */
import { Readable } from 'node:stream';
import Fastify from 'fastify';
import { describe, expect, it } from 'vitest';
import { hideForeignSalaryLinks } from './hiddenSalaryLinks';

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
