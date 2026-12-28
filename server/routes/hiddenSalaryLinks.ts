/**
 * B921: подвал и плитки готовых страниц собраны заранее и ссылаются на зарплаты GB, ES, FR.
 * При выключателе `OPENQAREER_FOREIGN_SALARY=off` эти ссылки убираются при отдаче.
 */
import { text } from 'node:stream/consumers';
import type { FastifyInstance } from 'fastify';

const HIDDEN_LINK =
  /<a\b[^>]*href="\/(?:es\/salaries|fr\/salaries|en\/salaries\/united-kingdom)"[^>]*>.*?<\/a>/gsu;

export function hideForeignSalaryLinks(app: FastifyInstance): void {
  app.addHook('onSend', async (_request, reply, payload) => {
    if (!String(reply.getHeader('content-type') ?? '').startsWith('text/html')) return payload;
    if (payload === null || payload === undefined) return payload;
    const html =
      typeof payload === 'string'
        ? payload
        : Buffer.isBuffer(payload)
          ? payload.toString('utf8')
          : await text(payload as NodeJS.ReadableStream);
    reply.removeHeader('content-length');
    return html.replace(HIDDEN_LINK, '');
  });
}
