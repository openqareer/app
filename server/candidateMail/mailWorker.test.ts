import { afterEach, describe, expect, it, vi } from 'vitest';
import worker, { isCandidateAddress, LETTER_MAX_BYTES, type WorkerEnv } from '../../workers/candidate-mail/src/index';
import { newMailAddress } from './mailAddress';
import { bodyMatches, verifiedHeaders } from './mailSignature';

const secret = Buffer.alloc(32, 9);
const PATH = '/api/v1/integrations/candidate-mail';

const setup = (previous?: string): WorkerEnv => ({
  SERVER_ORIGIN: 'https://server.test',
  KEY_ID: 'k1',
  KEY: secret.toString('base64'),
  PREVIOUS_FORWARD_TO: previous,
});
const message = (to: string) => ({
  to, from: 'no-reply@ats.example', raw: new Response('letter').body!, rawSize: 6, setReject: vi.fn(), forward: vi.fn(async () => undefined),
});
/** Паузы между попытками проходят сразу; возвращает, какими они были. */
function withoutPauses() {
  const timer = vi.spyOn(globalThis, 'setTimeout').mockImplementation(((done: () => void) => {
    queueMicrotask(done);
    return 0;
  }) as never);
  return () => timer.mock.calls.map(([, pause]) => pause);
}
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
    await worker.email(old, setup('owner@example.com'));
    expect(old.forward).toHaveBeenCalledWith('owner@example.com');
    const refused = message('nobody@openqareer.com');
    await worker.email(refused, setup('reject'));
    expect(refused.setReject).toHaveBeenCalled();
    await expect(worker.email(message('nobody@openqareer.com'), setup())).rejects.toThrow('previous_route_not_set');
    expect(server).not.toHaveBeenCalled();
  });
  it('подпись приёмника принимает сервер', async () => {
    const server = answer('stored');
    vi.stubGlobal('fetch', server);
    await worker.email(message(address), setup());
    const init = server.mock.calls[0][1]!;
    const headers = verifiedHeaders('POST', PATH, init.headers as Record<string, string>, new Map([['k1', secret]]), Date.now());
    expect(headers && bodyMatches(headers, Buffer.from('letter'))).toBe(true);
    expect(decodeURIComponent(headers!['x-oq-to'])).toBe(address);
  });
  it('начало большого письма приёмник и сервер считают одинаково', async () => {
    const server = answer('stored');
    vi.stubGlobal('fetch', server);
    const big = Buffer.alloc(300 * 1_024, 'письмо');
    await worker.email({ ...message(address), raw: new Response(big).body!, rawSize: big.length }, setup());
    const headers = verifiedHeaders('POST', PATH, server.mock.calls[0][1]!.headers as Record<string, string>, new Map([['k1', secret]]), Date.now());
    expect(headers && bodyMatches(headers, big)).toBe(true);
  });
  it('закрытый и незнакомый адрес отправитель не различит: отказ один и тот же, в журнале нет адреса', async () => {
    const log = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const refusals: unknown[] = [];
    for (const result of ['closed', 'unknown']) {
      vi.stubGlobal('fetch', answer(result));
      const incoming = message(address);
      await worker.email(incoming, setup('reject'));
      refusals.push(incoming.setReject.mock.calls);
    }
    expect(refusals).toEqual([[['Address not found']], [['Address not found']]]);
    expect(log.mock.calls).toEqual([['candidate-mail-not-taken', 'closed'], ['candidate-mail-not-taken', 'unknown']]);
  });
  it('принятое письмо не отклоняется; незнакомый адрес уходит прежней почте, закрытый — нет', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    for (const [result, forwarded, refused] of [['stored', 0, 0], ['unknown', 1, 0], ['closed', 0, 1]] as const) {
      vi.stubGlobal('fetch', answer(result));
      const incoming = message(address);
      await worker.email(incoming, setup('owner@example.com'));
      expect([incoming.forward.mock.calls.length, incoming.setReject.mock.calls.length]).toEqual([forwarded, refused]);
    }
  });
  it('прежняя почта не приняла незнакомый адрес: ошибка наружу, отправитель повторит', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    vi.stubGlobal('fetch', answer('unknown'));
    const incoming = { ...message(address), forward: vi.fn(async () => { throw new Error('forward_failed'); }) };
    await expect(worker.email(incoming, setup('owner@example.com'))).rejects.toThrow('forward_failed');
  });
  it('ящик переполнен — отправитель повторит позже', async () => {
    vi.stubGlobal('fetch', answer('overflow'));
    await expect(worker.email(message(address), setup())).rejects.toThrow('mailbox_busy');
  });
  it('короткий сбой сервера отправитель не видит: письмо уходит тем же запросом ещё раз', async () => {
    const errors = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const pauses = withoutPauses();
    const server = answer('stored')
      .mockRejectedValueOnce(new Error('down'))
      .mockResolvedValueOnce(new Response('', { status: 503 }));
    vi.stubGlobal('fetch', server);
    await worker.email(message(address), setup());
    expect(pauses()).toEqual([2_000, 5_000]);
    expect(server).toHaveBeenCalledTimes(3);
    expect(Buffer.from(server.mock.calls[2][1]!.body as ArrayBuffer).toString()).toBe('letter');
    expect(JSON.stringify(errors.mock.calls)).not.toContain('@');
  });
  it('сервер не ответил и на третий раз — ошибка наружу, а не отказ: отправитель повторит', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    withoutPauses();
    const server = vi.fn<typeof fetch>(async () => new Response('', { status: 503 }));
    vi.stubGlobal('fetch', server);
    const incoming = message(address);
    await expect(worker.email(incoming, setup())).rejects.toThrow('server_503');
    expect(server).toHaveBeenCalledTimes(3);
    expect(incoming.setReject).not.toHaveBeenCalled();
  });
  it('слишком большое письмо отклоняется сразу и не читается', async () => {
    const server = answer('stored');
    vi.stubGlobal('fetch', server);
    const big = { ...message(address), rawSize: LETTER_MAX_BYTES + 1 };
    await worker.email(big, setup());
    expect(big.setReject).toHaveBeenCalledWith('Message is too large');
    expect(server).not.toHaveBeenCalled();
    expect(big.raw.locked).toBe(false);
  });
});
