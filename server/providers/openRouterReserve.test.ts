import { afterEach, describe, expect, it, vi } from 'vitest';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createBulkLlmRuntime } from './bulkLlmRuntime';
import { BulkChannelUnavailable, type BulkLlmChannelEvent } from './bulkLlmClient';
import { BACKGROUND_RESERVE_USD, recordBalance } from './openRouterReserve';

const dirs: string[] = [];
afterEach(() => dirs.splice(0).forEach((dir) => rmSync(dir, { recursive: true, force: true })));

function setup() {
  const dir = mkdtempSync(join(tmpdir(), 'reserve-'));
  dirs.push(dir);
  const transport = vi.fn(async (_url: string, init?: RequestInit) =>
    Response.json({
      model: (JSON.parse(String(init?.body)) as { model: string }).model,
      provider: 'Host',
      choices: [{ message: { content: '{}' } }],
      usage: { cost: 0.001, prompt_tokens: 5, completion_tokens: 5 },
    }),
  );
  const events: BulkLlmChannelEvent[] = [];
  const runtime = createBulkLlmRuntime({
    databasePath: join(dir, 'app.db'),
    transport: transport as unknown as typeof fetch,
    vertex: null,
    onEvent: (event) => events.push(event),
    env: {
      OPENQAREER_OPENROUTER_API_KEY: 'secret',
      OPENQAREER_BULK_LLM_ENABLED: 'true',
      OPENQAREER_BULK_LLM_RUN_USD: '1',
      OPENQAREER_BULK_LLM_DAY_USD: '1',
      OPENQAREER_BULK_LLM_TOTAL_USD: '1',
      OPENQAREER_BULK_LLM_REQUEST_USD: '0.06',
    },
  });
  const ask = (task: string, forCandidate = false) =>
    runtime.client!.complete({
      runId: 'run',
      task,
      dataClass: 'public',
      prefix: 'p',
      input: 'v',
      forCandidate,
    });
  const balance = (usd: number) => recordBalance(runtime.ledger.db, usd, new Date().toISOString());
  return { runtime, transport, events, ask, balance };
}

const BACKGROUND = [
  'vacancy-fit',
  'vacancy-requirements',
  'vacancy-requirements-catchup',
  'title-parse',
  'catalog-ru-summary',
  'some-task-added-later',
];

describe('the last dollars of the balance are kept for candidates', () => {
  it.each(BACKGROUND)('%s waits below the reserve and nothing is sent or booked', async (task) => {
    const { runtime, transport, events, ask, balance } = setup();
    balance(BACKGROUND_RESERVE_USD - 0.01);
    await expect(ask(task)).rejects.toBeInstanceOf(BulkChannelUnavailable);
    expect(transport).not.toHaveBeenCalled();
    expect(events).toEqual([]);
    expect(runtime.ledger.db.prepare('SELECT COUNT(*) AS n FROM bulk_llm_spend').get()).toEqual({
      n: 0,
    });
    runtime.close();
  });

  it.each(['candidate-facts', 'structured-stage', 'letter-facts'])(
    '%s is answered below it',
    async (task) => {
      const { runtime, transport, ask, balance } = setup();
      balance(0.4);
      await expect(ask(task)).resolves.toMatchObject({ content: '{}' });
      expect(transport).toHaveBeenCalledTimes(1);
      runtime.close();
    },
  );

  it('a card the candidate opened himself is answered below it', async () => {
    const { runtime, ask, balance } = setup();
    balance(0.4);
    await expect(ask('vacancy-fit', true)).resolves.toBeDefined();
    runtime.close();
  });

  it('works at the reserve and with a balance nobody has read yet', async () => {
    const { runtime, ask, balance } = setup();
    await expect(ask('vacancy-fit')).resolves.toBeDefined();
    balance(BACKGROUND_RESERVE_USD);
    await expect(ask('vacancy-fit')).resolves.toBeDefined();
    runtime.close();
  });

  it('goes on by itself after a top-up', async () => {
    const { runtime, ask, balance } = setup();
    balance(1);
    await expect(ask('vacancy-fit')).rejects.toBeInstanceOf(BulkChannelUnavailable);
    balance(20);
    await expect(ask('vacancy-fit')).resolves.toBeDefined();
    runtime.close();
  });
});
