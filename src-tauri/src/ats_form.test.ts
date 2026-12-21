import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { JSDOM } from 'jsdom';

const source = readFileSync(join(__dirname, 'ats_form.js'), 'utf8')
  .replace('__OQ_ATS_OP__', '"read"')
  .replace('__OQ_ATS_ARG__', 'null');

function read(html: string, readyState: DocumentReadyState) {
  const dom = new JSDOM(html, {
    runScripts: 'outside-only',
    url: 'https://job-boards.greenhouse.io/acme/jobs/1',
  });
  Object.defineProperty(dom.window.document, 'readyState', { value: readyState });
  return JSON.parse(dom.window.eval(source) as string) as { state: string; loaded?: boolean };
}

describe('чтение формы работодателя', () => {
  it('страница без формы говорит, догрузилась ли она', () => {
    const half = '<main><h1>VP of Engineering</h1></main>';
    expect(read(half, 'loading')).toMatchObject({ state: 'form_missing', loaded: false });
    expect(read(half, 'complete')).toMatchObject({ state: 'form_missing', loaded: true });
  });
});
