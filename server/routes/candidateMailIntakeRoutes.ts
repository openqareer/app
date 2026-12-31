import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { z } from 'zod';
import { takeLetter } from '../candidateMail/mailIntake';
import { bodyMatches, verifiedHeaders, type SignedHeaders } from '../candidateMail/mailSignature';
import type { MailRouteDeps } from './candidateMailRoutes';

const LETTER_PATH = '/api/v1/integrations/candidate-mail';
const PULSE_PATH = `${LETTER_PATH}/pulse`;
/** Cloudflare принимает письма до 25 МиБ. */
const LETTER_MAX_BYTES = 26 * 1_024 * 1_024;
const PULSE_MAX_BYTES = 1_024;
const LATE_MS = 15_000;
/** Письма до 26 МБ читаются в память целиком; лишние приёмник повторит через минуту. */
const AT_ONCE = 4;
const pulseSchema = z.object({
  waiting: z.number().int().min(0).max(1_000_000),
  oldestAt: z.number().int().positive().max(8_640_000_000_000_000).nullable(),
});

/** Свой участок маршрутов: только здесь тело читается целиком и только после проверки подписи. */
export function registerCandidateMailIntake(app: FastifyInstance, deps: MailRouteDeps): void {
  const signed = new WeakMap<FastifyRequest, SignedHeaders>();
  let active = 0;
  void app.register(async (scope) => {
    scope.removeAllContentTypeParsers();
    scope.addContentTypeParser('*', { parseAs: 'buffer' }, (_request, body, done) => done(null, body));
    scope.addHook('onRequest', async (request, reply) => {
      const headers = verifiedHeaders(request.method, request.url, request.headers, deps.mail.config.inboundKeys, Date.now());
      if (!headers || request.headers['content-length'] !== headers['x-oq-length']) return refuse(reply);
      if (active >= AT_ONCE) return reply.code(503).send({ error: { code: 'busy' } });
      active += 1;
      // `close` приходит и при обрыве связи; после `onResponse` оборванный запрос держал бы место вечно.
      reply.raw.once('close', () => {
        active -= 1;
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
      return { data: { result } };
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
