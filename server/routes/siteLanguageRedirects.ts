import { randomUUID } from 'node:crypto';
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { chosenHomePath, russianAliasTarget, SITE_CHOICE_COOKIE } from '../../shared/siteLanguages';

/** Метка нашей же пробы: из неё вторую пробу не запускаем, как бы ни был собран адрес. */
const PROBE_HEADER = 'x-openqareer-language-probe';
const PROBE_MARK = randomUUID();

/**
 * B874: два перехода по языку. `/` открывает главную на языке, который человек сам выбрал
 * переключателем; `/ru/...` ведёт на тот же русский адрес без префикса, если такая страница есть.
 * Роботы и новые посетители куку не присылают и видят русскую главную.
 *
 * Отдаёт `true`, когда ответ уже отправлен. Не сам `reply`: он «thenable», и `await` дождался бы
 * конца отправки и вернул пустоту.
 */
export async function redirectByLanguage(
  app: FastifyInstance,
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<boolean> {
  const [path = ''] = request.url.split('?');
  if (path === '/') {
    const home = chosenHomePath(request.cookies?.[SITE_CHOICE_COOKIE]);
    if (!home) return false;
    void reply
      .header('Cache-Control', 'private, no-store')
      .redirect(`${home}${request.url.slice(path.length)}`, 302);
    return true;
  }
  const target = russianAliasTarget(request.url);
  if (target === null || target.startsWith('/api/')) return false;
  if (request.headers[PROBE_HEADER] === PROBE_MARK) return false;
  // Страниц много и они разные (статика, серверные, маршруты приложения): спрашиваем у самого сервера.
  const probe = await app.inject({
    method: 'HEAD',
    url: target,
    headers: { [PROBE_HEADER]: PROBE_MARK },
  });
  if (probe.statusCode >= 400) return false;
  void reply.redirect(target, 301);
  return true;
}
