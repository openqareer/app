import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { describe, expect, it, vi } from 'vitest';
import { redirectByLanguage } from './siteLanguageRedirects';

const request = (url: string, headers: Record<string, unknown> = {}) =>
  ({ url, headers, cookies: {} }) as unknown as FastifyRequest;
const reply = () =>
  ({ header: vi.fn().mockReturnThis(), redirect: vi.fn() }) as unknown as FastifyReply;

describe('B874: проба страницы под /ru', () => {
  it('из своей пробы новую не запускает', async () => {
    const inject = vi.fn().mockResolvedValue({ statusCode: 200 });
    const app = { inject } as unknown as FastifyInstance;
    expect(await redirectByLanguage(app, request('/ru/support'), reply())).toBe(true);
    const probe = inject.mock.calls[0]![0] as { headers: Record<string, unknown> };
    expect(await redirectByLanguage(app, request('/ru/support', probe.headers), reply())).toBe(
      false,
    );
    expect(inject).toHaveBeenCalledTimes(1);
  });
});
