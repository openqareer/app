import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { inflateSync } from 'node:zlib';
import * as wasm from '@firecrawl/pdf-inspector-wasm/pdf_inspector_wasm.js';
import { beforeAll, describe, expect, it } from 'vitest';
import { RESUME_TEMPLATES, SAMPLE_BUILDER_RESUME } from '../../shared/resumeBuilder/model';
import { renderResumePdf } from './resumePdf';

const ENGINE = '@firecrawl/pdf-inspector-wasm/pdf_inspector_wasm_bg.wasm';
const EN = 'first Officer profitability workflows office Artificial affluent offline';
const LATIN = [
  'fließend Höflichkeit Schifffahrt Auflage größer', // de
  'efficacité affiché réfléchir œuvre flexibilité', // fr
  'fiscalización eficiente flujo oficina señor', // es
  'eficiência fluxo ofício configuração', // pt
  'efficienza ufficio flusso affidabilità', // it
  'fińska grafika flota żółty', // pl
];

/** Распакованные потоки файла. */
function streamsOf(pdf: Buffer): string[] {
  const text = pdf.toString('latin1');
  return [...text.matchAll(/stream\r?\n([\s\S]*?)\r?\nendstream/gu)].map((match) => {
    try {
      return inflateSync(Buffer.from(match[1]!, 'latin1')).toString('latin1');
    } catch {
      return '';
    }
  });
}

/** Что таблицы соответствия файла дают на каждый знак: ровно один символ Юникода. */
function lettersPerGlyph(pdf: Buffer): string[] {
  return streamsOf(pdf)
    .filter((stream) => stream.includes('beginbfrange'))
    .flatMap((stream) => [...stream.matchAll(/\[([^\]]*)\]/gu)])
    .flatMap((match) => [...match[1]!.matchAll(/<([^>]*)>/gu)])
    .map((match) => Buffer.from(match[1]!.replace(/\s/gu, ''), 'hex').swap16().toString('utf16le'));
}

beforeAll(() => {
  wasm.initSync({ module: readFileSync(createRequire(import.meta.url).resolve(ENGINE)) });
});

describe('B964: буквы в файле резюме', () => {
  it.each(RESUME_TEMPLATES)('%s: каждый знак — одна буква', async (template) => {
    const [job] = SAMPLE_BUILDER_RESUME.jobs;
    const words = [EN, ...LATIN];
    const resume = {
      ...SAMPLE_BUILDER_RESUME,
      fullName: 'Fiona Affleck',
      title: 'Chief Officer',
      city: 'Cardiff',
      about: EN,
      results: words,
      jobs: words.map((text) => ({ ...job!, company: text, role: text, bullets: [text] })),
      education: words.map((text) => ({ school: text, degree: text, year: '2010' })),
      skills: words.join(', '),
    };
    const pdf = await renderResumePdf(resume, template);
    const letters = lettersPerGlyph(pdf);
    expect(letters).toContain('f');
    expect(letters).toContain('i');
    expect(letters.filter((item) => [...item].length > 1)).toEqual([]);
    const options = { profile: 'compact', includeImages: false } as const;
    const { markdown } = wasm.processPdf(new Uint8Array(pdf), options) as { markdown: string };
    for (const word of words.join(' ').split(' ')) expect(markdown).toContain(word);
  });
});
