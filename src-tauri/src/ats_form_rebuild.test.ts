// @vitest-environment node
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { JSDOM } from 'jsdom';
import { describe, expect, it } from 'vitest';

const source = readFileSync(join(__dirname, 'ats_form.js'), 'utf8');
const info = readFileSync(join(__dirname, 'ats_fixtures/dayforce_info.html'), 'utf8');
const PAGE = 'https://jobs.dayforcehcm.com/acme/site/jobs/1/apply/manualApplication';
const FIRST = 'jobPostingApplication_personalInfo_firstName';
const TITLE = 'jobPostingApplication_workHistory_0_title';
const FILE = { name: 'cv.pdf', type: 'application/pdf', base64: 'dGVzdA==' };
const RESUME = { key: 'id:jobPostingApplication_files_resume', value: '', file: FILE };

function open(html: string, setup = '') {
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
  return { window, fill, value, snapshot: () => run('snapshot', null).values };
}

describe('B1012: Dayforce перестраивает форму после резюме', () => {
  it('файл уходит во вложения, а не в «Import Resume»', async () => {
    const page = open(info);
    await page.fill([RESUME]);
    const inputs = page.window.document.querySelectorAll<HTMLInputElement>(
      'input[type="file"][id$="files_resume"]',
    );
    expect([...inputs].map((input) => input.files?.length ?? 0)).toEqual([0, 1]);
  }, 20_000);

  it('стёртое сайтом после файла дописывается один раз, перенумерованная работа находится', async () => {
    // Разбор резюме: через секунду сайт стирает имя и рисует работу заново под номером 1.
    const page = open(
      info,
      `document.addEventListener('change', (event) => {
        if (event.target.type !== 'file') return;
        setTimeout(() => {
          document.getElementById('${FIRST}').value = '';
          const title = document.getElementById('${TITLE}');
          const next = title.cloneNode();
          next.id = title.id.replace('_0_', '_1_');
          next.value = '';
          title.replaceWith(next);
        }, 900);
      }, true);`,
    );
    const results = await page.fill([
      { key: `id:${FIRST}`, value: 'Ann' },
      { key: `id:${TITLE}`, value: 'Director' },
      RESUME,
    ]);
    expect(Object.values(results)).toEqual(['set', 'set', 'set']);
    expect(page.value(FIRST)).toBe('Ann');
    expect(page.value(TITLE.replace('_0_', '_1_'))).toBe('Director');
    expect(page.snapshot()[`id:${TITLE}`]).toBe('Director');
  }, 30_000);

  it.each([
    ['осталась первая', 0],
    ['осталась вторая', 1],
  ])('спрошены две работы, %s: чужой ответ поверх неё не пишется', async (_, left) => {
    const job = (index: number) =>
      `<label for="jobPostingApplication_workHistory_${index}_title">Title</label>` +
      `<input id="jobPostingApplication_workHistory_${index}_title">`;
    const page = open(`<form id="application-form">${job(left)}</form>`);
    const key = (index: number) => `id:${TITLE.replace('_0_', `_${index}_`)}`;
    const results = await page.fill([
      { key: key(0), value: 'Director' },
      { key: key(1), value: 'Analyst' },
    ]);
    expect(results[key(left)]).toBe('set');
    expect(results[key(1 - left)]).toBe('field_missing');
    expect(page.value(TITLE.replace('_0_', `_${left}_`))).toBe(['Director', 'Analyst'][left]);
  });

  it('обе перенумерованы: n-я спрошенная встаёт в n-ю найденную', async () => {
    const page = open(
      `<form id="application-form"><input id="jobPostingApplication_workHistory_3_title">` +
        `<input id="jobPostingApplication_workHistory_2_title"></form>`,
    );
    await page.fill([
      { key: `id:${TITLE}`, value: 'Director' },
      { key: `id:${TITLE.replace('_0_', '_1_')}`, value: 'Analyst' },
    ]);
    expect(page.value(TITLE.replace('_0_', '_2_'))).toBe('Director');
    expect(page.value(TITLE.replace('_0_', '_3_'))).toBe('Analyst');
  });

  it('страна находится и под другим своим названием', async () => {
    const page = open(
      `<form id="application-form"><label for="c">Country</label><select id="c">` +
        `<option value="">-</option><option value="ru">Russian Federation</option></select></form>`,
    );
    expect(await page.fill([{ key: 'id:c', value: 'Russia' }])).toEqual({ 'id:c': 'set' });
    expect(page.value('c')).toBe('ru');
  });
});
