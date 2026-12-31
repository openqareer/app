// @vitest-environment node
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { JSDOM } from 'jsdom';
import { describe, expect, it } from 'vitest';
import { categoryOf } from '../../src/features/b640/apply/ats/atsFieldPlan';
import { formOf } from '../../src/features/b640/apply/ats/atsRun';

const script = readFileSync(join(__dirname, 'ats_form.js'), 'utf8')
  .replace('__OQ_ATS_OP__', '"read"')
  .replace('__OQ_ATS_ARG__', 'null');

/** Записанная страница кандидата Dayforce, прочитанная тем же скриптом, что и в приложении. */
function readInfoPage() {
  const html = readFileSync(join(__dirname, 'ats_fixtures/dayforce_info.html'), 'utf8');
  const dom = new JSDOM(html, {
    runScripts: 'outside-only',
    url: 'https://jobs.dayforcehcm.com/en-US/acme/candidateportal/jobs/1/apply',
  });
  dom.window.Element.prototype.getClientRects = () => [{}] as never;
  dom.window.Element.prototype.getBoundingClientRect = () =>
    ({ width: 10, height: 10, top: 0, bottom: 10 }) as never;
  dom.window.fetch = (() => ({
    then: (done: (answer: unknown) => void) => done({ status: 200 }),
  })) as never;
  dom.window.eval(script);
  return JSON.parse(dom.window.eval(script) as string);
}

describe('B1012: второй шаг Dayforce', () => {
  it('не уходит в ручной режим из-за обязательного способа связи', () => {
    const read = readInfoPage();
    const report = {
      state: 'ready',
      adapter: 'dayforce',
      host: 'jobs.dayforcehcm.com',
      form: read,
    };
    const form = formOf(report as never, 'jobs.dayforcehcm.com', 'Acme');
    expect(form).not.toHaveProperty('kind');
    expect(form).toHaveProperty('page');
  });

  it.each([
    ['Preferred Contact Method', 'other'],
    ['Preferred contact medium', 'other'],
    ['You may contact me about other openings', 'marketing'],
    ['Contact me, please', 'marketing'],
    ['Keep me updated: contact me.', 'marketing'],
  ])('«%s» — %s', (label, category) => {
    expect(categoryOf({ label, kind: 'combobox' })).toBe(category);
  });
});
