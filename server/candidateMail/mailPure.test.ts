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

describe('похоже на вход, но не наверняка', () => {
  const found = (text: string, links: Parameters<typeof findVerification>[0]['links'] = []) => findVerification({ subject: '', text, links });
  const HIDDEN = { codes: [], links: [], maybeAccess: true };
  it.each([
    'Your Workday code: 482913', 'Your Booking.com careers code: 482913', 'Your Workday code:482913', 'Your Workday code: k7m4x9', 'Your Workday code #482913', 'Your Workday code: 482 913', 'Your Workday code: G-482913', 'Your Workday code: AB12-CD34', 'Your Workday code: 4 8 2 9 1 3', 'Your Workday\n   code:\n\n482913', 'Ваш новый Workday код: 482913', 'Su nuevo código: 482913', 'Seu novo código: 482913',
    'Ihr Workday-Code: 482913', 'Ihr neuer Workday Code: 482913', 'Votre nouveau code : 482913',
  ])('только закрывает: %s', (text) => expect(found(text)).toMatchObject(HIDDEN));
  it.each([
    'Your zip code 94105', 'Your office postal code is 94105', 'Your country code 0049', 'Your new promo code 482913', 'Your source code, 4829 lines', 'Your job code 482913',
    'Ваш новый почтовый код 101000', 'Ваш новый код вакансии 482913', 'Su nuevo código postal 28001', 'Seu novo código da vaga 482913', 'Ihr Dress-Code 4829',
    'Votre nouveau code postal 75001', 'Your Workday code is on its way', 'Your team will code, salary 120000', 'Your Workday code of conduct, full-time, see you on 12 May',
  ])('не трогает: %s', (text) => expect(found(text).maybeAccess).toBe(false));
  it.each([
    ['https://ats.example/login?token=a1b2c3', ''], ['https://ats.example/users/sign_in?auth_code=a1b2c3', ''], ['https://click.ats.example/x9Kd82mQpL04zRtY71bW', 'Sign in'],
    ['https://click.ats.example/ls?upn=x9Kd82mQpL04zRtY71bW', 'Войти в кабинет'], ['http://ats.example/magic-link/6f1c7c2e-3b8a-4c1e-9d55-2a7b0e4f9a11', ''],
    ['https://ats.example/a?token=a1b2c3', 'Einloggen'], ['https://ats.example/a?token=a1b2c3', 'Se connecter'], ['https://ats.example/a?token=a1b2c3', 'Iniciar sesión'],
    ['https://ats.example/weblogin?token=a1b2c3', ''], ['https://ats.example/memberLogin?code=a1b2c3', ''], ['https://ats.example/storeSignIn?token=a1b2c3', ''], ['https://ats.example/user-log-in?token=a1b2c3', ''],
  ])('ссылка входа с секретом: %s «%s»', (url, label) => expect(found('', [{ url, label }])).toMatchObject(HIDDEN));
  it.each([
    ['https://ats.example/unsubscribe?token=a1b2c3', 'Unsubscribe'], ['https://ats.example/book?token=x9Kd82mQpL04zRtY71bW', 'Choose interview time'],
    ['https://ats.example/login', 'Sign in'], ['https://ats.example/login?next=/jobs/senior-product-manager-berlin-2027', 'Log in'], ['https://ats.example/a?token=a1b2c3', 'Входящие заявки'],
    ['https://ats.example/design-in-berlin?code=abcd1234', ''], ['https://ats.example/blogin?code=abcd1234', ''], ['https://ats.example/a?code=abcd1234', 'Our blog in German'],
    ['https://ats.example/catalog-in-pdf?code=abcd1234', ''], ['https://ats.example/a?code=abcd1234', 'Assign in one step'],
  ])('обычная ссылка: %s «%s»', (url, label) => expect(found('', [{ url, label }]).maybeAccess).toBe(false));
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
  const NOTHING = { codes: [], links: [], mentionsCode: false, maybeAccess: false };
  const shown = (text: string, links: Parameters<typeof findVerification>[0]['links'] = []) =>
    withoutSecrets(text, findVerification({ subject: '', text, links }));
  const access = { url: 'https://ats.example/verify?t=9f3a', label: 'Confirm your account' };
  it('приглашение на интервью с кодом: дата, время и телефон на месте', () => {
    expect(shown('Confirm your account: https://ats.example/verify?t=9f3a\nYour verification code is 482913. Interview: January 12, 2027 at 3:30 PM (GMT+3), call +44 20 7946 0958.\nhttps://zoom.us/j/9912345678?pwd=a1b2', [access]))
      .toBe('Confirm your account: ats.example\nYour verification code is •••. Interview: January 12, 2027 at 3:30 PM (GMT+3), call +44 20 7946 0958.\nhttps://zoom.us/j/9912345678?pwd=a1b2');
    expect(shown('Подтвердите почту: https://ats.example/verify?t=9f3a\nВаш код подтверждения: 482 913. Интервью 12 января 2027 в 14:30–15:00 (МСК+2) или 13.01.2027, телефон +7 (495) 123-45-67 или 8 800 555-35-35.', [access]))
      .toBe('Подтвердите почту: ats.example\nВаш код подтверждения: •••. Интервью 12 января 2027 в 14:30–15:00 (МСК+2) или 13.01.2027, телефон +7 (495) 123-45-67 или 8 800 555-35-35.');
  });
  it.each(['2027', '12.34.56', '12 34 56', '2027-012', '8 123 456', '99:99', '20270112', '4829 1307'])('похожее на дату или телефон, но не они: %s', (code) => {
    expect(withoutSecrets(`Код ${code} действует`, NOTHING)).toBe('Код ••• действует');
  });
  it.each([
    '2027-01-12T14:30:00Z', '2027/01/12', '12-Jan-2027', '1/12/27', '13.01.27', '2-3pm', '14:30МСК', '10:00 - 11:30', '3 марта', '5 de enero de 2027',
    '415-555-2671', '1-800-555-1234', '89161234567', '8 (495) 123-45-67', '+49 30 1234567 89',
    'https://meet.google.com/abc-defg-hij', '(https://us02web.zoom.us/j/99123?pwd=a1).', 'https://calendly.com/nordwind/interview-30min',
  ])('остаётся: %s', (detail) => {
    expect(withoutSecrets(`Ждём вас ${detail} и до связи`, NOTHING)).toBe(`Ждём вас ${detail} и до связи`);
  });
  it.each([
    '<https://zoom.us/j/1><https://ats.example/reset?token=a1b2>', 'https://zoom.us/j/1|https://ats.example/reset?token=a1b2', 'https://zoom.us/signup_invite?code=a1b2',
    'https://zoom.us/account?zak=a1b2', 'https://zoom.us/j/1?zak=a1b2', 'https://calendly.com/users/confirmation?confirmation_token=a1b2',
  ])('не ссылка на встречу: %s', (link) => {
    expect(withoutSecrets(`Откройте ${link} сейчас`, NOTHING)).not.toContain('a1b2');
  });
  it('дата внутри ссылки не открывает её хвост; ссылка на встречу с признаками входа закрыта', () => {
    expect(withoutSecrets('https://a.example/2027-01-12/token и https://zoom.us.evil.example/j/1', NOTHING)).toBe('a.example и zoom.us.evil.example');
    const zoom = { url: 'https://zoom.us/activate?code=abc', label: 'Activate' };
    expect(shown('https://zoom.us/activate?code=abc', [zoom])).toBe('zoom.us');
  });
  it.each(['AB12-CD34', '123.456', '123.456:', '123\u00a0456', '4 8 2 9 1 3', '482-913', 'K7M4X9'])('закрывает код %s', (code) => {
    expect(withoutSecrets(`Код ${code} действует`, NOTHING)).toBe('Код ••• действует');
  });
  it('оставляет от ссылки имя сайта, обычный текст не трогает', () => {
    expect(withoutSecrets('Нажмите www.site.com/reset?token=abc или https://a.example?x=1 и войдите.', NOTHING)).toBe('Нажмите www.site.com или a.example и войдите.');
  });
  it('длинное письмо закрывает быстро', () => {
    const codes = Array.from({ length: 4_000 }, (_, index) => String(100_000 + index));
    const started = performance.now();
    withoutSecrets(`${codes.join(' ')} ${'1pm '.repeat(18_000)}`, { ...NOTHING, codes, mentionsCode: true });
    for (const part of ['1 ', 'a.', '1.', 'a-', '1 (', '+1 ', 'may ', '12:30 ', 'https://zoom.us/j/1 ']) withoutSecrets(part.repeat(50_000), NOTHING);
    for (const part of ['your ', 'your a ', 'your a.a ', 'ihr a-', 'votre a ']) findVerification({ subject: '', text: part.repeat(50_000), links: [] });
    for (const start of ['your a', 'ihr a', 'votre a', 'ваш а', 'su a']) findVerification({ subject: '', text: `${start}${' '.repeat(19_900)}x`, links: [] });
    expect(performance.now() - started).toBeLessThan(2_000);
  });
});
