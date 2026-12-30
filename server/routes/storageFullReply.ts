import type { FastifyReply, FastifyRequest } from 'fastify';
import { t } from '../../shared/i18n/t';
import { sendError } from './helpers';

/** B972: места для записи нет. Введённое остаётся у человека, повтор пройдёт после освобождения. */
export function sendStorageFull(
  error: unknown,
  request: FastifyRequest,
  reply: FastifyReply,
): FastifyReply {
  request.log.error(
    { errcode: (error as { errcode?: number }).errcode, code: (error as { code?: string }).code },
    'request-refused-storage-full',
  );
  return sendError(
    reply,
    request,
    507,
    'storage_full',
    t('Не получилось сохранить. Попробуйте ещё раз через несколько минут.'),
    true,
  );
}
