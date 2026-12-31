import { describe, expect, it, vi } from 'vitest';
import { letterTextHash } from '../domain/letterFactCheck';
import { BulkChannelUnavailable } from '../providers/bulkLlmClient';
import { createLetterFactChecker } from '../providers/letterFactChecker';
import { checkAutoApplyLetter } from './autoApplyLetterCheck';

const mark = (text: string, missing: readonly string[] | null) => ({ text: letterTextHash(text), missing });

describe('B1012: одна попытка переписать письмо', () => {
  it('подтверждённое письмо не переписывается', async () => {
    const rewrite = vi.fn();
    expect(await checkAutoApplyLetter(async (text) => mark(text, []), rewrite, 'А')).toEqual({ letter: 'А', mark: mark('А', []) });
    expect(rewrite).not.toHaveBeenCalled();
  });

  it.each([
    ['помогло', []],
    ['не помогло', ['директор']],
  ])('переписывается один раз и сверяется снова: %s', async (_name, second) => {
    const rewrite = vi.fn(async () => 'Б');
    const result = await checkAutoApplyLetter(async (text) => mark(text, text === 'А' ? ['директор'] : second), rewrite, 'А');
    expect(result).toEqual({ letter: 'Б', mark: mark('Б', second) });
    expect(rewrite).toHaveBeenCalledTimes(1);
    expect(rewrite).toHaveBeenCalledWith(expect.stringContaining('директор'));
  });

  it('переписать не удалось — остаётся прежнее письмо с причиной', async () => {
    expect(await checkAutoApplyLetter(async (text) => mark(text, ['директор']), async () => null, 'А')).toEqual({ letter: 'А', mark: mark('А', ['директор']) });
  });

  it('сверить нечем — ничего не готовится', async () => {
    expect(await checkAutoApplyLetter(async () => null, async () => 'Б', 'А')).toBeNull();
  });
});

describe('B1012: модель сверки', () => {
  const input = { profile: [{ n: 1, text: 'Инженер' }], letter: [{ n: 1, text: 'Здравствуйте.' }] };
  const WHOLE = '{"sentences":[{"n":1,"claims":[]}]}';

  it('расход идёт отдельной задачей, битый ответ не принимается', async () => {
    const complete = vi.fn(async () => ({ content: WHOLE }) as never);
    expect(await createLetterFactChecker({ complete })(input)).toEqual({ kind: 'true' });
    const [request] = complete.mock.calls[0] as unknown as [{ task: string; accept: (text: string) => boolean }];
    expect(request.task).toBe('letter-facts');
    expect(request.accept('нет')).toBe(false);
    expect(request.accept(WHOLE)).toBe(true);
  });

  it('канала нет или ошибка — не подтверждено; канал молчит — позже', async () => {
    const failing = (error: Error) => ({ complete: async () => Promise.reject(error) });
    expect(await createLetterFactChecker(null)(input)).toEqual({ kind: 'unread' });
    expect(await createLetterFactChecker(failing(new Error('сбой')))(input)).toEqual({ kind: 'unread' });
    const silent = Object.assign(Object.create(BulkChannelUnavailable.prototype) as Error, { message: 'нет ответа' });
    expect(await createLetterFactChecker(failing(silent))(input)).toEqual({ kind: 'later' });
  });
});
