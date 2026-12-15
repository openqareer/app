import { createRequire } from 'node:module';
import type { FastifyRateLimitStore, FastifyRateLimitStoreCtor } from '@fastify/rate-limit';
import type { LimitStore } from './limitStore';

/** Маршруты до входа: вход, регистрация, сброс пароля, подтверждение почты, ключи доступа. */
export const DURABLE_ROUTE_PREFIX = '/api/v1/auth/';

interface RouteParams {
  readonly routeInfo?: { readonly url?: string; readonly method?: string | readonly string[] };
  readonly continueExceeding?: boolean;
  readonly exponentialBackoff?: boolean;
  readonly cache?: number;
}

type Callback = (error: Error | null, result?: { current: number; ttl: number }) => void;

interface LocalStoreLike extends FastifyRateLimitStore {
  incr(key: string, callback: Callback, timeWindow: number, max: number): void;
}

const requireModule = createRequire(import.meta.url);
const LocalStore = requireModule('@fastify/rate-limit/store/LocalStore') as new (
  continueExceeding?: boolean,
  exponentialBackoff?: boolean,
  cache?: number,
) => LocalStoreLike;

class DbRouteStore implements FastifyRateLimitStore {
  constructor(
    private readonly limits: LimitStore,
    private readonly namespace: string,
  ) {}

  incr(key: string, callback: Callback, timeWindow: number, max: number): void {
    this.limits.hit(`route:${this.namespace}:${key}`, timeWindow, Date.now(), max).then(
      (hit) => callback(null, { current: hit.count, ttl: hit.resetInMs }),
      (error: unknown) => callback(error instanceof Error ? error : new Error(String(error))),
    );
  }

  child(): FastifyRateLimitStore {
    return this;
  }
}

/**
 * Хранилище для `@fastify/rate-limit` (B859): маршруты `/api/v1/auth/` считают попытки в базе,
 * чтобы счётчик переживал перезапуск и был общим для узлов; остальные остаются в памяти, как
 * раньше, и базу не пишут.
 */
export function createDurableRouteLimitStore(limits: LimitStore): FastifyRateLimitStoreCtor {
  return class DurableRouteLimitStore implements FastifyRateLimitStore {
    private readonly local: LocalStoreLike;

    constructor(options: RouteParams = {}) {
      this.local = new LocalStore(options.continueExceeding, options.exponentialBackoff, options.cache);
    }

    incr(key: string, callback: Callback, timeWindow: number, max: number): void {
      this.local.incr(key, callback, timeWindow, max);
    }

    child(options: Parameters<FastifyRateLimitStore['child']>[0]): FastifyRateLimitStore {
      const routeOptions = options as unknown as RouteParams;
      const info = routeOptions.routeInfo;
      if (info?.url?.startsWith(DURABLE_ROUTE_PREFIX)) {
        return new DbRouteStore(limits, `${String(info.method)}:${info.url}`);
      }
      return this.local.child(routeOptions as never);
    }
  } as unknown as FastifyRateLimitStoreCtor;
}
