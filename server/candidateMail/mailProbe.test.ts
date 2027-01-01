import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { takeLetter } from './mailIntake';
import { createMailProbe } from './mailProbe';
import type { CandidateMailStore } from './mailStore';
import { sweepMail } from './mailRuntime';
import { closeTestMailStores, MAIL_STORES, type TestMailStore } from './mailStoreTestKinds';

const T0 = new Date('2027-01-02T10:00:00.000Z');
const at = (minutes: number) => new Date(T0.getTime() + minutes * 60_000);
const DAY = 24 * 60;
const ADDRESS = 'probe.abcdefgh@openqareer.com';
const sender = { apiKey: 'test', from: 'letters@mail.openqareer.com', publicBaseUrl: 'https://openqareer.com' };

let kind: TestMailStore;
let store: CandidateMailStore;
let sent: { to: string[]; subject: string }[];
let mailFails: number;
const fetchImpl: typeof fetch = async (_url, init) => {
  if (mailFails > 0) {
    mailFails -= 1;
    return new Response('', { status: 500 });
  }
  sent.push(JSON.parse(String(init?.body)) as (typeof sent)[number]);
  return Response.json({ id: '1' });
};
const alert = vi.fn(async (_text: string) => true);
const run = (minutes: number, over: CandidateMailStore = store) => createMailProbe({ store: over, sender, address: ADDRESS, alert, fetchImpl })(at(minutes));
const arrive = (subject: string, minutes: number, to = ADDRESS) =>
  takeLetter({ store, accepts: () => true, probeAddress: ADDRESS }, { to, raw: Buffer.from(`Subject: ${subject}\r\n\r\ntext`), receivedAt: at(minutes) }, at(minutes));

afterAll(closeTestMailStores);

describe.each(MAIL_STORES)('пробное письмо, хранилище %s', (_name, openStore) => {
  beforeEach(async () => {
    kind = await openStore();
    store = kind.store();
    sent = [];
    mailFails = 0;
    alert.mockReset().mockResolvedValue(true);
  }, 60_000); // Первый запуск встроенной базы на загруженной машине дольше обычных 10 секунд.
  afterEach(async () => kind.close());

  it('уходит раз в сутки на свой адрес, и второй процесс его не повторяет', async () => {
    await Promise.all([run(0), run(0, kind.store())]);
    await run(DAY - 1);
    expect(sent.map(({ to }) => to)).toEqual([[ADDRESS]]);
    await run(DAY);
    expect(sent).toHaveLength(2);
    expect(sent[0].subject).not.toBe(sent[1].subject);
  });

  it('пришло — тихо, повтор тоже принят', async () => {
    await run(0);
    expect([await arrive(sent[0].subject, 1), await arrive(sent[0].subject, 2)]).toEqual(['stored', 'stored']);
    await run(61);
    expect(alert).not.toHaveBeenCalled();
  });

  it('не пришло за час — одно сообщение за сутки, дальше проба идёт снова', async () => {
    await run(0);
    await run(59);
    expect(alert).not.toHaveBeenCalled();
    await Promise.all([run(60), run(60, kind.store())]);
    await run(120);
    expect(alert).toHaveBeenCalledTimes(1);
    expect(alert.mock.calls[0][0]).not.toContain('@');
    await run(DAY);
    await arrive(sent[1].subject, DAY + 1);
    await run(DAY + 61);
    expect(alert).toHaveBeenCalledTimes(1);
  });

  it('база писем не отвечает час — сообщение раз в сутки', async () => {
    const probe = createMailProbe({ store, sender, address: ADDRESS, alert, fetchImpl });
    const broken = vi.spyOn(store, 'takeMissingProbe').mockRejectedValue(new Error('down'));
    for (const minutes of [0, 59, 60, 90]) await expect(probe(at(minutes))).rejects.toThrow('down');
    expect(alert.mock.calls.map(([text]) => text)).toEqual([expect.stringContaining('база писем не отвечает')]);
    broken.mockRestore();
    await probe(at(91));
    expect([sent.length, alert.mock.calls.length]).toEqual([1, 1]);
  });

  it('сообщение не ушло — повтор через 15 минут', async () => {
    await run(0);
    alert.mockResolvedValueOnce(false);
    await run(60);
    await run(74);
    expect(alert).toHaveBeenCalledTimes(1);
    await run(75);
    await run(90);
    expect(alert).toHaveBeenCalledTimes(2);
  });

  it('разовый сбой отправки повторяется сразу, постоянный виден через час', async () => {
    mailFails = 1;
    await run(0);
    expect(sent).toHaveLength(1);
    await arrive(sent[0].subject, 1);
    mailFails = 2;
    await expect(run(DAY)).rejects.toThrow('500');
    await run(DAY + 60);
    expect(alert).toHaveBeenCalledTimes(1);
  });

  it('чужое письмо на этот адрес и вчерашняя проба приняты, но не засчитываются', async () => {
    await run(0);
    const old = sent[0].subject;
    await run(DAY);
    expect([await arrive('Привет', DAY + 1), await arrive(old, DAY + 1)]).toEqual(['stored', 'stored']);
    await run(DAY + 60);
    expect(alert).toHaveBeenCalledTimes(2);
  });

  it('без адреса пробы обычный проход ничего не отправляет', async () => {
    const error = vi.fn();
    const deps = { store, sender, accepts: () => true, fetchImpl, log: { error } };
    await sweepMail(deps, () => T0);
    expect(sent).toEqual([]);
    await sweepMail({ ...deps, probe: () => run(0) }, () => T0);
    expect([sent.length, error.mock.calls]).toEqual([1, []]);
  });

  it('проба на обычный адрес не засчитывается', async () => {
    await run(0);
    expect(await arrive(sent[0].subject, 1, 'mail.abcdefgh@openqareer.com')).toBe('unknown');
  });
});
