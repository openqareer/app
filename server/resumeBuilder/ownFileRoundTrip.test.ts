// B919: свой PDF и DOCX, загруженные обратно, дают те же поля на пяти языках.
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import * as wasm from '@firecrawl/pdf-inspector-wasm/pdf_inspector_wasm.js';
import { beforeAll, describe, expect, it } from 'vitest';
import { resumeFromText } from '../../src/features/site/resumeBuilder/resumeFromText';
import { extractTextDocument } from '../../src/features/workspace/documentText';
import {
  compactBuilderResume,
  RESUME_TEMPLATES,
  type BuilderResume,
  type ResumeTemplate,
} from '../../shared/resumeBuilder/model';
import { sampleBuilderResume } from '../../shared/resumeBuilder/samples';
import { TEMPLATE_STYLES } from './templateStyle';
import { renderResumeDocx } from './resumeDocx';
import { renderResumePdf } from './resumePdf';

beforeAll(() => {
  const engine = createRequire(import.meta.url).resolve(
    '@firecrawl/pdf-inspector-wasm/pdf_inspector_wasm_bg.wasm',
  );
  wasm.initSync({ module: readFileSync(engine) });
});

/** Текст PDF тем же движком, что читает файл в браузере. */
function pdfText(bytes: Uint8Array): string {
  const options = { profile: 'compact', includePageMarkers: true, includeImages: false } as const;
  return (wasm.processPdf(bytes, options) as { markdown: string }).markdown;
}

const READERS = {
  pdf: async (resume: BuilderResume, template: ResumeTemplate) =>
    pdfText(new Uint8Array(await renderResumePdf(resume, template))),
  docx: async (resume: BuilderResume, template: ResumeTemplate) => {
    const bytes = new Uint8Array(await renderResumeDocx(resume, template));
    return extractTextDocument(new File([bytes], 'cv.docx'));
  },
};

/** Поля, которые файл показывает: в строгом шаблоне должности в шапке нет. */
function shown(resume: BuilderResume, template: ResumeTemplate) {
  const { fullName, title, city, phone, email, jobs, education, skills } = resume;
  return {
    fullName: fullName.toLowerCase(),
    title: TEMPLATE_STYLES[template].showTitle ? title : '',
    city,
    phone,
    email,
    jobs,
    education,
    skills,
  };
}

const CASES = (['en', 'de', 'es', 'pt-BR', 'fr'] as const).flatMap((lang) =>
  RESUME_TEMPLATES.flatMap((template) =>
    (['pdf', 'docx'] as const).map((format) => [lang, template, format] as const),
  ),
);

describe('B919: свой файл читается обратно', () => {
  it.each(CASES)('%s, %s, %s', async (lang, template, format) => {
    const sample = compactBuilderResume(sampleBuilderResume(lang));
    const read = resumeFromText(await READERS[format](sample, template));
    expect(read.usable).toBe(true);
    expect(shown(read.resume, template)).toEqual(shown(sample, template));
  });
});
