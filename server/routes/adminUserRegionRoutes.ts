import { DatabaseSync } from 'node:sqlite';
import type { FastifyInstance } from 'fastify';
import { usersDatabasePathOf } from '../data/databaseOwners';
import { ensureUserRegionSchema, SqliteUserRegionStore } from '../auth/userRegion/userRegionStore';
import { requireAdmin } from './adminAuth';
import type { RouteDeps } from './deps';

/** B861: сводка регионов пользователей для администратора. Только числа, без идентификаторов. */
export function registerAdminUserRegionRoutes(app: FastifyInstance, deps: RouteDeps): void {
  app.get(
    '/api/v1/admin/user-region-summary',
    { config: { rateLimit: { max: 30, timeWindow: '1 minute' } } },
    async (request, reply) => {
      if (!(await requireAdmin(deps, request, reply))) return;
      const database = new DatabaseSync(usersDatabasePathOf(deps.config));
      try {
        ensureUserRegionSchema(database);
        reply.header('Cache-Control', 'no-store');
        return { data: new SqliteUserRegionStore(database).summary(), meta: { requestId: request.id } };
      } finally {
        database.close();
      }
    },
  );
}
