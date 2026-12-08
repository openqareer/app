import type { FastifyRequest } from 'fastify';
import { describe, expect, it, vi } from 'vitest';
import type { RouteDeps } from './deps';
import { locateDevice } from './sessionDevice';

describe('B843: city of a new session', () => {
  it('does not break sign-in when the write fails, and logs no address', () => {
    const warn = vi.fn();
    const deps = {
      config: { databasePath: '/nonexistent/openqareer.db' },
      authService: {
        locateSession: () => {
          throw new Error('SQLITE_BUSY 8.8.8.8');
        },
      },
    } as unknown as RouteDeps;
    const request = { ip: '8.8.8.8', log: { warn } } as unknown as FastifyRequest;

    expect(() => locateDevice(deps, request, 'token')).not.toThrow();
    expect(JSON.stringify(warn.mock.calls)).not.toContain('8.8.8.8');
  });
});
