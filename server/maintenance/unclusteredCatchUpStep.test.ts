import { describe, expect, it, vi } from 'vitest';
import {
  UNCLUSTERED_CATCH_UP_CHUNK,
  UnclusteredCatchUp,
  type UnclusteredCatchUpResult,
} from './unclusteredCatchUpStep';

/** B763: догон записей без кластера — окнами, без наложения, с покоем после прохода. */
function setup(results: UnclusteredCatchUpResult[]) {
  let clock = 0;
  let stopped = false;
  let release: (() => void) | undefined;
  const calls: Array<number | undefined> = [];
  const step = vi.fn(async (chunk?: number) => {
    calls.push(chunk);
    await new Promise<void>((resolve) => (release = resolve));
    return results.shift() ?? { inspected: 0, clustered: 0, passFinished: true };
  });
  const log = { info: vi.fn(), error: vi.fn() };
  const catchUp = new UnclusteredCatchUp(
    { runUnclusteredCatchUpStep: step },
    log,
    () => clock,
    () => stopped,
  );
  return {
    catchUp,
    log,
    calls,
    tick: (ms: number) => (clock += ms),
    stop: () => (stopped = true),
    finish: async () => {
      release?.();
      await new Promise((resolve) => setImmediate(resolve));
    },
  };
}

describe('UnclusteredCatchUp (B763)', () => {
  it('runs one window at a time and logs what it clustered', async () => {
    const t = setup([{ inspected: 300, clustered: 12, passFinished: false }]);
    const first = t.catchUp.run();
    await t.catchUp.run();
    expect(t.calls).toEqual([UNCLUSTERED_CATCH_UP_CHUNK]);
    await t.finish();
    await first;
    expect(t.log.info).toHaveBeenCalledWith(
      { inspected: 300, clustered: 12, passFinished: false },
      'vacancy-unclustered-catch-up-tick',
    );
  });

  it('rests an hour after a finished pass, then resumes; nothing after stop', async () => {
    const t = setup([
      { inspected: 0, clustered: 0, passFinished: true },
      { inspected: 300, clustered: 0, passFinished: false },
    ]);
    const pass = t.catchUp.run();
    await t.finish();
    await pass;
    await t.catchUp.run();
    expect(t.calls).toHaveLength(1);

    t.tick(60 * 60 * 1_000);
    const resumed = t.catchUp.run();
    await t.finish();
    await resumed;
    expect(t.calls).toHaveLength(2);

    t.stop();
    await t.catchUp.run();
    expect(t.calls).toHaveLength(2);
  });

  async function failWith(error: Error) {
    const log = { info: vi.fn(), error: vi.fn() };
    const catchUp = new UnclusteredCatchUp(
      { runUnclusteredCatchUpStep: () => Promise.reject(error) },
      log,
      () => 0,
      () => false,
    );
    await catchUp.run();
    expect(log.error).toHaveBeenCalledTimes(1);
    expect(log.error.mock.calls[0]?.[1]).toBe('vacancy-unclustered-catch-up-failed');
    return log.error.mock.calls[0]?.[0] as Record<string, unknown>;
  }

  it('a failed window is a journal line with the cause, not a crash (B752)', async () => {
    const fields = await failWith(
      Object.assign(new Error('database is locked'), {
        code: 'ERR_SQLITE_ERROR',
        errcode: 5,
      }),
    );
    expect(fields).toMatchObject({
      errorName: 'Error',
      errorMessage: 'database is locked',
      errorCode: 'ERR_SQLITE_ERROR',
      sqliteCode: 5,
    });
    expect((fields.errorStack as string[])[0]).toMatch(/^at /u);
  });

  it('keeps vacancy text and SQL values out of the journal line (B752)', async () => {
    const parse = new SyntaxError(
      `Unexpected token 'S', "Senior Head of Sales at Acme" is not valid JSON`,
    );
    const fields = await failWith(parse);
    expect(JSON.stringify(fields)).not.toMatch(/Senior|Acme/u);
    expect(fields.errorMessage).toBe('Unexpected token … is not valid JSON');
    expect(fields).not.toHaveProperty('errorCode');
    expect(fields).not.toHaveProperty('sqliteCode');
  });

  it('nested quotes, a cut quote and lines starting with "at" do not leak (B752)', async () => {
    const nested = await failWith(new SyntaxError('..."{"title":"Senior"}" is not valid JSON'));
    expect(JSON.stringify(nested)).not.toMatch(/Senior|title/u);
    const cut = await failWith(new Error('bad value "Senior\n    at Acme Corp'));
    expect(JSON.stringify(cut)).not.toMatch(/Senior|Acme/u);
  });

  it('a rejection that is not an Error still gets a journal line', async () => {
    const fields = await failWith('boom' as unknown as Error);
    expect(fields).toEqual({ errorName: 'UnknownError' });
  });
});
