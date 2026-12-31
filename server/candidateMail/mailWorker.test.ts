import { afterEach, describe, expect, it, vi } from 'vitest';
import worker, { isCandidateAddress, type WorkerEnv } from '../../workers/candidate-mail/src/index';
import { newMailAddress } from './mailAddress';
import { bodyMatches, verifiedHeaders } from './mailSignature';

const secret = Buffer.alloc(32, 9);
const PATH = '/api/v1/integrations/candidate-mail';

function setup(previous?: string) {
  const files = new Map<string, { value: ArrayBuffer; customMetadata: Record<string, string> }>();
  const env: WorkerEnv = {
    SERVER_ORIGIN: 'https://server.test',
    KEY_ID: 'k1',
    KEY: secret.toString('base64'),
    PREVIOUS_FORWARD_TO: previous,
    PENDING: {
      put: vi.fn(async (key, value, options) => void files.set(key, { value, ...options })),
      get: async (key) => {
        const file = files.get(key);
        return file ? { customMetadata: file.customMetadata, arrayBuffer: async () => file.value } : null;
      },
      delete: async (key) => void files.delete(key),
      list: async ({ prefix }) => ({ objects: [...files.keys()].filter((key) => key.startsWith(prefix)).sort().map((key) => ({ key })) }),
    },
  };
  return { env, files };
}
const message = (to: string) => ({
  to, from: 'no-reply@ats.example', raw: new Response('letter').body!, setReject: vi.fn(), forward: vi.fn(async () => undefined),
});
const answer = (result: string) => vi.fn<typeof fetch>(async () => Response.json({ data: { result } }));
const address = newMailAddress('Мария Соколова');

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('приёмник писем', () => {
  it('знает вид наших адресов', () => {
    for (const name of ['Мария Соколова', null, 'José D’Ávila']) expect(isCandidateAddress(newMailAddress(name))).toBe(true);
    expect(isCandidateAddress('support@openqareer.com')).toBe(false);
  });
  it('служебная почта идёт прежним путём и на сервер не попадает', async () => {
    const server = answer('stored');
    vi.stubGlobal('fetch', server);
    const old = message('support@openqareer.com');
    await worker.email(old, setup('owner@example.com').env);
    expect(old.forward).toHaveBeenCalledWith('owner@example.com');
    const refused = message('nobody@openqareer.com');
    await worker.email(refused, setup('reject').env);
    expect(refused.setReject).toHaveBeenCalled();
    await expect(worker.email(message('nobody@openqareer.com'), setup().env)).rejects.toThrow('previous_route_not_set');
    expect(server).not.toHaveBeenCalled();
  });
  it('подпись приёмника принимает сервер', async () => {
    const server = answer('stored');
    vi.stubGlobal('fetch', server);
    await worker.email(message(address), setup().env);
    const init = server.mock.calls[0][1]!;
    const headers = verifiedHeaders('POST', PATH, init.headers as Record<string, string>, new Map([['k1', secret]]), Date.now());
    expect(headers && bodyMatches(headers, Buffer.from('letter'))).toBe(true);
    expect(decodeURIComponent(headers!['x-oq-to'])).toBe(address);
  });
  it.each(['stored', 'unknown', 'closed'])('ответ %s отправителю не виден, в журнале нет адреса', async (result) => {
    const log = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    vi.stubGlobal('fetch', answer(result));
    const incoming = message(address);
    await worker.email(incoming, setup('reject').env);
    expect(incoming.setReject).not.toHaveBeenCalled();
    expect(log.mock.calls).toEqual(result === 'stored' ? [] : [['candidate-mail-dropped', result]]);
  });
  it('незнакомый адрес уходит прежней почте, закрытый — нет', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    for (const [result, times] of [['unknown', 1], ['closed', 0]] as const) {
      vi.stubGlobal('fetch', answer(result));
      const incoming = message(address);
      await worker.email(incoming, setup('owner@example.com').env);
      expect(incoming.forward).toHaveBeenCalledTimes(times);
    }
  });
  it('прежняя почта не приняла незнакомый адрес: отправитель этого не видит, письмо отложено', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    vi.stubGlobal('fetch', answer('unknown'));
    const { env, files } = setup('owner@example.com');
    await worker.email({ ...message(address), forward: vi.fn(async () => { throw new Error('forward_failed'); }) }, env);
    expect([...files.keys()]).toEqual([expect.stringMatching(/^dead\//u)]);
  });
  it('сервер молчит: письмо ждёт, повтор доставляет и убирает его, пульс сообщает остаток', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const { env, files } = setup();
    vi.stubGlobal('fetch', vi.fn(async () => new Response('', { status: 503 })));
    await worker.email(message(address), env);
    expect(files.size).toBe(1);
    await worker.scheduled(null, env);
    expect(files.size).toBe(1);
    const server = answer('stored');
    vi.stubGlobal('fetch', server);
    await worker.scheduled(null, env);
    expect(files.size).toBe(0);
    expect(server.mock.calls.map(([url]) => String(url))).toEqual([`https://server.test${PATH}`, `https://server.test${PATH}/pulse`]);
    expect(Buffer.from(server.mock.calls[1][1]!.body as ArrayBuffer).toString()).toBe('{"waiting":0,"oldestAt":null}');
  });
  it('ящик переполнен — отправитель повторит позже', async () => {
    vi.stubGlobal('fetch', answer('overflow'));
    await expect(worker.email(message(address), setup().env)).rejects.toThrow('mailbox_busy');
  });
  it('письмо, которое сервер не принимает, не держит следующие и через сутки отложено', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const { env, files } = setup();
    const add = (receivedAt: number, body: string) =>
      env.PENDING.put(`pending/${receivedAt}-x`, new TextEncoder().encode(body).buffer as ArrayBuffer, { customMetadata: { to: address, from: '', receivedAt: String(receivedAt) } });
    const [old, fresh] = [Date.now() - 25 * 3_600_000, Date.now() - 60_000];
    await add(old, 'bad');
    await add(fresh, 'bad');
    await add(fresh + 1, 'good');
    vi.stubGlobal('fetch', vi.fn<typeof fetch>(async (_url, init) =>
      Buffer.from(init!.body as ArrayBuffer).toString() === 'bad' ? new Response('', { status: 500 }) : Response.json({ data: { result: 'stored' } })));
    await worker.scheduled(null, env);
    expect([...files.keys()].sort()).toEqual([`dead/${old}-x`, `pending/${fresh}-x`]);
    vi.stubGlobal('fetch', vi.fn<typeof fetch>(async () => new Response('', { status: 503 })));
    await add(old + 1, 'busy');
    await worker.scheduled(null, env);
    expect(files.has(`pending/${old + 1}-x`)).toBe(true);
  });
  it('не приняло и хранилище — ошибка уходит отправителю', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    vi.stubGlobal('fetch', vi.fn(async () => { throw new Error('down'); }));
    const { env } = setup();
    vi.mocked(env.PENDING.put).mockRejectedValue(new Error('r2'));
    await expect(worker.email(message(address), env)).rejects.toThrow('r2');
  });
});
