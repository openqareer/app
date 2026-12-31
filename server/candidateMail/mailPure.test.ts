import { describe, expect, it } from 'vitest';
import { newMailAddress, normalizeMailAddress } from './mailAddress';
import { isSenderVerified } from './mailSenderCheck';
import { bodyMatches, headOf, signRequest, verifiedHeaders, type SignedHeaders } from './mailSignature';
import { parseLetter } from './parseLetter';
import { findVerification, withoutSecrets } from './verificationRules';

describe('адрес кандидата', () => {
  it('читаемое имя и случайный хвост; тёзки получают разные адреса', () => {
    const first = newMailAddress('Мария Соколова');
    expect(first).toMatch(/^mari[a-z]+\.sokolova\.[a-hjkmnp-z2-9]{8}@openqareer\.com$/u);
    expect(newMailAddress('Мария Соколова')).not.toBe(first);
    expect(normalizeMailAddress(first.toUpperCase())).toBe(first);
  });
  it('диакритика и апостроф уходят, непереводимое имя и пустое — нейтральные', () => {
    expect(newMailAddress("José D'Ávila")).toMatch(/^jose\.davila\./u);
    expect(newMailAddress('山田太郎')).toMatch(/^mail\./u);
    expect(newMailAddress(null)).toMatch(/^mail\./u);
  });
  it('длинное имя укладывается в 64 знака и остаётся нашим адресом', () => {
    const address = newMailAddress('Александра-Виктория Константинопольская-Преображенская');
    expect(address.split('@')[0].length).toBeLessThanOrEqual(39);
    expect(normalizeMailAddress(address)).toBe(address);
  });
  it('служебные и чужие адреса — не адреса кандидатов', () => {
    for (const value of ['support@openqareer.com', 'privacy@openqareer.com', 'a.b.k7m4x9q2@example.com', 'x', 'a@b@openqareer.com']) {
      expect(normalizeMailAddress(value)).toBeNull();
    }
  });
});

describe('подпись приёмника', () => {
  const secret = Buffer.alloc(32, 3);
  const keys = new Map([['k1', secret]]);
  const body = Buffer.from('письмо');
  const now = 1_800_000_000_000;
  const headers: SignedHeaders = {
    'x-oq-key': 'k1',
    'x-oq-timestamp': String(now),
    'x-oq-received': String(now),
    'x-oq-to': 'a',
    'x-oq-from': 'b',
    'x-oq-length': String(body.length),
    'x-oq-head': headOf(body),
  };
  const signed = (over: Partial<SignedHeaders> = {}) => ({ ...headers, 'x-oq-signature': signRequest('POST', '/p', headers, secret), ...over });

  it('верная подпись проходит, чужой путь, ключ, получатель и старое время — нет', () => {
    expect(verifiedHeaders('POST', '/p', signed(), keys, now)).toEqual(headers);
    expect(verifiedHeaders('POST', '/other', signed(), keys, now)).toBeNull();
    expect(verifiedHeaders('POST', '/p', signed({ 'x-oq-to': 'c' }), keys, now)).toBeNull();
    expect(verifiedHeaders('POST', '/p', signed({ 'x-oq-key': 'k2' }), keys, now)).toBeNull();
    expect(verifiedHeaders('POST', '/p', signed(), keys, now + 6 * 60_000)).toBeNull();
    expect(verifiedHeaders('POST', '/p', headers, keys, now)).toBeNull();
  });
  it('тело другой длины не проходит', () => {
    expect(bodyMatches(headers, body)).toBe(true);
    expect(bodyMatches(headers, Buffer.from('письмо!'))).toBe(false);
    // Та же длина, другое содержимое: подпись к чужому телу не подходит.
    expect(bodyMatches(headers, Buffer.from(body).reverse())).toBe(false);
    const big = Buffer.alloc(300 * 1_024, 'a');
    expect(headOf(big)).toBe(headOf(big.subarray(0, 256 * 1_024)));
    expect(headOf(big)).not.toBe(headOf(big.subarray(0, 256 * 1_024 - 1)));
  });
});

describe('подтверждённый отправитель', () => {
  const results = (value: string) => [{ key: 'authentication-results', value }];
  const pass = 'mx.cloudflare.net; dkim=pass header.d=ats.example; dmarc=pass header.from=ats.example policy.dmarc=reject; spf=none';
  it('верит только первому заголовку Cloudflare с dmarc=pass того же домена', () => {
    expect(isSenderVerified(results(pass), 'ats.example')).toBe(true);
    expect(isSenderVerified(results(pass), 'mail.ats.example')).toBe(true);
    expect(isSenderVerified(results(pass), 'evil-ats.example')).toBe(false);
    expect(isSenderVerified([...results('evil.example; dmarc=pass header.from=ats.example'), ...results(pass)], 'ats.example')).toBe(false);
    expect(isSenderVerified(results('mx.cloudflare.net; dmarc=fail header.from=ats.example'), 'ats.example')).toBe(false);
    expect(isSenderVerified([], 'ats.example')).toBe(false);
  });
  it('вставка в кавычках, комментарии или вторым результатом не считается', () => {
    const attacks = [
      'mx.cloudflare.net; spf=pass smtp.mailfrom="x; dmarc=pass header.from=ats.example ;"@evil.example; dmarc=none',
      'mx.cloudflare.net; spf=pass (a; dmarc=pass header.from=ats.example); dmarc=fail header.from=ats.example',
      'mx.cloudflare.net; dmarc=pass header.from=ats.example; dmarc=fail header.from=ats.example',
    ];
    for (const attack of attacks) expect(isSenderVerified(results(attack), 'ats.example')).toBe(false);
  });
});

