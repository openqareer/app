import cookie from '@fastify/cookie';
import Fastify from 'fastify';
import { describe, expect, it } from 'vitest';
import { AuthEmailVerificationInvalidCodeError } from '../auth/authErrors';
import {
  emailVerificationEmailText,
  emailVerificationSubject,
} from '../auth/emailVerificationEmail';
import { registerRequestLanguage } from './requestLanguage';

async function app() {
  const server = Fastify();
  registerRequestLanguage(server);
  await server.register(cookie);
  server.post('/api/v1/auth/probe', async () => ({
    text: emailVerificationEmailText('012345'),
    subject: emailVerificationSubject(),
    error: new AuthEmailVerificationInvalidCodeError().message,
  }));
  server.post('/api/v1/other/probe', async () => ({ subject: emailVerificationSubject() }));
  return server;
}

describe('guest auth language', () => {
  it('answers in English when the page says so', async () => {
    const server = await app();
    const response = await server.inject({
      method: 'POST',
      url: '/api/v1/auth/probe',
      headers: { 'x-openqareer-page-language': 'en' },
    });
    const body = response.json<{ text: string; subject: string; error: string }>();
    expect(body.subject).toBe('Your OpenQareer verification code');
    expect(body.text).toContain('Your verification code is 012345. It is valid for 15 minutes.');
    expect(body.text).toContain('Privacy policy: https://openqareer.com/en/legal/privacy');
    expect(body.error).toBe("That code doesn't match. Check the email and try again.");
  });

  it('stays Russian without the header, even with a stale language cookie', async () => {
    const server = await app();
    const response = await server.inject({
      method: 'POST',
      url: '/api/v1/auth/probe',
      headers: { cookie: 'oq_lang=en' },
    });
    expect(response.json<{ subject: string }>().subject).toBe(
      'Код подтверждения email — OpenQareer',
    );
  });

  it('ignores the header outside the guest auth routes', async () => {
    const server = await app();
    const response = await server.inject({
      method: 'POST',
      url: '/api/v1/other/probe',
      headers: { 'x-openqareer-page-language': 'en' },
    });
    expect(response.json<{ subject: string }>().subject).toBe(
      'Код подтверждения email — OpenQareer',
    );
  });
});
