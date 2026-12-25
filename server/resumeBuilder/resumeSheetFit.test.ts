import { describe, expect, it } from 'vitest';
import { sheetFromDocument } from '../../shared/resumeBuilder/documentSheet';
import { sampleResume, sampleVacancy } from '../testHelpers/longResumeProfile';
import { fitVacancyResume, KEEP_RESULTS } from '../domain/resumeSheetVolume';
import { relevanceScore } from '../domain/resumeRelevance';
import type { ResumeDocument } from '../domain/resumeStudioTypes';
import { countPdfPages, measureResumePages, renderResumePdf } from './resumePdf';
import { sheetFit } from './resumeSheetFit';

const TEMPLATES = ['strict', 'modern', 'compact'] as const;
const NOW = new Date('2026-12-25T00:00:00.000Z');
const PROFILES = [
  ['слабые последние места', ['NPPP', 'PPPP', 'RNPP', 'RRRRNP', 'RRRRNP', 'RRRNNP', 'RRPP']],
  ['все места сильные', Array.from({ length: 7 }, () => 'RRRRNP')],
  ['двенадцать мест', Array.from({ length: 12 }, () => 'RRRRNP')],
  ['без результатов', Array.from({ length: 9 }, () => 'PPPPPP')],
  ['короткий профиль', ['RNP', 'NPP']],
] as const;
const CASES = PROFILES.flatMap(([name, specs]) =>
  (['ru', 'en'] as const).map((lang) => [name, lang, specs] as const),
);

const bulletsOf = (document: ResumeDocument) =>
  document.experience.flatMap(({ bullets }) => bullets);

function fitted(specs: readonly string[], lang: 'ru' | 'en') {
  const slice = sampleResume(specs, lang);
  const relevance = sampleVacancy(lang);
  return {
    relevance,
    before: fitVacancyResume(slice, relevance, NOW, KEEP_RESULTS),
    after: fitVacancyResume(
      slice,
      relevance,
      NOW,
      KEEP_RESULTS,
      sheetFit('candidate', sheetFromDocument),
    ),
  };
}

describe('B964: предел двух листов по настоящей раскладке', () => {
  it.each(CASES)(
    '%s, %s: файл занимает не больше двух листов во всех шаблонах',
    async (_name, lang, specs) => {
      const { document, pages } = fitted(specs, lang).after;
      const sheet = sheetFromDocument(document);
      expect(pages).toBeLessThanOrEqual(2);
      for (const template of TEMPLATES) {
        const written = countPdfPages(await renderResumePdf(sheet, template));
        expect(written, template).toBeLessThanOrEqual(2);
        expect(measureResumePages(sheet, template), template).toBe(written);
      }
    },
  );

  it.each(CASES)('%s, %s: добираются только отвечающие вакансии пункты', (_name, lang, specs) => {
    const { before, after, relevance } = fitted(specs, lang);
    const shown = new Set(bulletsOf(before.document));
    const added = bulletsOf(after.document).filter((bullet) => !shown.has(bullet));
    for (const { value, memoryId } of added)
      expect(relevanceScore(relevance, value, memoryId)).toBeGreaterThan(0);
  });

  it('свободное место занимают измеримые результаты', () => {
    const { before, after } = fitted(PROFILES[2][1], 'en');
    const shown = new Set(bulletsOf(before.document));
    const added = bulletsOf(after.document).filter((bullet) => !shown.has(bullet));
    expect(added.length).toBeGreaterThan(0);
    expect(added.filter(({ value }) => !value.includes('%'))).toEqual([]);
  });

  it('список убранного сходится с резюме', () => {
    const { after } = fitted(PROFILES[2][1], 'en');
    const shown = new Set(bulletsOf(after.document).map(({ value }) => value));
    expect(after.trimmed.some(({ label }) => shown.has(label))).toBe(false);
    expect(after.trimmed.length + shown.size).toBe(12 * 6);
  });

  it('замер длинного резюме показывает третий лист, и повтор даёт то же число', () => {
    const sheet = sheetFromDocument(sampleResume(PROFILES[2][1], 'ru').document);
    const first = measureResumePages(sheet, 'strict');
    expect(first).toBeGreaterThan(2);
    expect(measureResumePages(sheet, 'strict')).toBe(first);
  });

  it('лист не помещается из-за разделов: уступают курсы не по вакансии, а не пункты', () => {
    const slice = sampleResume(['RNP', 'NPP'], 'ru');
    const courses = Array.from({ length: 60 }, (_, index) => ({
      id: `k${index}`,
      name: `Вечерние занятия живописью и керамикой для начинающих, ступень ${index}`,
      provider: 'Городская студия искусств при библиотеке имени Примера',
    }));
    const { document, pages } = fitVacancyResume(
      { ...slice, document: { ...slice.document, courses } },
      sampleVacancy('ru'),
      NOW,
      KEEP_RESULTS,
      sheetFit('candidate', sheetFromDocument),
    );
    expect(pages).toBeLessThanOrEqual(2);
    expect(measureResumePages(sheetFromDocument(document), 'strict')).toBeLessThanOrEqual(2);
    expect(bulletsOf(document)).toHaveLength(6);
  });

  it('уступать больше нечего: честно говорит о третьем листе', () => {
    const never = { densest: () => false, all: () => false };
    const { pages, warning } = fitVacancyResume(
      sampleResume(['RNP', 'NPP'], 'ru'),
      sampleVacancy('ru'),
      NOW,
      KEEP_RESULTS,
      never,
    );
    expect(pages).toBe(3);
    expect(warning).not.toBeNull();
  });
});
