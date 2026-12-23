/**
 * B919: курс ЦБ для публичной страницы переезда — сумма гостя в валюте его языка
 * пересчитывается в валюту страны. Только курсы из памяти процесса, без данных людей.
 */
import type { FastifyInstance } from 'fastify';
import { getCurrencyRates } from '../currency/cbrRates';

export function registerPublicCurrencyRateRoutes(app: FastifyInstance): void {
  app.get('/api/v1/public/currency-rates', (request, reply) => {
    reply.header('Cache-Control', 'public, max-age=3600');
    return reply.send({ data: getCurrencyRates() ?? null, meta: { requestId: request.id } });
  });
}
