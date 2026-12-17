import type { FastifyReply, FastifyRequest } from 'fastify';
import { describe, expect, it, vi } from 'vitest';
import type { SessionAuth } from '../auth/authService';
import type { ServerConfig } from '../config';
import { createPageCurrency } from './pageCurrency';
import type { RegionalPricing } from './regionalPricing';

const config = { dataEncryptionKey: Buffer.alloc(32, 8), secureCookies: false } as ServerConfig;
const reply = { setCookie: vi.fn() } as unknown as FastifyReply;
const request = () =>
  ({
    headers: { 'user-agent': 'Mozilla/5.0 Safari/605.1.15', authorization: 'Bearer token' },
    cookies: {},
    ip: '8.8.8.8',
    log: { error: vi.fn() },
  }) as unknown as FastifyRequest;

describe('B881: валюта публичной страницы', () => {
  it('сбой базы не ломает страницу: рубли и запись в журнал', async () => {
    const authService = {
      authenticate: async () => Promise.reject(new Error('database is locked')),
    } as unknown as SessionAuth;
    const pricing = { enabled: true } as RegionalPricing;
    const page = createPageCurrency({ pricing, authService, config });
    const incoming = request();

    await expect(page(incoming, reply)).resolves.toBe('RUB');
    expect(incoming.log.error).toHaveBeenCalledOnce();
  });
});
