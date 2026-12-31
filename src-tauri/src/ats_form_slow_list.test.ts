// @vitest-environment node
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { JSDOM } from 'jsdom';
import { describe, expect, it } from 'vitest';

const source = readFileSync(join(__dirname, 'ats_form.js'), 'utf8');
const list = (id: string, label: string) => `
  <div class="ant-form-item"><div class="ant-form-item-label"><label for="${id}">${label}</label></div>
    <div class="ant-select"><span class="ant-select-selection-item"></span>
      <input id="${id}" type="search" role="combobox" aria-controls="${id}_menu"></div></div>
  <div class="ant-select-dropdown"><div class="rc-virtual-list-holder"><div id="${id}_menu"></div>
    <div class="ant-select-item-option">${label} one</div></div></div>`;

describe('B1012: медленный список не задерживает остальные', () => {
  it('не дочитанный за свой срок отдаётся пустым, следующий читается', async () => {
    const dom = new JSDOM(
      `<div test-id="manual-application-dayforce-jobs">${list('country', 'Country')}${list('source', 'Source')}
       <button test-id="application-next-step">Next</button></div>`,
      { runScripts: 'outside-only', url: 'https://jobs.dayforcehcm.com/x' },
    );
    const { window } = dom;
    window.Element.prototype.getClientRects = () => [{}] as never;
    window.Element.prototype.getBoundingClientRect = () =>
      ({ width: 10, height: 10, top: 0, bottom: 10 }) as never;
    // Первый список крутится без конца, и каждая прокрутка «стоит» шесть секунд.
    let clock = 0;
    window.Date.now = () => clock;
    const [slow] = window.document.querySelectorAll('.rc-virtual-list-holder');
    let top = 0;
    Object.defineProperty(slow, 'scrollTop', {
      get: () => top,
      set: () => {
        top += 1;
        clock += 6_000;
      },
    });
    const run = (op: string, argument: unknown) =>
      window.eval(
        source
          .replace('__OQ_ATS_OP__', JSON.stringify(op))
          .replace('__OQ_ATS_ARG__', JSON.stringify(argument)),
      ) as string;
    run('options', { requests: [{ key: 'id:country' }, { key: 'id:source' }] });
    let job: { done: boolean; results: Record<string, unknown[]> } = { done: false, results: {} };
    for (let tries = 0; tries < 80 && !job.done; tries += 1) {
      await new Promise((resolve) => setTimeout(resolve, 100));
      job = JSON.parse(run('job', null));
    }
    expect(job.done).toBe(true);
    expect(job.results['id:country']).toEqual([]);
    expect(job.results['id:source']).toEqual([{ value: 'Source one', label: 'Source one' }]);
  }, 20_000);
});
