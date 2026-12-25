import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { describe, expect, it } from 'vitest';
import { RESUME_TEMPLATES, SAMPLE_BUILDER_RESUME } from '../../shared/resumeBuilder/model';
import { renderResumePdf } from './resumePdf';

interface Heading {
  readonly page: number;
  readonly font: string;
}

/** Лист и шрифт строки; имена шрифтов сравнимы внутри одного файла. */
async function headings(pdf: Buffer, titles: readonly string[]): Promise<Map<string, Heading>> {
  const task = getDocument({ data: new Uint8Array(pdf), verbosity: 0 });
  const document = await task.promise;
  const found = new Map<string, Heading>();
  for (let page = 1; page <= document.numPages; page += 1) {
    const { items } = await (await document.getPage(page)).getTextContent();
    for (const item of items) {
      if (!('str' in item)) continue;
      const title = item.str.trim().toLowerCase();
      if (titles.includes(title)) found.set(title, { page, font: item.fontName });
    }
  }
  await task.destroy();
  return found;
}

describe('B964: заголовок раздела на новом листе', () => {
  it.each(RESUME_TEMPLATES)('%s: тот же шрифт, что у заголовков выше', async (template) => {
    const [job] = SAMPLE_BUILDER_RESUME.jobs;
    let moved = false;
    // Навыки строка за строкой доходят до низа первого листа и переходят на второй.
    for (let shift = 10; shift < 40 && !moved; shift += 1) {
      const bullets = Array.from({ length: 24 + shift }, () => 'Short');
      const resume = { ...SAMPLE_BUILDER_RESUME, jobs: [{ ...job!, bullets }], skills: 'Skillone' };
      const found = await headings(await renderResumePdf(resume, template), [
        'образование',
        'навыки',
      ]);
      const above = found.get('образование')!;
      const skills = found.get('навыки')!;
      expect(skills.font, `сдвиг ${shift}`).toBe(above.font);
      moved = skills.page > above.page;
    }
    expect(moved).toBe(true);
  });
});
