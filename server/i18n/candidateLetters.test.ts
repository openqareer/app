import Fastify from 'fastify';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import type { CabinetLanguage } from '../../shared/i18n/language';
import { buildAppSignInNotifier } from '../auth/appSignInEmail';
import { buildEmailVerificationNotifier } from '../auth/emailVerificationEmail';
import { buildPasskeyAddedNotifier } from '../auth/passkeyAddedEmail';
import { buildPasswordResetNotifier } from '../auth/passwordResetEmail';
import { sendBillingRenewalReminder } from '../billing/billingReminderEmail';
import { candidateLetterLanguage } from './interfaceLanguageAccess';
import { inLanguage, registerRequestLanguage } from './requestLanguage';

const CYRILLIC = /[а-яё]/iu;
const FOREIGN: readonly CabinetLanguage[] = ['en', 'de', 'es', 'pt-BR', 'fr'];
const mail = {
  apiKey: 'test-key',
  from: 'no-reply@example.test',
  publicBaseUrl: 'https://openqareer.com',
};

interface Letter {
  readonly subject: string;
  readonly html?: string;
  readonly text?: string;
}

async function letter(
  language: CabinetLanguage,
  send: (fetchImpl: typeof fetch) => Promise<void>,
): Promise<Letter> {
  const fetchImpl = vi.fn(async (_url: unknown, _init?: RequestInit) => new Response('{}'));
  await inLanguage(language, () => send(fetchImpl as unknown as typeof fetch));
  return JSON.parse(String(fetchImpl.mock.calls[0]![1]!.body)) as Letter;
}

const LETTERS: Readonly<Record<string, (fetchImpl: typeof fetch) => Promise<void>>> = {
  'код подтверждения почты': (fetchImpl) =>
    buildEmailVerificationNotifier({ apiKey: mail.apiKey, from: mail.from, fetchImpl })({
      candidateId: 'candidate-1',
      email: 'anna@example.test',
      displayName: 'Anna',
      code: '123456',
      expiresAt: '2026-12-22T12:00:00.000Z',
    }),
  'вход в приложение': (fetchImpl) =>
    buildAppSignInNotifier({ ...mail, fetchImpl })({
      email: 'anna@example.test',
      displayName: 'Anna',
      deviceLabel: 'Приложение OpenQareer · Mac',
      at: new Date('2026-11-22T22:30:00.000Z'),
    }),
  'новый ключ входа': (fetchImpl) =>
    buildPasskeyAddedNotifier({ ...mail, fetchImpl })({
      email: 'anna@example.test',
      displayName: null,
      passkeyId: 'key-1',
      deviceLabel: 'MacBook · приложение OpenQareer',
    }),
  'сброс пароля': (fetchImpl) =>
    buildPasswordResetNotifier({ ...mail, fetchImpl })({
      email: 'anna@example.test',
      displayName: 'Anna',
      token: 'oqr_test',
    }),
  'списание за тариф': (fetchImpl) =>
    sendBillingRenewalReminder(
      { ...mail },
      {
        email: 'anna@example.test',
        timezone: 'Europe/Berlin',
        username: 'anna',
        interfaceLanguage: null,
        planId: 'pro',
        periodEnd: '2026-12-24T10:00:00.000Z',
        currency: 'USD',
        priceMinor: 3_900,
      },
      fetchImpl,
    ),
};

describe('B845: письма кандидату на языке аккаунта', () => {
  beforeAll(() => registerRequestLanguage(Fastify()));

  for (const [name, send] of Object.entries(LETTERS)) {
    it.each(FOREIGN)(`${name}: %s без русского текста`, async (language) => {
      const { subject, html = '', text = '' } = await letter(language, send);
      expect(`${subject}\n${html}\n${text}`).not.toMatch(CYRILLIC);
      if (html) expect(html).toContain(`<html lang="${language}">`);
    });
  }

  it.each([
    ['ru', '/reset-password?', '/legal/privacy'],
    ['en', '/en/reset-password?', '/en/legal/privacy'],
    ['de', '/de/reset-password?', '/en/legal/privacy'],
    ['es', '/es/reset-password?', '/en/legal/privacy'],
    ['pt-BR', '/pt-br/reset-password?', '/en/legal/privacy'],
    ['fr', '/fr/reset-password?', '/en/legal/privacy'],
  ] as const)('сброс пароля: %s ведёт на готовые страницы', async (language, reset, policy) => {
    const { html } = await letter(language, LETTERS['сброс пароля']!);
    expect(html).toContain(`https://openqareer.com${reset}`);
    expect(html).toContain(`https://openqareer.com${policy}`);
  });

  it.each(Object.keys(LETTERS))(
    '%s по-английски: страницы сайта на /en, без рублей',
    async (name) => {
      const { subject, html = '', text = '' } = await letter('en', LETTERS[name]!);
      const sent = `${subject}\n${html}\n${text}`;
      // Кабинет (/app) языка в адресе не носит: он берётся из аккаунта.
      for (const [, path] of sent.matchAll(/https:\/\/openqareer\.com([^"'\s<]*)/gu))
        expect(path).toMatch(/^\/(en|app)\//u);
      expect(sent).not.toMatch(/₽|руб|RUB/u);
    },
  );

  it('по-английски сумма списания в долларах', async () => {
    const { text } = await letter('en', LETTERS['списание за тариф']!);
    expect(text).toContain('$39');
  });

  it('русское письмо о списании прежнее', async () => {
    const { subject, text } = await letter('ru', LETTERS['списание за тариф']!);
    expect(subject).toBe('Списание за тариф Pro 24 декабря 2026 г. в 11:00');
    expect(text).toBe(
      [
        'Здравствуйте.',
        '',
        'Списание за тариф Pro запланировано на 24 декабря 2026 г. в 11:00. Сумма — $39.',
        'Автопродление можно отключить в OpenQareer в разделе «Подписка и оплата». При отмене доступ останется до конца оплаченного периода.',
        'https://openqareer.com/app/account/billing',
      ].join('\n'),
    );
  });
});

describe('B845: язык письма вне запроса', () => {
  const config = {
    cabinetB640Usernames: ['anna'],
    englishUsernames: ['anna'],
  };
  const language = (username: string) =>
    candidateLetterLanguage(
      {
        config,
        authService: { getCandidateLanguage: async () => ({ username, interfaceLanguage: 'de' }) },
      },
      'candidate-1',
    );

  it('берёт выбор аккаунта, только если язык ему открыт', async () => {
    expect(await language('anna')).toBe('de');
    expect(await language('boris')).toBe('ru');
  });

  it('под «*» невыпущенный язык письма заменяется английским', async () => {
    const everyone = { cabinetB640Usernames: ['*'], englishUsernames: ['*'] };
    const authService = {
      getCandidateLanguage: async () => ({
        username: 'anna',
        interfaceLanguage: 'de' as const,
      }),
    };
    expect(await candidateLetterLanguage({ config: everyone, authService }, 'candidate-1')).toBe(
      'en',
    );
  });

  it('сбой чтения оставляет русский', async () => {
    const authService = { getCandidateLanguage: () => Promise.reject(new Error('down')) };
    expect(await candidateLetterLanguage({ config, authService }, 'candidate-1')).toBe('ru');
  });
});

describe('B845: время входа в письме', () => {
  beforeAll(() => registerRequestLanguage(Fastify()));

  it('вне русского кабинета — UTC, а не Москва', async () => {
    const { html = '' } = await letter('en', LETTERS['вход в приложение']!);
    expect(html).toContain('10:30 PM UTC');
    expect(html).not.toContain('Moscow');
  });
});
