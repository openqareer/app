import { randomUUID } from 'node:crypto';
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import {
  homeRedirectPath,
  russianAliasTarget,
  SITE_CHOICE_COOKIE,
} from '../../shared/siteLanguages';

/** Метка нашей же пробы: из неё вторую пробу не запускаем, как бы ни был собран адрес. */
const PROBE_HEADER = 'x-openqareer-language-probe';
const PROBE_MARK = randomUUID();

/**
 * Поисковики, предпросмотры ссылок и замеры: им `/` всегда русская. Имя «yandex» целиком не берём —
 * так называет себя и приложение Яндекса у обычных людей; его роботы ссылаются на `yandex.com/bots`.
 */
const ROBOT_AGENT =
  /(?<!cu)bot\b|crawl|spider|slurp|yandex\.com\/bots|mediapartners|google-inspectiontool|googleother|apis-google|feedfetcher|bingpreview|facebookexternalhit|embedly|whatsapp|vkshare|skypeuripreview|chrome-lighthouse/iu;

/**
 * B874: два перехода по языку. `/` открывает главную на языке человека: выбранном в шапке, а без
 * выбора — на языке браузера. `/ru/...` ведёт на тот же русский адрес без префикса, если такая
 * страница есть. Внутренние страницы не переадресуются никогда.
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
    // Ответ по этому адресу зависит от обоих: общий кэш не должен отдать чужой язык.
    void reply.header('Vary', 'Accept-Language, Cookie');
    if (ROBOT_AGENT.test(request.headers['user-agent'] ?? '')) return false;
    const home = homeRedirectPath(
      request.cookies?.[SITE_CHOICE_COOKIE],
      request.headers['accept-language'],
    );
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
