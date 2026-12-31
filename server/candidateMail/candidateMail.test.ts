import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { isSafeAttachment } from './attachmentSafety';
import { forwardDue, fullLetter } from './mailForward';
import { takeLetter } from './mailIntake';
import type { CandidateMailStore, MailClaim } from './mailStore';
import { closeTestMailStores, MAIL_STORES, type TestMailStore } from './mailStoreTestKinds';
import { parseLetter } from './parseLetter';

const T0 = new Date('2027-01-02T10:00:00.000Z');
const at = (minutes: number) => new Date(T0.getTime() + minutes * 60_000);
const DAY = 24 * 60;
const letter = (body: string, options: { domain?: string; dmarc?: string; subject?: string } = {}) => {
  const domain = options.domain ?? 'ats.example';
  return Buffer.from([
    `Authentication-Results: mx.cloudflare.net; dmarc=${options.dmarc ?? 'pass'} header.from=${domain}`,
    `From: Nordwind <no-reply@${domain}>`, `Subject: ${options.subject ?? 'Hello'}`, '', body,
  ].join('\r\n'));
};
const sender = { apiKey: 'test', from: 'letters@mail.openqareer.com', publicBaseUrl: 'https://openqareer.com' };

let kind: TestMailStore;
let store: CandidateMailStore;
let address: string;
const open = (candidateId: string) =>
  store.openMailbox({ candidateId, personalEmail: `${candidateId}@example.com`, language: 'ru', displayName: 'Мария Соколова' }, T0);
const claimFor = (host = 'jobs.nordwind.example', company = 'Nordwind'): Promise<MailClaim> =>
  store.createClaim({ candidateId: 'c1', deviceHash: 'd1', host, company, platform: 'ukg_pro' }, T0, at(30));
const take = (raw: Buffer, minutes = 1, sendersOf?: (platform: string) => readonly string[]) =>
  takeLetter({ store, accepts: () => true, sendersOf }, { to: address, raw, receivedAt: at(minutes) }, at(minutes));
const known = () => ['ats.example'];
const okFetch = () => vi.fn(async () => new Response('{"id":"1"}'));
const bodyOf = (call: ReturnType<typeof okFetch>, index = 0) =>
  JSON.parse(String((call.mock.calls[index] as unknown as [string, RequestInit])[1].body)) as Record<string, unknown>;
const keyOf = (call: ReturnType<typeof okFetch>) =>
  new Headers((call.mock.calls[0] as unknown as [string, RequestInit])[1].headers).get('Idempotency-Key');
const forward = (fetchImpl: typeof fetch, minutes: number, onError = vi.fn()) =>
  forwardDue({ store, sender, accepts: () => true, fetchImpl, onError }, () => at(minutes));

afterAll(closeTestMailStores);

