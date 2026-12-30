import { describe, expect, it, vi } from 'vitest';
import { FeedHttpError, type FeedClient } from '../freehire/feedClient';
import type { BuildEnv } from './partitionReader';
import { xingPlan } from './sitemapPlatforms';

const entry = (id: string) => ({ id, url: `https://www.xing.com/jobs/berlin-koch-${id}` });

function env(status: number) {
  const detailFailed = vi.fn();
  const getText = vi.fn(async (url: string): Promise<string> => {
    throw new FeedHttpError(status, url);
  });
  const value = {
    client: { getText, pause: async () => undefined } as unknown as FeedClient,
    context: { observedAt: '2026-12-31T06:00:00.000Z' },
    known: () => undefined,
    takeDetail: () => true,
    detailFailed,
  } as unknown as BuildEnv;
  return { value, detailFailed, getText };
}

describe('XING 30.12: снятые вакансии подряд роняли весь опрос с «410»', () => {
  it('410 — ответ «вакансии нет»: опрос идёт дальше и страницу не переспрашивает', async () => {
    const { value, detailFailed, getText } = env(410);
    const ids = ['1', '2', '3', '4', '5', '6', '7'];
    for (const id of ids) await expect(xingPlan.build(entry(id), value)).resolves.toBeUndefined();
    await xingPlan.build(entry('1'), value);
    expect(detailFailed).not.toHaveBeenCalled();
    expect(getText).toHaveBeenCalledTimes(ids.length);
  });

  it('отказ 403 по-прежнему роняет опрос', async () => {
    const { value } = env(403);
    await expect(xingPlan.build(entry('8'), value)).rejects.toThrow('403');
  });
});
