/**
 * B921: подвал и плитки готовых страниц собраны заранее и ссылаются на зарплаты GB, ES, FR.
 * При выключателе `OPENQAREER_FOREIGN_SALARY=off` эти ссылки убираются при отдаче.
 */
import { text } from 'node:stream/consumers';
import type { FastifyInstance } from 'fastify';

const HIDDEN_LINK =
  /<a\b[^>]*href="\/(?:es\/salaries|fr\/salaries|en\/salaries\/united-kingdom)"[^>]*>.*?<\/a>/gsu;

const REPORT_LINK = /<a\b[^>]*href="\/(?:en|de|es|fr|pt-br)\/reports"[^>]*>.*?<\/a>/gsu;

export function hideForeignSalaryLinks(app: FastifyInstance): void {
  hideLinks(app, HIDDEN_LINK);
}

/** B921: при выключателе `OPENQAREER_FOREIGN_REPORTS=off` ссылок на отчёты нет. */
export function hideForeignReportLinks(app: FastifyInstance): void {
  hideLinks(app, REPORT_LINK, '<meta name="oq-reports-off" content="1">');
}

function hideLinks(app: FastifyInstance, link: RegExp, mark = ''): void {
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
    const cleaned = html.replace(link, '');
    return mark ? cleaned.replace('</head>', () => `${mark}</head>`) : cleaned;
  });
}
