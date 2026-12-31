import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { LetterFactInput, LetterFactVerdict } from '../domain/letterFactCheck';
import type { LetterFactChecker } from '../providers/letterFactChecker';
import type { RouteDeps } from './deps';
import { createShownLetterCheck, SHOWN_CHECKS_PER_DAY } from './shownLetterCheck';

let about = 'Инженер';
const deps = {
  candidateStore: {
    getSnapshot: () => ({
      resume: { draft: { candidate: { fullName: 'Марина Соколова', about, contact: { links: [] } }, experience: [], education: [], skills: [], languages: [] } },
    }),
    profileChangeLog: {
      factsForWriting: () => [{ id: 'f1', statement: 'Закрытый факт о доходе', kind: 'result', sensitive: true }],
    },
  },
} as unknown as RouteDeps;
const app = { log: { warn: vi.fn() } } as never;

const MISSING: LetterFactVerdict = { kind: 'missing', phrases: ['бюджет'] };
const checker = vi.fn<LetterFactChecker>();
beforeEach(() => {
  about = 'Инженер';
  checker.mockReset().mockResolvedValue(MISSING);
});

describe('B1012: сверка показанного письма', () => {
  it('тот же текст второй раз модель не спрашивает, новый профиль — спрашивает', async () => {
    const check = createShownLetterCheck(app, deps, checker);
    expect(await check('c', 'Письмо.')).toEqual(['бюджет']);
    expect(await check('c', 'Письмо.')).toEqual(['бюджет']);
    expect(checker).toHaveBeenCalledOnce();
    about = 'Инженер, отвечала за бюджет';
    await check('c', 'Письмо.');
    expect(checker).toHaveBeenCalledTimes(2);
  });

  it('закрытые факты и имя модели не уходят', async () => {
    await createShownLetterCheck(app, deps, checker)('c', 'Вела проект.\nМарина Соколова');
    const sent = JSON.stringify(checker.mock.calls[0]?.[0] satisfies LetterFactInput | undefined);
    expect(sent).toContain('Вела проект.');
    expect(sent).not.toMatch(/доходе|Соколова/u);
  });

  it.each([{ kind: 'later' }, { kind: 'unread' }] as const)('ответа нет ($kind): замечаний нет, ответ не запомнен', async (verdict) => {
    checker.mockResolvedValueOnce(verdict);
    const check = createShownLetterCheck(app, deps, checker);
    expect(await check('c', 'Письмо.')).toEqual([]);
    expect(await check('c', 'Письмо.')).toEqual(['бюджет']);
  });

  it('дневной предел одного кандидата не задевает других и снимается назавтра', async () => {
    let now = new Date('2026-12-31T10:00:00Z');
    const check = createShownLetterCheck(app, deps, checker, () => now);
    for (let index = 0; index < SHOWN_CHECKS_PER_DAY; index += 1) await check('c', `Письмо ${index}.`);
    expect(await check('c', 'Ещё одно.')).toEqual([]);
    expect(await check('d', 'Ещё одно.')).toEqual(['бюджет']);
    now = new Date('2027-01-01T10:00:00Z');
    expect(await check('c', 'Завтрашнее.')).toEqual(['бюджет']);
  });
});
