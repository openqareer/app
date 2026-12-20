import Fastify, { type FastifyInstance } from 'fastify';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  forgetAccounts, lookupAccount, registerAccountContext, runWithAccount, warmAccount, type AccountReader,
} from './accountContext';
import type { CandidateAccount } from './candidateAccount';
import { gateAccess } from './gateBilling';

const PERIOD = { startedAt: '2026-12-01T00:00:00.000Z', endsAt: '2027-01-01T00:00:00.000Z' };
const account = (plan: CandidateAccount['plan']): CandidateAccount => ({
  userId: `u-${plan}`, username: `u-${plan}`, plan, unlimited: plan === 'max', exempt: false,
  llmAccess: plan !== 'free', period: PERIOD, calendarMonth: true,
});

const apps: FastifyInstance[] = [];
afterEach(async () => { for (const app of apps.splice(0)) await app.close(); });

const withdraw = vi.fn();
const repository = { withAccount: (known: CandidateAccount | null) => ({ ladder: { plan: known?.plan ?? 'free' }, consultation: {} }) };
const postgresDeps = {
  config: { billingEnforcement: true, usersDatabase: { kind: 'postgres', urls: [] } },
  billingRepository: repository,
} as never;
const sqliteDeps = { config: { billingEnforcement: true }, billingRepository: { ladder: { plan: 'sqlite' }, consultation: {} } } as never;

function plan(access: ReturnType<typeof gateAccess>): string {
  return access.kind === 'ready' ? String((access.billing.ladder as unknown as { plan: string }).plan) : access.kind;
}

/** Настоящий сервер: `/who/:id` как кандидатский обработчик (читает аккаунт при входе и спрашивает ворота). */
async function server(reader: AccountReader | undefined, delayMs = 0) {
  const app = Fastify();
  registerAccountContext(app, () => reader);
  const outcome = { after: '' as string, later: '' as string };
  app.get('/who/:id', async (request) => {
    const { id } = request.params as { id: string };
    await warmAccount(id);
    await new Promise((resolve) => setTimeout(resolve, delayMs));
    const second = await (async () => plan(gateAccess(postgresDeps, id, 'test', { warn: withdraw })))();
    const other = plan(gateAccess(postgresDeps, 'someone-else', 'test', { warn: withdraw }));
    setTimeout(() => { outcome.later = plan(gateAccess(postgresDeps, id, 'background')); }, 30);
    return { first: plan(gateAccess(postgresDeps, id, 'test')), second, other };
  });
  app.get('/anonymous', async () => ({ gate: plan(gateAccess(postgresDeps, 'x', 'anon')) }));
  app.get('/sqlite', async () => ({ gate: plan(gateAccess(sqliteDeps, 'x', 'sqlite')) }));
  app.get('/changes-plan/:id', async (request) => {
    const { id } = request.params as { id: string };
    await warmAccount(id);
    const before = plan(gateAccess(postgresDeps, id, 'test'));
    forgetAccounts();
    const dropped = plan(gateAccess(postgresDeps, id, 'test'));
    await warmAccount(id);
    return { before, dropped, after: plan(gateAccess(postgresDeps, id, 'test')) };
  });
  await app.ready();
  apps.push(app);
  return { app, outcome };
}

