import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { BulletTranslationRequest } from './domain/experienceBulletLanguage';
import { clearLetterFactTranslationCache } from './domain/letterFactTranslation';
import { createApp, login } from './testHelpers/vacancyPitchHarness';

// Ор. 20, 30.12: у русской вакансии (ТДСТ) «Проверьте факты» стоял на английском.
const URL = '/api/v1/candidate/memory/translations';
const SOURCE = 'Improved profitability from 16% to 40% through process automation.';
const RU = 'Повышение рентабельности с 16% до 40% за счёт автоматизации процессов.';
const RUSSIAN_FACT = 'Тикетов стало на 40% меньше.';

beforeEach(() => clearLetterFactTranslationCache());

async function setup() {
  const translate = vi.fn(async (request: BulletTranslationRequest) => ({
    bullets: request.bullets.map((bullet) => ({ key: bullet.key, text: RU })),
  }));
  const { app, candidates } = await createApp([], {
    experienceFactRewriter: { rewrite: async () => null, translate },
  });
  const { cookie, candidateId } = await login(app);
  candidates.importResumeEvidence(candidateId, {
    sourceLabel: 'synthetic',
    entries: [
      { memoryId: 'en-1', domain: 'outcome', statement: SOURCE },
      { memoryId: 'ru-1', domain: 'outcome', statement: RUSSIAN_FACT },
    ],
  });
  const ask = (
    payload: object,
    headers: Record<string, string> = { cookie, origin: 'http://localhost:3000' },
  ) => app.inject({ method: 'POST', url: URL, headers, payload });
  return { ask, translate, cookie };
}

describe('факты на языке письма', () => {
  it('английский факт приходит по-русски; русский не переводится, чужой номер пропускается', async () => {
    const { ask, translate } = await setup();
    const response = await ask({ ids: ['en-1', 'ru-1', 'no-such'], language: 'ru' });
    expect(response.statusCode).toBe(200);
    expect(response.json().data.translations).toEqual({ 'en-1': RU });
    expect(translate).toHaveBeenCalledTimes(1);
    expect(translate.mock.calls[0]![0].bullets[0]).toMatchObject({
      language: 'ru',
      text: SOURCE,
      line: 'text',
    });
  });

  it('без входа и с чужой страницы — отказ', async () => {
    const { ask, cookie } = await setup();
    expect(
      (await ask({ ids: ['en-1'], language: 'ru' }, { origin: 'http://localhost:3000' }))
        .statusCode,
    ).toBe(401);
    expect(
      (await ask({ ids: ['en-1'], language: 'ru' }, { cookie, origin: 'https://evil.example' }))
        .statusCode,
    ).toBe(403);
    expect((await ask({ ids: [], language: 'de' })).statusCode).toBe(400);
  });
});
