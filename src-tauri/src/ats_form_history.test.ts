// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { FILE_ENTRY as RESUME, info, open } from './ats_form_page';

const TITLE = 'jobPostingApplication_workHistory_0_title';
const KEY = `id:${TITLE}`;
const COMPANY = KEY.replace('_title', '_companyName');
const START = KEY.replace('_title', '_effectiveStart');
const ENTRIES = [
  { key: KEY, value: 'Director' },
  { key: COMPANY, value: 'Acme' },
  { key: START, value: '03/01/2020' },
  RESUME,
];
const WHEN = 'Mar 2020 – Present';
const ADD = '<button type="button">Add Employment History</button>';
const card = (position: number, total: number, words = 'Director | ACME', when = WHEN) =>
  `<div><b>${words}</b><span>${when}</span><button type="button" aria-label="Edit Employment History record ${position} of ${total}">e</button></div>`;

/** Разобрав файл, сайт заменяет поля прошлых работ тем, что в `inner`. */
const rewritten = (inner: string, more = '') =>
  `document.addEventListener('change', (event) => {
    if (event.target.type !== 'file') return;
    setTimeout(() => {
      const section = document.querySelector('[test-id="work-history"]');
      section.innerHTML = ${JSON.stringify(inner)};
      window.pressed = 0;
      ${more}
    }, 500);
  }, true);`;
const pressed = `section.querySelector('button').addEventListener('click', () => {
  window.pressed += 1;
  section.insertAdjacentHTML('beforeend', '<form><input id="${TITLE}"></form>');
});`;

describe('B1012: прошлые работы после разбора резюме', () => {
  it('сайт записал их карточками: поле не пропажа, а записанное', async () => {
    const page = open(info, rewritten(card(1, 1) + ADD, pressed));
    expect((await page.fill(ENTRIES))[KEY]).toBe('on_card');
    expect(page.window.eval('window.pressed')).toBe(0);
  }, 30_000);

  it('карточек меньше, чем спрошено работ: лишняя остаётся пропажей', async () => {
    const page = open(info, rewritten(card(1, 1)));
    const second = KEY.replace('_0_', '_1_');
    const results = await page.fill([...ENTRIES, { key: second, value: 'Analyst' }]);
    expect([results[KEY], results[second]]).toEqual(['on_card', 'field_missing']);
  }, 30_000);

  it.each([
    ['другая должность', 'Analyst | Acme'],
    ['другой работодатель', 'Director | Globex'],
    ['должность длиннее спрошенной', 'Deputy Director | Acme'],
    ['работодатель длиннее спрошенного', 'Director | Acme Holdings'],
  ])(
    'в карточке %s: запись не засчитывается',
    async (_, words) => {
      const page = open(info, rewritten(card(1, 1, words)));
      const results = await page.fill(ENTRIES);
      expect([results[KEY], results[COMPANY]]).toEqual(['field_missing', 'field_missing']);
    },
    30_000,
  );

  it('карточки идут в другом порядке: работа находится по словам', async () => {
    const page = open(info, rewritten(card(1, 2, 'Analyst | Globex') + card(2, 2)));
    const results = await page.fill(ENTRIES);
    expect([results[KEY], results[COMPANY]]).toEqual(['on_card', 'on_card']);
  }, 30_000);

  it.each([
    ['другой месяц', 'Apr 2020 – Present', 'field_missing'],
    ['другой год', 'Mar 2019 – Present', 'field_missing'],
    ['дата есть только у конца', 'Jan 2015 – Mar 2020', 'field_missing'],
    ['даты нет', '', 'field_missing'],
    ['числом', '3/2020 - Present', 'on_card'],
    ['один год', '2020 – Present', 'on_card'],
    ['полным месяцем', 'March 1, 2020 – Present', 'on_card'],
  ])(
    'дата начала сверяется отдельно: %s',
    async (_, when, start) => {
      const page = open(info, rewritten(card(1, 1, 'Director | Acme', when)));
      const results = await page.fill(ENTRIES);
      expect([results[KEY], results[START]]).toEqual(['on_card', start]);
    },
    30_000,
  );

  it('прочее спрошенное поле засчитывается, только когда оно видно на карточке', async () => {
    const city = KEY.replace('_title', '_city');
    const country = KEY.replace('_title', '_countryCode');
    const page = open(info, rewritten(card(1, 1, 'Director | Acme | Berlin')));
    const results = await page.fill([
      ...ENTRIES,
      { key: city, value: 'Berlin' },
      { key: country, value: 'Germany' },
    ]);
    expect([results[city], results[country]]).toEqual(['on_card', 'field_missing']);
  }, 30_000);

  it('раздел пуст: нажимается «Add Employment History», поле заполняется', async () => {
    const page = open(info, rewritten(ADD, pressed));
    expect((await page.fill(ENTRIES))[KEY]).toBe('set');
    expect(page.value(TITLE)).toBe('Director');
    expect(page.window.eval('window.pressed')).toBe(1);
  }, 30_000);

  it('в разделе есть что-то незнакомое: ничего не нажимается', async () => {
    const other = '<button type="button">Open</button>' + ADD;
    const page = open(info, rewritten(other, pressed));
    expect((await page.fill(ENTRIES))[KEY]).toBe('field_missing');
    expect(page.window.eval('window.pressed')).toBe(0);
  }, 30_000);

  it('в журнал уходят число карточек, кнопок и полей и test-id раздела, без значений', async () => {
    const inner = `<div test-id="work-history-card">${card(1, 1)}</div>`;
    const page = open(info, rewritten(inner));
    await page.fill(ENTRIES);
    expect(page.job().section).toEqual({
      cards: 1,
      buttons: 1,
      fields: 0,
      dates: 1,
      ids: ['work-history-card'],
    });
  }, 30_000);
});
