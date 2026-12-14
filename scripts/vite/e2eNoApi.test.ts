// @vitest-environment node
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { answerUnmockedApi } from './e2eNoApi.ts';

const servers: ReturnType<typeof createServer>[] = [];

/** Сервер с одним middleware: всё, что он пропустил дальше, отвечает 200 «app». */
async function serve(log: (line: string) => void): Promise<string> {
  const handle = answerUnmockedApi(log);
  const server = createServer((req, res) => handle(req, res, () => res.end('app')));
  servers.push(server);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  return `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
}

afterEach(() => {
  for (const server of servers.splice(0)) server.close();
});

describe('e2e-превью без API', () => {
  it('отвечает 404 «нет мока для …» на /api и /health и называет запрос в логе', async () => {
    const log = vi.fn();
    const origin = await serve(log);

    const response = await fetch(`${origin}/api/v1/candidate/companies?offset=0`);

    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({
      error: {
        code: 'e2e_unmocked',
        message: 'нет мока для GET /api/v1/candidate/companies?offset=0',
      },
    });
    expect(log).toHaveBeenCalledWith('[e2e] нет мока для GET /api/v1/candidate/companies?offset=0');
    expect((await fetch(`${origin}/health`, { method: 'POST' })).status).toBe(404);
  });

  it('пропускает страницы и файлы сборки', async () => {
    const log = vi.fn();
    const origin = await serve(log);

    for (const path of ['/', '/assets/index.js', '/apiary', '/healthcare']) {
      expect(await (await fetch(`${origin}${path}`)).text()).toBe('app');
    }
    expect(log).not.toHaveBeenCalled();
  });
});
