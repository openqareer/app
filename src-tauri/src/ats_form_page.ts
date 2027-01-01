import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { JSDOM } from 'jsdom';

const source = readFileSync(join(__dirname, 'ats_form.js'), 'utf8');
export const info = readFileSync(join(__dirname, 'ats_fixtures/dayforce_info.html'), 'utf8');
const PAGE = 'https://jobs.dayforcehcm.com/acme/site/jobs/1/apply/manualApplication';
const FILE = { name: 'cv.pdf', type: 'application/pdf', base64: 'dGVzdA==' };
export const FILE_ENTRY = { key: 'id:jobPostingApplication_files_resume', value: '', file: FILE };

/** Страница Dayforce в jsdom со скриптом приложения. */
export function open(html: string, setup = '') {
  const dom = new JSDOM(html, { runScripts: 'outside-only', url: PAGE });
  const { window } = dom;
  window.Element.prototype.getClientRects = () => [{}] as never;
  window.Element.prototype.getBoundingClientRect = () =>
    ({ width: 10, height: 10, top: 0, bottom: 10 }) as never;
  // jsdom не знает DataTransfer: файл кладётся в поле напрямую.
  window.eval(`window.DataTransfer = function () { const files = [];
    this.items = { add: (file) => files.push(file) }; this.files = files; };
    Object.defineProperty(HTMLInputElement.prototype, 'files', { configurable: true,
      get() { return this.__files || []; }, set(value) { this.__files = value; } });`);
  window.eval(setup);
  const run = (name: string, argument: unknown) =>
    JSON.parse(
      window.eval(
        source
          .replace('__OQ_ATS_OP__', JSON.stringify(name))
          .replace('__OQ_ATS_ARG__', JSON.stringify(argument)),
      ) as string,
    );
  const fill = async (entries: unknown[]) => {
    run('fill', { entries });
    for (let turn = 0; turn < 200; turn += 1) {
      const job = run('job', null);
      if (job.done) return job.results as Record<string, string>;
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
    throw new Error('fill did not end');
  };
  const value = (id: string) => window.document.querySelector<HTMLInputElement>(`#${id}`)?.value;
  return {
    window,
    fill,
    value,
    job: () => run('job', null),
    snapshot: () => run('snapshot', null).values,
  };
}
