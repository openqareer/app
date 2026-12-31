import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { z } from 'zod';
import { takeLetter } from '../candidateMail/mailIntake';
import { bodyMatches, verifiedHeaders, type SignedHeaders } from '../candidateMail/mailSignature';
import { notifyOwner } from '../notifications/ownerTelegram';
import type { MailRouteDeps } from './candidateMailRoutes';

const LETTER_PATH = '/api/v1/integrations/candidate-mail';
const PULSE_PATH = `${LETTER_PATH}/pulse`;
/** Cloudflare принимает письма до 25 МиБ. */
const LETTER_MAX_BYTES = 26 * 1_024 * 1_024;
const PULSE_MAX_BYTES = 1_024;
const LATE_MS = 15_000;
/** Письмо живёт в памяти в нескольких копиях, поэтому предел общий на процесс; лишние приёмник повторит через минуту. */
const BODIES_MAX_BYTES = 30 * 1_024 * 1_024;
const ALERT_REPEAT_MS = 6 * 60 * 60_000;
const NO_SPACE = 'Письма кандидатам openqareer: на сервере нет места для вложений. Обычные письма сохраняются без вложений, письма для пересылки целиком ждут.';
const pulseSchema = z.object({
  waiting: z.number().int().min(0).max(1_000_000),
  oldestAt: z.number().int().positive().max(8_640_000_000_000_000).nullable(),
});

/** Одно сообщение владельцу в шесть часов на процесс. Ответ приёмнику его не ждёт; сбой Telegram `notifyOwner` не бросает. */
function noSpaceReporter({ config, mail }: MailRouteDeps): (now: Date) => void {
  let alertedAt = 0;
  return (now) => {
    if (now.getTime() - alertedAt < ALERT_REPEAT_MS) return;
    alertedAt = now.getTime();
    void notifyOwner(config, NO_SPACE, mail.fetchImpl);
  };
}

/** Свой участок маршрутов: только здесь тело читается целиком и только после проверки подписи. */
export function registerCandidateMailIntake(app: FastifyInstance, deps: MailRouteDeps): void {
  const signed = new WeakMap<FastifyRequest, SignedHeaders>();
  let activeBytes = 0;
  const reportNoSpace = noSpaceReporter(deps);
  void app.register(async (scope) => {
    scope.removeAllContentTypeParsers();
    scope.addContentTypeParser('*', { parseAs: 'buffer' }, (_request, body, done) => done(null, body));
    scope.addHook('onRequest', async (request, reply) => {
      const headers = verifiedHeaders(request.method, request.url, request.headers, deps.mail.config.inboundKeys, Date.now());
      if (!headers || request.headers['content-length'] !== headers['x-oq-length']) return refuse(reply);
      const bytes = Number(headers['x-oq-length']);
      if (activeBytes > 0 && activeBytes + bytes > BODIES_MAX_BYTES) return reply.code(503).send({ error: { code: 'busy' } });
      activeBytes += bytes;
      // `close` приходит и при обрыве связи; после `onResponse` оборванный запрос держал бы место вечно.
      reply.raw.once('close', () => {
        activeBytes -= bytes;
      });
      signed.set(request, headers);
    });
    const bodyOf = (request: FastifyRequest): { headers: SignedHeaders; body: Buffer } | null => {
      const headers = signed.get(request);
      return headers && Buffer.isBuffer(request.body) && bodyMatches(headers, request.body) ? { headers, body: request.body } : null;
    };

    scope.post(LETTER_PATH, { bodyLimit: LETTER_MAX_BYTES }, async (request, reply) => {
      const input = bodyOf(request);
      if (!input) return refuse(reply);
      const receivedAt = new Date(Number(input.headers['x-oq-received']));
      const to = decoded(input.headers['x-oq-to']);
      if (Number.isNaN(receivedAt.getTime()) || to === null) return refuse(reply);
      const now = new Date();
      const result = await takeLetter(
        { store: deps.mail.store, accepts: deps.mail.accepts },
        { to, raw: input.body, receivedAt },
        now,
      );
      const delayMs = now.getTime() - receivedAt.getTime();
      request.log[delayMs > LATE_MS ? 'warn' : 'info']({ result, delayMs, bytes: input.body.length }, 'candidate-mail-taken');
      if (result !== 'full' && result !== 'stored_text') return { data: { result } };
      request.log.warn({ result, bytes: input.body.length }, 'candidate-mail-no-space');
      reportNoSpace(now);
      // Письмо сохранено текстом — приёмнику оно принято; несохранённое он повторит.
      return result === 'full' ? reply.code(503).send({ error: { code: 'no_space' } }) : { data: { result: 'stored' } };
    });

    scope.post(PULSE_PATH, { bodyLimit: PULSE_MAX_BYTES }, async (request, reply) => {
      const input = bodyOf(request);
      if (!input) return refuse(reply);
      const { waiting, oldestAt } = pulseSchema.parse(JSON.parse(input.body.toString('utf8')));
      await deps.mail.store.recordPulse({ waiting, oldestAt: oldestAt === null ? null : new Date(oldestAt) }, new Date());
      return reply.code(204).send();
    });
  });
}

function refuse(reply: FastifyReply): FastifyReply {
  return reply.code(401).send({ error: { code: 'unauthorized' } });
}

function decoded(value: string): string | null {
  try {
    return decodeURIComponent(value);
  } catch {
    return null;
  }
}
