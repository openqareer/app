import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import * as wasm from '@firecrawl/pdf-inspector-wasm/pdf_inspector_wasm.js';
import { beforeAll, describe, expect, it } from 'vitest';
import { RESUME_TEMPLATES, SAMPLE_BUILDER_RESUME } from '../../shared/resumeBuilder/model';
import { renderResumePdf } from './resumePdf';

const ENGINE = '@firecrawl/pdf-inspector-wasm/pdf_inspector_wasm_bg.wasm';
const OPTIONS = { profile: 'compact', includePageMarkers: true, includeImages: false } as const;

beforeAll(() => {
  wasm.initSync({ module: readFileSync(createRequire(import.meta.url).resolve(ENGINE)) });
});

/** Текст листов файла по отдельности. */
function pagesOf(pdf: Buffer): string[] {
  const { markdown } = wasm.processPdf(new Uint8Array(pdf), OPTIONS) as { markdown: string };
  return markdown.split(/<!-- Page \d+ -->/u).slice(1);
}

const count = (text: string, word: string) => text.split(word).length - 1;
const LONG = `Alpha ${'delivery planning support '.repeat(5)}omega`;

describe('B964: разрыв страниц в файле резюме', () => {
  it.each(RESUME_TEMPLATES)(
    '%s: пункт в две-три строки целиком на одном листе',
    async (template) => {
      const [job] = SAMPLE_BUILDER_RESUME.jobs;
      for (let shift = 0; shift < 6; shift += 1) {
        const jobs = Array.from({ length: 9 }, (_, index) => ({
          ...job!,
          bullets: [
            ...Array.from({ length: index === 0 ? shift : 0 }, () => 'Short'),
            ...Array(5).fill(LONG),
          ],
        }));
        const pages = pagesOf(await renderResumePdf({ ...SAMPLE_BUILDER_RESUME, jobs }, template));
        expect(pages.length).toBeGreaterThan(1);
        const starts = pages.map((page) => count(page, 'Alpha'));
        expect(
          pages.map((page) => count(page, 'omega')),
          `сдвиг ${shift}`,
        ).toEqual(starts);
        expect(starts.reduce((sum, item) => sum + item, 0)).toBe(45);
      }
    },
  );

  it.each(RESUME_TEMPLATES)(
    '%s: вуз, год и степень вместе, заголовок раздела не остаётся внизу листа',
    async (template) => {
      const [job] = SAMPLE_BUILDER_RESUME.jobs;
      // Год со словами: голое число у края листа читатель файла принимает за номер страницы.
      const education = [
        { school: 'Schoolone', degree: 'Degreeone', year: 'с 1991 года' },
        { school: 'Schooltwo', degree: 'Degreetwo', year: 'с 1992 года' },
      ];
      // Строка за строкой «Образование» и навыки после него проходят через низ первого листа.
      for (let shift = 0; shift < 24; shift += 1) {
        const bullets = Array.from({ length: 24 + shift }, () => 'Short');
        const resume = {
          ...SAMPLE_BUILDER_RESUME,
          jobs: [{ ...job!, bullets }],
          education,
          skills: 'Skillone',
        };
        const pages = pagesOf(await renderResumePdf(resume, template)).map((page) =>
          page.toLowerCase(),
        );
        const pageWith = (word: string) => pages.findIndex((page) => page.includes(word));
        const where = `сдвиг ${shift}`;
        expect(pages.length, where).toBeLessThanOrEqual(2);
        for (const [name, year] of [
          ['one', '1991'],
          ['two', '1992'],
        ]) {
          expect(pageWith(year!), where).toBe(pageWith(`school${name}`));
          expect(pageWith(`degree${name}`), where).toBe(pageWith(`school${name}`));
        }
        expect(pageWith('образование'), where).toBe(pageWith('schoolone'));
        expect(pageWith('навыки'), where).toBe(pageWith('skillone'));
      }
    },
  );
});
