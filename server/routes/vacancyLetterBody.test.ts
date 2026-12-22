import { describe, expect, it, vi } from 'vitest';
import { writeCoverLetterBody, type LetterWritingRequest } from './vacancyLetterBody';

const LETTER: LetterWritingRequest = {
  vacancy: { title: 'Head of Infrastructure', company: 'Инго Банк', requiredSkills: [] },
  profile: 'Managed tenders and contracts.',
  facts: [],
  language: 'ru',
  resumeAttached: true,
  contextMs: 0,
};
const write = (body: string) =>
  writeCoverLetterBody(
    { writeCoverLetter: async () => ({ body: `${body}\n\nРезюме приложено.`, stage: 'g' }) },
    { log: { warn: vi.fn() } } as never,
    LETTER,
  );

describe('writeCoverLetterBody: замечания проверки', () => {
  it('письмо с английским словом отдаётся', async () => {
    await expect(write('Вел tenders.')).resolves.toMatchObject({ stage: 'g' });
  });

  it('английское слово вместе с чужим числом — отказ', async () => {
    await expect(write('Вел tenders на 900 миллионов.')).resolves.toEqual({ refused: true });
  });
});
