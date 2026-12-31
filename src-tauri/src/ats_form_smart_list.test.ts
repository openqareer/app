import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { JSDOM } from 'jsdom';
import { describe, expect, it } from 'vitest';

const source = readFileSync(join(__dirname, 'ats_form.js'), 'utf8');
const URL_OF = 'https://jobs.smartrecruiters.com/oneclick-ui/company/Acme/publication/1';
const CITIES = ['Berlin, State of Berlin, Germany', 'Berlin, NH, US'];

/**
 * B1012: список City формы SmartRecruiters, каким он был на живой странице. Строка с ролью лежит
 * в теневом дереве и пуста: текст приходит в неё через два `slot` и повторён в подсказке.
 * Поиск отвечает только на название города, а не на строку целиком.
 */
const PAGE = `<oc-oneclick-form-root><oc-oneclick-form>
  <spl-input id="city-host"></spl-input>
  <footer><button type="button" data-test="footer-next">Next</button></footer>
</oc-oneclick-form></oc-oneclick-form-root>`;

const SETUP = `(() => {
  const tree = (host, html) => {
    const root = host.attachShadow({ mode: 'open' });
    root.innerHTML = html;
    return root;
  };
  const host = tree(document.getElementById('city-host'),
    '<label for="city">City</label><input id="city" type="text" role="combobox" aria-controls="menu" aria-required="true"><div id="menu"></div>');
  const input = host.getElementById('city');
  const menu = host.getElementById('menu');
  input.addEventListener('input', () => {
    menu.replaceChildren();
    const typed = input.value;
    if (!typed || typed.includes(',')) return;
    for (const label of ${JSON.stringify(CITIES)}.filter((item) => item.startsWith(typed))) {
      const option = document.createElement('spl-select-option');
      menu.append(option);
      const item = tree(option, '<spl-dropdown-item><slot><spl-truncate></spl-truncate></slot></spl-dropdown-item>');
      const truncate = item.querySelector('spl-truncate');
      truncate.textContent = label;
      tree(truncate, '<span><slot></slot></span><span class="tooltip">' + label + '</span>');
      const row = tree(item.querySelector('spl-dropdown-item'), '<div role="option"><slot></slot></div>');
      row.querySelector('[role="option"]').addEventListener('click', () => {
        input.value = label;
        menu.replaceChildren();
      });
    }
    // Последней строкой площадка предлагает вписать город руками.
    const manual = document.createElement('spl-select-option');
    manual.setAttribute('value', 'goToManualLocationMode');
    menu.append(manual);
    tree(manual, '<div role="option">Cannot find your city? Click here to fill in manually</div>');
  });
})()`;

function open() {
  const { window } = new JSDOM(PAGE, { runScripts: 'outside-only', url: URL_OF });
  window.Element.prototype.getClientRects = () => [{}] as unknown as DOMRectList;
  window.eval(SETUP);
  const run = (op: string, arg: unknown = null) =>
    JSON.parse(
      window.eval(
        source
          .replace('__OQ_ATS_OP__', () => JSON.stringify(op))
          .replace('__OQ_ATS_ARG__', () => JSON.stringify(arg)),
      ) as string,
    );
  const done = async (op: string, arg: unknown) => {
    run(op, arg);
    for (let attempt = 0; attempt < 200; attempt += 1) {
      const job = run('job');
      if (job.done) return job.results;
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
    throw new Error('job_timeout');
  };
  const city = () =>
    (
      window.document
        .getElementById('city-host')!
        .shadowRoot!.getElementById('city') as HTMLInputElement
    ).value;
  return { run, done, city };
}

describe('список City на SmartRecruiters', () => {
  it('варианты читаются по названию города, каждый со своим текстом один раз', async () => {
    const { run, done } = open();
    expect(run('read', null).fields).toMatchObject([{ key: 'id:city', kind: 'combobox' }]);
    const read = await done('options', { requests: [{ key: 'id:city', query: 'Berlin' }] });
    expect(read['id:city']).toEqual(CITIES.map((label) => ({ value: label, label })));
  }, 30_000);

  it('выбранная кандидатом строка ставится, хотя поиск отвечает только на название', async () => {
    const { done, city } = open();
    const filled = await done('fill', { entries: [{ key: 'id:city', value: CITIES[0] }] });
    expect(filled).toEqual({ 'id:city': 'set' });
    expect(city()).toBe(CITIES[0]);
  }, 30_000);

  it('голое название за строку списка не принимается', async () => {
    const { done, city } = open();
    const filled = await done('fill', { entries: [{ key: 'id:city', value: 'Berlin' }] });
    expect(filled).toEqual({ 'id:city': 'option_missing' });
    expect(city()).toBe('');
  }, 30_000);
});
