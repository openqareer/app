import type { BuilderResume, ResumeTemplate } from '../../shared/resumeBuilder/model';
import { sampleBuilderResume } from '../../shared/resumeBuilder/samples';
import type { SheetFit } from '../domain/resumeSheetVolume';
import type { ResumeDocument } from '../domain/resumeStudioTypes';
import { PageCountCache, pageCountKey } from './pageCountCache';
import { measureResumePages } from './resumePdf';
import { TEMPLATE_STYLES } from './templateStyle';

const MAX_PAGES = 2;
const TEMPLATES = Object.keys(TEMPLATE_STYLES) as ResumeTemplate[];
/** У «Строгого» на лист входит меньше всего текста. */
const DENSEST: ResumeTemplate = 'strict';
const counted = new PageCountCache();

function pagesOf(candidateId: string, resume: BuilderResume, template: ResumeTemplate): number {
  const key = pageCountKey(candidateId, template, resume, null);
  const known = counted.get(key);
  if (known !== undefined) return known;
  const pages = measureResumePages(resume, template);
  counted.set(key, pages);
  return pages;
}

const fitsIn = (candidateId: string, resume: BuilderResume, template: ResumeTemplate) =>
  pagesOf(candidateId, resume, template) <= MAX_PAGES;

/** Файл отклика помещается на два листа, какой бы шаблон кандидат ни выбрал. */
export const sheetFit = (
  candidateId: string,
  sheetOf: (document: ResumeDocument) => BuilderResume,
): SheetFit => ({
  densest: (document) => fitsIn(candidateId, sheetOf(document), DENSEST),
  all: (document) => {
    const resume = sheetOf(document);
    return TEMPLATES.every((template) => fitsIn(candidateId, resume, template));
  },
});

/** После запуска: первый кандидат не ждёт чтения шрифтов и первой раскладки. */
export function warmSheetFit(): void {
  for (const template of TEMPLATES)
    for (const lang of ['ru', 'en'] as const)
      measureResumePages(sampleBuilderResume(lang), template);
}
