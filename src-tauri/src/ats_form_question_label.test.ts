// @vitest-environment node
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { JSDOM } from 'jsdom';
import { describe, expect, it } from 'vitest';

const source = readFileSync(join(__dirname, 'ats_form.js'), 'utf8');

/** Поле, как его рисует компонент: сам input лежит в двух теневых деревьях. */
const field = (id: string, attributes = '') =>
  `<spl-autocomplete id="${id}" required ${attributes}><template data-shadow><spl-input id="${id}">` +
  `<template data-shadow><input id="${id}" role="combobox" aria-required="true">` +
  `</template></spl-input></template></spl-autocomplete>`;

type Read = { label: string; unread?: boolean; around?: string[]; parts?: string[] };
function read(questions: string, setup?: (scope: Document) => void): Read[] {
  const dom = new JSDOM(
    `<oc-oneclick-form-root><oc-oneclick-form><div><h3>Screening questions</h3>${questions}</div>` +
      `<button data-test="footer-submit">Send</button></oc-oneclick-form></oc-oneclick-form-root>`,
    { runScripts: 'outside-only', url: 'https://jobs.smartrecruiters.com/acme' },
  );
  const { window } = dom;
  const attach = (scope: ParentNode): void => {
    for (const template of scope.querySelectorAll<HTMLTemplateElement>('template[data-shadow]')) {
      const root = (template.parentElement as Element).attachShadow({ mode: 'open' });
      root.append(template.content.cloneNode(true));
      template.remove();
      attach(root);
    }
  };
  attach(window.document);
  setup?.(window.document);
  window.Element.prototype.getClientRects = () => [{}] as never;
  window.Element.prototype.getBoundingClientRect = () =>
    ({ width: 10, height: 10, top: 0, bottom: 10 }) as never;
  const out = window.eval(
    source.replace('__OQ_ATS_OP__', '"read"').replace('__OQ_ATS_ARG__', 'null'),
  ) as string;
  return JSON.parse(out).fields;
}

describe('B1012: подпись вопроса SmartRecruiters', () => {
  it('берётся из атрибута label самого компонента', () => {
    expect(read(field('question_a', 'label="Notice period"'))[0]?.label).toBe('Notice period');
  });

  it('берётся из текста перед компонентом в его блоке', () => {
    const html = `<oc-question><div><p>Are you able to work from Lisbon?</p>${field('question_a')}</div></oc-question>`;
    expect(read(html)[0]?.label).toBe('Are you able to work from Lisbon?');
  });

  it('берётся по aria-labelledby, стоящему на компоненте', () => {
    const html = `<div><span id="t">Your ethnicity</span></div><div>${field('question_a', 'aria-labelledby="t"')}</div>`;
    expect(read(html)[0]?.label).toBe('Your ethnicity');
  });

  it('не берётся из заголовка раздела и из соседнего вопроса; видно устройство вокруг', () => {
    const fields = read(
      `<oc-question><p>First</p>${field('question_a')}</oc-question>` +
        `<oc-question>${field('question_b')}</oc-question>`,
    );
    expect(fields.map((one) => one.label)).toEqual(['First', '']);
    expect(fields[1]?.around?.join(' ')).toContain('spl-autocomplete');
  });

  it('текст рядом помечен: за кандидата по нему не соглашаются и не подписывают', () => {
    const html = `<div><p>I agree to the processing of my data</p>${field('question_a')}</div>`;
    expect(read(html)[0]?.unread).toBe(true);
    expect(read(field('question_a', 'label="Notice period"'))[0]?.unread).toBe(false);
  });

  const label = (html: string) => read(html)[0]?.label;

  it('текст стоит снаружи теневого дерева, в котором лежит компонент', () => {
    const html =
      `<div><p>Are you able to work from Lisbon?</p><sr-question><template data-shadow>` +
      `${field('question_a')}</template></sr-question></div>`;
    expect(label(html)).toBe('Are you able to work from Lisbon?');
  });

  it('свой выпадающий список с поиском не считается соседним полем', () => {
    const html =
      `<div><p>Notice period?</p>${field('question_a')}<spl-dropdown><template data-shadow>` +
      `<spl-dropdown-search><template data-shadow><input type="search"></template>` +
      `</spl-dropdown-search></template></spl-dropdown></div>`;
    expect(label(html)).toBe('Notice period?');
  });

  it('вопрос нарисован заголовком; заголовок без вопроса подписью не становится', () => {
    expect(label(`<div><h4>Do you need a visa?</h4>${field('question_a')}</div>`)).toBe(
      'Do you need a visa?',
    );
    expect(label(`<div><h4>Additional</h4>${field('question_a')}</div>`)).toBe('');
  });

  it('подпись стоит на внешнем компоненте с другим id', () => {
    const html =
      `<spl-form-field label="Notice period"><template data-shadow>${field('question_a')}` +
      `</template></spl-form-field>`;
    expect(label(html)).toBe('Notice period');
  });

  it('признаки поля без подписи называют соседей и ничего из их текста', () => {
    const html =
      `<oc-question><p>First</p>${field('question_a')}</oc-question>` +
      `<oc-question><h5></h5><span></span>${field('question_b')}</oc-question>`;
    const said = read(html)[1]?.around?.join(' ') ?? '';
    expect(said).toContain('<span,h5');
    expect(said).not.toContain('First');
  });

  it('галочке текст рядом не подпись', () => {
    const html =
      `<div><p>I agree to everything</p><spl-checkbox id="c"><template data-shadow>` +
      `<input id="c" type="checkbox"></template></spl-checkbox></div>`;
    expect(read(html)[0]?.label).toBe('');
  });
});

