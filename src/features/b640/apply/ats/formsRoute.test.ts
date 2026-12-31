import { beforeEach, describe, expect, it, vi } from 'vitest';

const api = vi.hoisted(() => ({ apiFetch: vi.fn() }));
vi.mock('../../../coach/apiClient', () => api);

import { formsRoute, reportRefusal } from './formsRoute';

const answer = (status: number, body: unknown = {}) =>
  new Response(JSON.stringify(body), { status });

describe('the forms route the app asks for before it opens a form', () => {
  beforeEach(() => {
    api.apiFetch.mockReset();
  });

  it('passes the access and the list on', async () => {
    const data = { remoteServer: 'a', domains: ['lever.co'], hosts: ['www.google.com'] };
    api.apiFetch.mockResolvedValue(answer(200, { data }));
    expect(await formsRoute()).toEqual({
      state: 'on',
      config: { remoteServer: 'a' },
      domains: ['lever.co'],
      hosts: ['www.google.com'],
    });
  });

  it('is off when the server has no route or is older than the app', async () => {
    api.apiFetch.mockResolvedValue(answer(200, { data: null }));
    expect(await formsRoute()).toEqual({ state: 'off' });
    api.apiFetch.mockResolvedValue(answer(404));
    expect(await formsRoute()).toEqual({ state: 'off' });
  });

  it('is unavailable, never off, when the server could not be asked', async () => {
    api.apiFetch.mockResolvedValue(answer(503));
    expect(await formsRoute()).toEqual({ state: 'unavailable' });
    api.apiFetch.mockImplementation(async () => {
      throw new Error('offline');
    });
    expect(await formsRoute()).toEqual({ state: 'unavailable' });
  });

  it('counts a captcha or an unopened page by platform alone', async () => {
    api.apiFetch.mockResolvedValue(answer(200));
    await reportRefusal('lever', 'captcha');
    expect(api.apiFetch).toHaveBeenCalledWith('/api/v1/candidate/forms-tunnel/refused', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ platform: 'lever', reason: 'captcha' }),
    });
  });
});