describe('код и ссылка', () => {
  const codes = (text: string, subject = '') => findVerification({ subject, text, links: [] }).codes;
  it.each([
    ['Ваш код подтверждения: 482913', '482913'],
    ['Your verification code is 4829', '4829'],
    ['Use 123-456 as your security code', '123456'],
    ['Seu código de verificação: 77120934', '77120934'],
    ['Su código de confirmación es AB12CD', 'AB12CD'],
    ['Ihr Bestätigungscode lautet 991 223.', '991223'],
    ['Votre code de vérification : 640021', '640021'],
  ])('%s', (text, code) => expect(codes(text)).toEqual([code]));
  it('код из темы', () => expect(codes('Hello', '551204 is your verification code')).toEqual(['551204']));
  it('год, телефон, номер вакансии и письмо без слов о коде не берём', () => {
    expect(codes('Your verification code expires in 2026')).toEqual([]);
    expect(codes('Your code was sent. Call +4930123456 or see job #48291')).toEqual([]);
    expect(codes('Interview on 3 January, room 4512, ref 774512')).toEqual([]);
  });
  it('два разных кода возвращаются оба: выбирать нельзя', () => {
    expect(codes('Verification code 111222 or 333444')).toEqual(['111222', '333444']);
  });
  it('ссылка подтверждения — только https и без логина внутри', () => {
    const links = [
      { url: 'https://ats.example/verify?t=1', label: 'Confirm email' },
      { url: 'https://ats.example/jobs', label: 'More jobs' },
      { url: 'https://ats.example/confirm/77', label: 'Confirm interview' },
      { url: 'http://ats.example/verify', label: 'Confirm' },
      { url: 'https://ats.example@evil.example/verify', label: 'Confirm' },
    ];
    expect(findVerification({ subject: '', text: '', links }).links).toEqual(['https://ats.example/verify?t=1']);
  });
});

describe('разбор письма', () => {
  const letter = (headers: string[], body: string) => Buffer.from([...headers, '', body].join('\r\n'));
  it('письмо только с HTML: текст, ссылка и отправитель', async () => {
    const parsed = await parseLetter(letter([
      'Authentication-Results: mx.cloudflare.net; dmarc=pass header.from=ats.example',
      'From: Nordwind <no-reply@ats.example>', 'Subject: =?utf-8?B?0J/QvtC00YLQstC10YDQtNC40YLQtSDQv9C+0YfRgtGD?=',
      'Content-Type: text/html; charset=utf-8',
    ], '<style>a{}</style><p>Здравствуйте</p><a href="https://jobs.ats.example/confirm?a=1&amp;b=2">Подтвердить почту</a>'));
    expect(parsed).toMatchObject({ fromDomain: 'ats.example', fromName: 'Nordwind', verified: true, subject: 'Подтвердите почту' });
    expect(parsed.text).toContain('Здравствуйте');
    expect(parsed.verification.links).toEqual(['https://jobs.ats.example/confirm?a=1&b=2']);
  });
  it('два заголовка «От» — отправитель не подтверждён', async () => {
    const parsed = await parseLetter(letter([
      'Authentication-Results: mx.cloudflare.net; dmarc=pass header.from=ats.example',
      'From: a@ats.example', 'From: b@evil.example', 'Subject: x',
    ], 'text'));
    expect(parsed).toMatchObject({ fromAddress: null, verified: false });
  });
});

describe('письмо без секретов', () => {
  it.each(['AB12-CD34', '123.456', '123.456:', '123\u00a0456', '4 8 2 9 1 3', '482-913', 'K7M4X9'])('закрывает код %s', (code) => {
    expect(withoutSecrets(`Код ${code} действует`, [])).toBe('Код ••• действует');
  });
  it('оставляет от ссылки имя сайта, обычный текст не трогает', () => {
    expect(withoutSecrets('Нажмите www.site.com/reset?token=abc или https://a.example?x=1 и войдите.', [])).toBe('Нажмите www.site.com или a.example и войдите.');
  });
  it('длинное письмо закрывает быстро', () => {
    const started = performance.now();
    for (const part of ['1 ', 'a.', '1.', 'a-']) withoutSecrets(part.repeat(50_000), []);
    expect(performance.now() - started).toBeLessThan(2_000);
  });
});
