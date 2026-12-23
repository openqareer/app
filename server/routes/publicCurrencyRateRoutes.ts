/**
 * B919: курс ЦБ для публичной страницы переезда — сумма гостя в валюте его языка
 * пересчитывается в валюту страны. Только курсы из памяти процесса, без данных людей.
 */
import type { FastifyInstance } from 'fastify';
import { getCurrencyRates } from '../currency/cbrRates';

export function registerPublicCurrencyRateRoutes(app: FastifyInstance): void {
  app.get('/api/v1/public/currency-rates', (request, reply) => {
    const rates = getCurrencyRates();
    reply.header('Cache-Control', rates ? 'public, max-age=3600' : 'no-store');
    return reply.send({ data: rates ?? null, meta: { requestId: request.id } });
  });
}
