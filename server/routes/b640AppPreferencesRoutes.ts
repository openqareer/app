import { t } from '../../shared/i18n/t';
import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { APP_THEMES, MONEY_CURRENCIES, type B640AppPreferences } from '../../shared/b640AppPreferences';
import { effectiveMoneyCurrency, namedSearchCurrency } from '../candidate/countryMoneyCurrency';
import { SqliteAppPreferencesStore } from '../candidate/sqliteAppPreferencesStore';
import { sessionCandidate } from './b640VacancyContext';
import { requireCabinetB640 } from './cabinetB640Flag';
import type { RouteDeps } from './deps';
import { sendError, withDeps } from './helpers';

const patchSchema = z
  .object({
    theme: z.enum(APP_THEMES).optional(),
    moneyCurrency: z.enum(MONEY_CURRENCIES).optional(),
    linkedinImportProfile: z.boolean().optional(),
  })
  .strict()
  .refine((value) => Object.values(value).some((field) => field !== undefined));

/** B593: тема и валюта показа сумм кандидата — n06 «Приложение»; всё за флагом B640. */
export function registerB640AppPreferencesRoutes(app: FastifyInstance, deps: RouteDeps): void {
  const store = new SqliteAppPreferencesStore({ databasePath: deps.config.databasePath });
  app.addHook('onClose', async () => store.close());
  const url = '/api/v1/candidate/b640/app-preferences';
  // B880: без выбора человека отдаём названную в условиях поиска валюту, затем валюту страны.
  const shown = (candidateId: string, stored: B640AppPreferences): B640AppPreferences => {
    const byCountry = stored.moneyCurrency ? null : store.defaultMoneyCurrency(candidateId);
    if (!byCountry) return stored;
    const named = namedSearchCurrency(deps.candidateStore.decisionProfileRepo.get(candidateId));
    return { ...stored, moneyCurrency: effectiveMoneyCurrency(stored.moneyCurrency, named, byCountry) };
  };
  const handle = (write: boolean) =>
    withDeps(deps, async (routeDeps, request, reply) => {
      const principal = await requireCabinetB640(request, reply, routeDeps);
      if (!principal) return reply;
      const candidate = sessionCandidate(request, reply, principal.candidate);
      if (!candidate) return reply;
      reply.header('Cache-Control', 'no-store');
      if (!write) return { data: shown(candidate.id, store.get(candidate.id)), meta: { requestId: request.id } };
      const body = patchSchema.safeParse(request.body);
      if (!body.success) return sendError(reply, request, 400, 'invalid_app_preferences', t('Настройка не сохранилась.'), false);
      const data = store.patch(candidate.id, body.data, new Date().toISOString());
      return { data: shown(candidate.id, data), meta: { requestId: request.id } };
    });
  app.get(url, handle(false));
  app.put(url, { config: { rateLimit: { max: 60, timeWindow: '1 minute' } } }, handle(true));
}
