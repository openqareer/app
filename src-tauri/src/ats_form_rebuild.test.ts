// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { FILE_ENTRY as RESUME, info, open } from './ats_form_page';

const FIRST = 'jobPostingApplication_personalInfo_firstName';
const TITLE = 'jobPostingApplication_workHistory_0_title';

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

describe('B1012: вариант списка без апострофа и мягкого знака', () => {
  const pick = async (value: string, options: readonly string[]) => {
    const page = open(
      `<form id="application-form"><label for="r">Region</label><select id="r">` +
        `<option value=""></option>${options.map((one, at) => `<option value="${at}">${one}</option>`).join('')}` +
        `</select></form>`,
    );
    const results = await page.fill([{ key: 'id:r', value }]);
    return [results['id:r'], page.value('r')];
  };

  it.each([
    ['Moskovskaya oblast', "Moskovskaya oblast'"],
    ['Тверская област', 'Тверская область'],
  ])('%s находит свою строку', async (value, row) => {
    expect(await pick(value, ['Altay', row])).toEqual(['set', '1']);
  });

  it('две похожие строки: ничего не выбирается', async () => {
    expect(await pick('Oblast', ["Oblast'", 'Oblast’'])).toEqual(['option_missing', '']);
  });
});