describe('B859: аккаунт для синхронных ворот лежит в контексте запроса (PostgreSQL)', () => {
  it('одно чтение на запрос, ворота видят аккаунт именно этого кандидата, чужой id — промах', async () => {
    const reader = vi.fn(async (id: string) => account(id === 'free' ? 'free' : 'max'));
    const { app } = await server(reader);
    const body = (await app.inject({ url: '/who/max' })).json();
    expect(body).toEqual({ first: 'max', second: 'max', other: 'unavailable' });
    expect(reader).toHaveBeenCalledTimes(1);
    expect(withdraw).toHaveBeenCalled();
  });

  it('два одновременных запроса Free и Max при медленном хранилище не видят чужой тариф', async () => {
    const reader = async (id: string) => { await new Promise((r) => setTimeout(r, id === 'free' ? 40 : 5)); return account(id === 'free' ? 'free' : 'max'); };
    const { app } = await server(reader, 20);
    const [free, max] = await Promise.all([app.inject({ url: '/who/free' }), app.inject({ url: '/who/max' })]);
    expect(free.json()).toMatchObject({ first: 'free', second: 'free' });
    expect(max.json()).toMatchObject({ first: 'max', second: 'max' });
  });

  it('аккаунта нет в хранилище: Free; а когда запрос аккаунт не читал — недоступно, не Free', async () => {
    const { app } = await server(async () => null);
    expect((await app.inject({ url: '/who/ghost' })).json()).toMatchObject({ first: 'free' });
    expect((await app.inject({ url: '/anonymous' })).json()).toEqual({ gate: 'unavailable' });
  });

  it('хранилище упало при чтении: запрос не падает, ворота отвечают «недоступно»', async () => {
    const { app } = await server(async () => { throw new Error('pg down'); });
    const response = await app.inject({ url: '/who/c1' });
    expect(response.statusCode).toBe(200);
    expect(response.json()).toMatchObject({ first: 'unavailable' });
  });

  it('фон, запущенный из запроса, после ответа держателя не видит: промах', async () => {
    const { app, outcome } = await server(async () => account('max'));
    await app.inject({ url: '/who/max' });
    await new Promise((resolve) => setTimeout(resolve, 80));
    expect(outcome.later).toBe('unavailable');
  });

  it('фоновый вход через runWithAccount читает заново и видит только своего кандидата', async () => {
    const reader = vi.fn(async () => account('pro'));
    const seen = await runWithAccount(reader, 'c1', async () => ({
      own: lookupAccount('c1').kind, other: lookupAccount('c2').kind,
    }));
    expect(seen).toEqual({ own: 'hit', other: 'miss' });
    expect(reader).toHaveBeenCalledTimes(1);
    expect(lookupAccount('c1').kind).toBe('miss');
  });

  it('runWithAccount: чтение упало — ошибка наружу не уходит, ворота отвечают «недоступно»', async () => {
    const seen = await runWithAccount(async () => { throw new Error('pg down'); }, 'c1', async () => ({
      gate: plan(gateAccess(postgresDeps, 'c1', 'background')),
    }));
    expect(seen).toEqual({ gate: 'unavailable' });
  });

  it('ответ потоком: держатель открыт, пока поток пишется, и закрыт после ответа', async () => {
    const { Readable } = await import('node:stream');
    const app = Fastify();
    registerAccountContext(app, () => async () => account('max'));
    const seen: string[] = [];
    app.get('/stream/:id', async (request, reply) => {
      const { id } = request.params as { id: string };
      await warmAccount(id);
      const body = new Readable({ read() {} });
      body.push('a');
      setTimeout(() => { seen.push(plan(gateAccess(postgresDeps, id, 'stream-chunk'))); body.push('b'); body.push(null); }, 40);
      return reply.type('text/plain').send(body);
    });
    await app.ready();
    apps.push(app);
    expect((await app.inject({ url: '/stream/c1' })).body).toBe('ab');
    expect(seen).toEqual(['max']);
    expect(lookupAccount('c1').kind).toBe('miss');
  });

  it('запрос сам меняет тариф: после forgetAccounts ворота перечитывают аккаунт', async () => {
    const reader = vi.fn(async () => account('pro'));
    const { app } = await server(reader);
    expect((await app.inject({ url: '/changes-plan/c1' })).json()).toEqual({ before: 'pro', dropped: 'unavailable', after: 'pro' });
    expect(reader).toHaveBeenCalledTimes(2);
  });

  it('на SQLite хранилище не читается и ворота работают как прежде', async () => {
    const reader = vi.fn(async () => account('max'));
    const { app } = await server(undefined);
    expect((await app.inject({ url: '/sqlite' })).json()).toEqual({ gate: 'sqlite' });
    expect(reader).not.toHaveBeenCalled();
  });
});