/** Цепочка из журнала Endava: sr-question-field-* → sr-question-custom-form-field → div[slot] → компонент. */
const question = (id: string, words = '', attributes = '') =>
  `<sr-question-custom-form-field ${attributes}><template data-shadow><span>${words}</span>` +
  `<div slot="control"><div><div data-test="x">${field(id)}</div></div></div></template>` +
  `</sr-question-custom-form-field>`;
const group = (kind: string, inner: string) =>
  `<sr-question-field-${kind} name="${kind}"><template data-shadow>${inner}</template>` +
  `</sr-question-field-${kind}>`;
/** Слова, которые компонент рисует в собственном теневом дереве. */
const drawn = (words: string) => `<spl-text><template data-shadow>${words}</template></spl-text>`;

describe('B1012: вопросы sr-question-* на второй странице', () => {
  it('у каждого из двух списков своя подпись из его собственного места', () => {
    const fields = read(
      group('eeo', question('gender', drawn('Gender')) + question('ethnicity', drawn('Ethnicity'))),
    );
    expect(fields.map((one) => one.label)).toEqual(['Gender', 'Ethnicity']);
  });

  it.each([
    ['атрибут', 'label="Language"', undefined],
    ['свойство label', '', { label: 'Language' }],
    ['свойство question.label', '', { question: { label: 'Language' } }],
  ])('подпись на sr-question-custom-form-field: %s', (_, attributes, property) => {
    const fields = read(group('languages', question('lang', '', attributes)), (page) => {
      const outer = page.querySelector('sr-question-field-languages')!.shadowRoot!;
      Object.assign(outer.querySelector('sr-question-custom-form-field')!, property ?? {});
    });
    expect(fields[0]?.label).toBe('Language');
  });

  it('подпись стоит в слоте подписи', () => {
    const html = group(
      'languages',
      `<sr-question-custom-form-field><span slot="label-content">${drawn('Language')}</span>` +
        `<template data-shadow><slot name="label-content"></slot><div>${field('lang')}</div></template>` +
        `</sr-question-custom-form-field>`,
    );
    expect(read(html)[0]?.label).toBe('Language');
  });

  it('подписи нет: названы свойства и слоты компонента, без их значений', () => {
    const fields = read(
      group('eeo', question('gender') + question('race', 'Ethnicity')),
      (page) => {
        const outer = page.querySelector('sr-question-field-eeo')!.shadowRoot!;
        Object.assign(outer.querySelector('sr-question-custom-form-field')!, { secret: 'Anna' });
      },
    );
    expect(fields.map((one) => one.label)).toEqual(['', 'Ethnicity']);
    const parts = fields[0]?.parts?.join(' ') ?? '';
    expect(parts).toContain('sr-question-custom-form-field p:secret s:control');
    expect(parts).not.toContain('Anna');
  });

  it('подпись не на самом поле помечена: по ней за кандидата не соглашаются', () => {
    const consent = question('consent', drawn('I agree to the processing of my data'));
    const held = question('lang', '', 'label="Language"');
    const fields = read(group('languages', consent + held));
    expect(fields.map((one) => one.unread)).toEqual([true, true]);
    expect(read(group('languages', field('own', 'label="Language"')))[0]?.unread).toBe(false);
  });
});