describe.each(MAIL_STORES)('письма, хранилище %s', (_name, openStore) => {
  beforeEach(async () => {
    kind = await openStore();
    store = kind.store();
    address = (await open('c1')).address;
  }, 60_000); // Первый запуск встроенной базы на загруженной машине дольше обычных 10 секунд.
  afterEach(async () => kind.close());

  describe('адрес', () => {
    it('один на кандидата; после стирания не достаётся другому', async () => {
      expect((await open('c1')).address).toBe(address);
      expect((await open('c2')).address).not.toBe(address);
      await store.purge('c1');
      expect(await store.mailboxByAddress(address)).toBeNull();
      expect(await take(letter('x'))).toBe('unknown');
      expect((await open('c1')).address).not.toBe(address);
    });
    it('закрытый кабинет и отозванное согласие письма не принимают', async () => {
      const result = await takeLetter({ store, accepts: () => false }, { to: address, raw: letter('x'), receivedAt: T0 }, T0);
      expect(result).toBe('closed');
      expect(await store.letters('c1')).toEqual([]);
    });
  });

  describe('код для регистрации', () => {
    const code = letter('Your verification code is 482913');
    it('отправитель прислал то же письмо ещё раз с другими служебными заголовками: регистрация не останавливается', async () => {
      const claim = await claimFor();
      const again = Buffer.concat([Buffer.from('Received: from b by c; второй раз\r\nARC-Seal: i=1;\r\n b=xyz\r\n'), code]);
      expect([await take(code, 1, known), await take(again, 2, known)]).toEqual(['stored', 'duplicate']);
      expect(await store.claim('c1', claim.id)).toMatchObject({ state: 'found', secret: { kind: 'code', value: '482913' } });
      expect(await take(letter('Your verification code is 482914'), 3, known)).toBe('stored');
      // Номер письма задаёт отправитель: одного его для повтора мало.
      const numbered = (text: string) => Buffer.concat([Buffer.from('Message-ID: <1@ats.example>\r\n'), letter(text)]);
      expect([await take(numbered('first'), 4, known), await take(numbered('second'), 5, known), await take(numbered('second'), 6, known)])
        .toEqual(['stored', 'stored', 'duplicate']);
    });
    it('похоже на код или вход по ссылке: в кабинете закрыто, приложение само ничего не берёт', async () => {
      const claim = await claimFor();
      const texts = ['Your Workday code: 482913', 'Continue: https://jobs.nordwind.example/login?token=a1b2c3'];
      for (const [index, text] of texts.entries()) expect(await take(letter(text), index + 1, known)).toBe('stored');
      expect(await store.claim('c1', claim.id)).toMatchObject({ state: 'waiting', secret: null });
      const shown = await store.letters('c1');
      expect(shown.map(({ kind: letterKind, text }) => [letterKind, text]).sort()).toEqual([
        ['letter', 'Continue: jobs.nordwind.example'], ['letter', 'Your Workday code: •••'],
      ]);
    });
    it('зарплата и запись на интервью остаются: отписка с параметром token письмо не закрывает', async () => {
      const text = 'Salary 120000 EUR. Your zip code 94105. Book: https://ats.example/book?token=a1b2c3 Unsubscribe: https://ats.example/u?token=d4e5f6 Site: https://ats.example/login';
      expect(await take(letter(text), 1, known)).toBe('stored');
      expect((await store.letters('c1'))[0]).toMatchObject({ kind: 'letter', text });
    });
    it('известный отправитель: код найден; после использования стёрт и письмо не пересылается', async () => {
      const claim = await claimFor();
      expect(await take(code, 1, known)).toBe('stored');
      const found = await store.claim('c1', claim.id);
      expect(found).toMatchObject({ state: 'found', secret: { kind: 'code', value: '482913' }, senderDomain: 'ats.example' });
      await store.finishClaim(found!, true, at(2));
      expect(await store.claim('c1', claim.id)).toMatchObject({ state: 'closed', secret: null });
      expect(await store.accounts('c1')).toMatchObject([{ host: 'jobs.nordwind.example', senderDomain: 'ats.example' }]);
      const fetchImpl = okFetch();
      expect(await forward(fetchImpl, 20)).toBe(0);
      expect(fetchImpl).not.toHaveBeenCalled();
    });
    it('незнакомый отправитель ждёт подтверждения человека', async () => {
      const claim = await claimFor();
      await take(code);
      expect((await store.claim('c1', claim.id))?.state).toBe('review');
      expect(await store.acceptReview('c2', claim.id, at(2), at(12))).toBe(false);
      expect(await store.acceptReview('c1', claim.id, at(2), at(12))).toBe(true);
      expect((await store.claim('c1', claim.id))?.state).toBe('found');
    });
    it('два разных письма с кодом останавливают регистрацию, повтор того же — нет', async () => {
      const claim = await claimFor();
      await take(code, 1, known);
      expect(await take(code, 2, known)).toBe('duplicate');
      expect((await store.claim('c1', claim.id))?.state).toBe('found');
      await take(letter('Your verification code is 111222'), 3, known);
      expect(await store.claim('c1', claim.id)).toMatchObject({ state: 'conflict', secret: null });
    });
    it('не берём код из неподтверждённого, раннего и чужого письма', async () => {
      const claim = await claimFor();
      await take(letter('Your verification code is 111333', { dmarc: 'fail' }), 1, known);
      await takeLetter({ store, accepts: () => true, sendersOf: known }, { to: address, raw: code, receivedAt: at(-1) }, at(1));
      await take(letter('Your verification code is 555666', { domain: 'evil.example' }), 1, known);
      expect((await store.claim('c1', claim.id))?.state).toBe('waiting');
    });
    it('ссылка годится только на тот же сайт', async () => {
      const claim = await claimFor();
      await take(letter('Verify email: https://other.example/verify?t=1'), 1, known);
      expect((await store.claim('c1', claim.id))?.state).toBe('waiting');
      await take(letter('Verify email: https://jobs.nordwind.example/verify?t=1'), 2, known);
      expect((await store.claim('c1', claim.id))?.secret).toEqual({ kind: 'link', value: 'https://jobs.nordwind.example/verify?t=1' });
    });
    it('две открытые регистрации с незнакомым отправителем: не угадываем', async () => {
      const [first, second] = [await claimFor(), await claimFor('jobs.arka.example', 'Арка')];
      await take(code);
      expect((await store.claim('c1', first.id))?.state).toBe('waiting');
      expect((await store.claim('c1', second.id))?.state).toBe('waiting');
    });
    it('через 30 минут код стёрт', async () => {
      const claim = await claimFor();
      await take(code, 1, known);
      await store.expire(at(31));
      expect(await store.claim('c1', claim.id)).toMatchObject({ state: 'closed', secret: null });
    });
  });

  describe('письма в кабинете и пересылка', () => {
    const withAccount = async () => store.finishClaim(await claimFor('ats.example'), true, T0);
    it('код и ссылка входа в кабинете не видны', async () => {
      await take(letter('Your verification code is 482913', { subject: '482913 is your code' }));
      const [shown] = await store.letters('c1');
      expect(shown).toMatchObject({ kind: 'access', subject: '••• is your code', text: 'Your verification code is •••' });
    });
    it('неподтверждённое письмо со ссылкой видно без ссылки, исходник цел', async () => {
      await take(letter('Activate account: https://ats.example/activate?t=secret', { dmarc: 'fail' }));
      expect((await store.letters('c1'))[0]).toMatchObject({ verified: false, text: 'Activate account: ats.example' });
    });
    it('письмо, которое не разобрать, сохраняется, а не возвращается ошибкой', async () => {
      const nested = Array.from({ length: 300 }, (_, i) => `Content-Type: multipart/mixed; boundary=b${i}\r\n\r\n--b${i}\r\n`).join('');
      expect(await take(Buffer.from(`From: a@ats.example\r\n${nested}`))).toBe('stored');
      expect(await store.letters('c1')).toMatchObject([{ verified: false, fromAddress: null }]);
    });
    it('пока отправитель не подтверждён, его письмо с кодом целиком не пересылается', async () => {
      await claimFor();
      await take(letter('Your verification code is 482913. Откройте вложение'));
      const fetchImpl = okFetch();
      expect(await forward(fetchImpl, 12)).toBe(1);
      expect(JSON.stringify(bodyOf(fetchImpl))).not.toMatch(/482913|вложение/u);
    });
    it('отправитель подтверждён, но код не понадобился — письмо уходит целиком', async () => {
      const claim = await claimFor();
      await take(letter('Your verification code is 482913'));
      const noticed = okFetch();
      await forward(noticed, 11.5);
      await store.acceptReview('c1', claim.id, at(12), at(22));
      const fetchImpl = okFetch();
      expect(await forward(fetchImpl, 21)).toBe(0);
      expect(await forward(fetchImpl, 23)).toBe(1);
      expect(bodyOf(fetchImpl).text).toContain('482913');
      expect(keyOf(fetchImpl)).not.toBe(keyOf(noticed));
    });
    it('код записан незнакомо: письмо остаётся обычным, но число закрыто', async () => {
      await claimFor();
      await take(letter('Your verification code: G-482913. Interview on 12 January 2027 at 14:30'));
      const [shown] = await store.letters('c1');
      expect(shown.kind).toBe('letter');
      expect(shown.text).toContain('G-•••. Interview on 12 January 2027 at 14:30');
    });
    it('отправитель подтверждён, пока уходило уведомление: письмо целиком не теряется', async () => {
      const claim = await claimFor();
      await take(letter('Your verification code is 482913'));
      const slow = vi.fn(async () => {
        await store.acceptReview('c1', claim.id, at(11), at(21));
        return new Response('{}');
      });
      await forward(slow, 11);
      const fetchImpl = okFetch();
      expect(await forward(fetchImpl, 22)).toBe(1);
      expect(bodyOf(fetchImpl).text).toContain('482913');
    });
    it('исходники сверх предела не хранятся, текст письма остаётся', async () => {
      const small = kind.store({ unverified: 1_500, verified: 1_500, full: 1_500 });
      for (const [index, tail] of ['1', '2'].entries()) {
        const raw = letter(`${'x'.repeat(1_000)}${tail}`, { dmarc: 'fail' });
        await takeLetter({ store: small, accepts: () => true }, { to: address, raw, receivedAt: at(index) }, at(index));
      }
      expect(await kind.rawKept()).toEqual([true, false]);
      expect(await store.letters('c1')).toHaveLength(2);
    });
    it('неподтверждённый домен не становится доверенным после регистрации', async () => {
      const claim = await claimFor();
      await take(letter('Your verification code is 482913'));
      await store.finishClaim((await store.claim('c1', claim.id))!, true, at(2));
      expect(await store.accounts('c1')).toMatchObject([{ senderDomain: null }]);
    });
    it('письмо компании уходит целиком на личную почту, ответ — работодателю', async () => {
      await withAccount();
      await take(letter('Приглашаем на интервью'));
      const fetchImpl = okFetch();
      expect(await forward(fetchImpl, 2)).toBe(1);
      expect(bodyOf(fetchImpl)).toMatchObject({ to: ['c1@example.com'], reply_to: 'no-reply@ats.example', from: '"Nordwind ats.example (через OpenQareer)" <letters@mail.openqareer.com>' });
      expect(bodyOf(fetchImpl).text).toContain('Приглашаем на интервью');
      expect(await forward(fetchImpl, 3)).toBe(0);
    });
    it('незнакомый отправитель: только уведомление; неподтверждённый — ничего', async () => {
      await take(letter('Пришлите паспорт', { domain: 'evil.example' }));
      await take(letter('Срочно', { dmarc: 'none' }));
      const fetchImpl = okFetch();
      expect(await forward(fetchImpl, 2)).toBe(1);
      expect(JSON.stringify(bodyOf(fetchImpl))).not.toMatch(/паспорт|evil/u);
      expect((await store.letters('c1')).map((item) => item.verified).sort()).toEqual([false, true]);
    });
    it('почта не ушла — повтор позже; через 7 дней исходник стёрт', async () => {
      await withAccount();
      await take(letter('Привет'));
      const failing = vi.fn(async () => new Response('', { status: 500 }));
      const onError = vi.fn();
      expect(await forward(failing, 2, onError)).toBe(0);
      expect(onError).toHaveBeenCalledOnce();
      expect(await forward(okFetch(), 2.5)).toBe(0);
      await store.expire(at(8 * DAY));
      expect(await forward(okFetch(), 8 * DAY)).toBe(0);
      expect(await store.letters('c1')).toHaveLength(1);
    });
    it('удалённое письмо не возвращается повтором; через год письма нет', async () => {
      await take(letter('Привет'));
      const [shown] = await store.letters('c1');
      expect(await store.deleteLetter('c2', shown.id, at(2))).toBe(false);
      expect(await store.deleteLetter('c1', shown.id, at(2))).toBe(true);
      expect(await take(letter('Привет'), 3)).toBe('duplicate');
      expect(await store.letters('c1')).toEqual([]);
      await take(letter('Второе'), 4);
      await store.expire(at(366 * DAY));
      expect(await store.letters('c1')).toEqual([]);
    });
    it('поток писем ограничен', async () => {
      const count = vi.spyOn(store, 'usage').mockResolvedValue({ letters: 50, textBytes: 0 });
      expect(await take(letter('a', { dmarc: 'fail' }))).toBe('overflow');
      expect(await take(letter('b'))).toBe('stored');
      expect(await forward(okFetch(), 2)).toBe(0);
      count.mockResolvedValue({ letters: 200, textBytes: 0 });
      expect(await take(letter('c'))).toBe('overflow');
      await withAccount();
      expect(await take(letter('d'))).toBe('stored');
    });
    it('полный ящик хранит начало письма; объём текстов считается по всему ящику', async () => {
      await take(letter('я'.repeat(5_000)));
      const { letters, textBytes } = await store.usage('c1', at(DAY), true);
      expect(letters).toBe(0);
      expect(textBytes).toBeGreaterThan(5_000);
      vi.spyOn(store, 'usage').mockResolvedValue({ letters: 1, textBytes: 50_000_000 });
      await take(letter('ю'.repeat(5_000)), 2);
      expect((await store.letters('c1'))[0].text).toHaveLength(1_000);
    });
    it('программы и закрытые архивы не пересылаются, об этом сказано', async () => {
      const zip = (name: string, flags = 0) => {
        const entry = Buffer.alloc(46 + name.length);
        Buffer.from([0x50, 0x4b, 1, 2]).copy(entry);
        entry.writeUInt16LE(flags, 8);
        entry.writeUInt16LE(name.length, 28);
        entry.write(name, 46);
        return Buffer.concat([Buffer.from('PK\x03\x04'), entry]);
      };
      const safe = (name: string, content = Buffer.from('x')) => isSafeAttachment({ name, content });
      expect([safe('offer.pdf'), safe('a.zip', zip('task.pdf')), safe('invite.ics')]).toEqual([true, true, true]);
      expect([safe('a.exe'), safe('a.pdf.scr '), safe('a.rar'), safe('a.pdf', Buffer.from('MZ')), safe('a.zip', zip('run.js')), safe('a.zip', zip('a.pdf', 1)), safe('a.zip', Buffer.from('PK')), safe('a.pdf', Buffer.concat([Buffer.from('x'), zip('run.js')])), safe('a.zip', zip('.'.repeat(60_000)))]).not.toContain(true);
      const parsed = { ...(await parseLetter(letter('x'))), attachments: [{ name: 'run.exe', contentType: '', content: Buffer.from('MZ') }] };
      const mail = fullLetter(sender, (await store.mailbox('c1'))!, parsed);
      expect(mail.attachments).toBeUndefined();
      expect(mail.text).toContain('run.exe');
    });
  });

  describe('закрытие писем и сторож', () => {
    it('закрытые письма не пересылаются и не дают кодов; открывает только верный код', async () => {
      const claim = await claimFor();
      await take(letter('Привет'));
      await store.lock('c1', at(1));
      await store.refreshMailbox('c1', 'admin@example.com', 'ru');
      expect((await store.mailbox('c1'))?.personalEmail).toBe('c1@example.com');
      expect((await store.claim('c1', claim.id))?.state).toBe('closed');
      expect(await forward(okFetch(), 2)).toBe(0);
      expect(await store.startUnlock('c1', 'right', at(1), at(15))).toBe(true);
      expect(await store.finishUnlock('c1', 'wrong', 'new@example.com', at(2))).toBe(false);
      expect(await store.finishUnlock('c1', 'right', 'new@example.com', at(16))).toBe(false);
      expect(await store.finishUnlock('c1', 'right', 'new@example.com', at(3))).toBe(true);
      expect(await store.mailbox('c1')).toMatchObject({ locked: false, personalEmail: 'new@example.com' });
      expect(await forward(okFetch(), 4)).toBe(1);
    });
    it('пять неверных кодов гасят верный', async () => {
      await store.lock('c1', T0);
      await store.startUnlock('c1', 'right', T0, at(15));
      for (let attempt = 0; attempt < 5; attempt += 1) await store.finishUnlock('c1', 'wrong', 'x', at(1));
      expect(await store.finishUnlock('c1', 'right', 'x', at(1))).toBe(false);
    });
    it('код нельзя подбирать, запрашивая новые: раз в минуту и пять в сутки', async () => {
      await store.lock('c1', T0);
      const ask = (minutes: number) => store.startUnlock('c1', 'x', at(minutes), at(minutes + 15));
      expect([await ask(0), await ask(0.5)]).toEqual([true, false]);
      expect([await ask(1), await ask(2), await ask(3), await ask(4), await ask(5)]).toEqual([true, true, true, true, false]);
      await store.lock('c1', at(6));
      expect([await ask(7), await ask(DAY + 1)]).toEqual([false, true]);
    });
  });
});
