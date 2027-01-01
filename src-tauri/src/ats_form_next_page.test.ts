// @vitest-environment node
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { JSDOM } from 'jsdom';
import { describe, expect, it } from 'vitest';

const source = readFileSync(join(__dirname, 'ats_form.js'), 'utf8');
const input = (id: string, extra = '') =>
  `<label for="${id}">${id}</label><input id="${id}" type="text" ${extra}>`;

/** Что «moved» говорит о странице, когда до нажатия на ней были поля `before`. */
function moved(body: string, before: readonly string[]): string {
  const dom = new JSDOM(`<form>${body}<button type="submit">Submit</button></form>`, {
    runScripts: 'outside-only',
    url: 'https://jobs.example.com/acme',
  });
  const { window } = dom;
  window.Element.prototype.getClientRects = () => [{}] as never;
  window.Element.prototype.getBoundingClientRect = () =>
    ({ width: 10, height: 10, top: 0, bottom: 10 }) as never;
  const signature = `/acme|${before.map((id) => `id:${id}`).join('|')}`;
  const out = window.eval(
    source
      .replace('__OQ_ATS_OP__', '"moved"')
      .replace('__OQ_ATS_ARG__', JSON.stringify({ signature })),
  ) as string;
  return JSON.parse(out).state;
}

describe('B1012: новая страница анкеты', () => {
  it('прежние поля ушли, пришли новые: это новая страница', () => {
    expect(moved(input('why') + input('when'), ['name', 'email'])).toBe('moved');
  });

  it('одно прежнее поле осталось рядом с новым: тоже новая страница', () => {
    expect(moved(input('name') + input('why'), ['name', 'email'])).toBe('moved');
  });

  it('все прежние поля на месте, добавились новые: страница ещё не сменилась', () => {
    expect(moved(input('name') + input('email') + input('why'), ['name', 'email'])).toBe('grown');
  });

  it('выросшая страница с отмеченным полем: это отказ, а не новая страница', () => {
    const body = input('name') + input('email', 'aria-invalid="true"') + input('why');
    expect(moved(body, ['name', 'email'])).toBe('invalid');
  });
});
