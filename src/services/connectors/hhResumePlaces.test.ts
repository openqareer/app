import { describe, expect, it } from 'vitest';
import { parseHhResumeHtml } from './hhResumeParser';

/**
 * B868: страница резюме показывает первые три места, все лежат в её данных; приложение кладёт их
 * в страницу элементом `oq-resume-places` (`hh_page_state.rs`). Значения — вымышленные.
 */
const card = (employer: string, title: string, period: string, text: string) => `
  <div data-qa="profile-experience-company-card">
    <div data-qa="cell-left-side"><div>${employer}</div><div>2 года</div></div>
    <ol data-qa="magritte-stepper"><li data-qa="magritte-stepper-step">
      <div data-qa="magritte-stepper-step-content">
        <div>${title}</div><div>${period}</div><div><span>${text}</span></div>
      </div>
    </li></ol>
  </div>`;
const stated = (
  companyName: string,
  position: string,
  startDate: string,
  endDate: string,
  description: string,
) => ({ companyName, position, startDate, endDate, description });

const SHOWN = [
  card(
    'ООО «Верфь»',
    'Директор',
    'Апрель 2023 — по настоящее время',
    'Вёл &quot;док&quot;.<br>Сдал 3 судна.',
  ),
  card('Банк «Пример»', 'CTO', 'Март 2020 — Апрель 2023', 'Команда 40 человек.'),
  card('Acme', 'Руководитель', 'Октябрь 2019 — Март 2020', 'Запустил склад.'),
];
const ALL = [
  stated('ООО «Верфь»', 'Директор', '2023-04-01', '', 'Вёл "док".\nСдал 3 судна.'),
  stated('Банк «Пример»', 'CTO', '2020-03-01', '2023-04-01', 'Команда 40 человек.\n'),
  stated('Acme', 'Руководитель', '2019-10-01', '2020-03-01', 'Запустил склад.'),
  stated('Мастерская', 'Основатель', '2016-07-01', '2019-10-01', 'Открыл две точки.'),
];
const page = (cards: string[], places?: unknown) =>
  `<main><div data-qa="resume-list-card-experience">${cards.join('')}</div>${
    places === undefined
      ? ''
      : `<pre data-qa="oq-resume-places">${encodeURIComponent(JSON.stringify(places))}</pre>`
  }</main>`;
const read = (html: string) => parseHhResumeHtml(html, 'https://hh.ru/resume/a');

describe('все места резюме hh.ru (B868)', () => {
  it('добавляет скрытое место из данных страницы и помечает чтение полным', () => {
    const parsed = read(page(SHOWN, ALL));
    expect(parsed.experience.map((place) => place.employer)).toEqual([
      'ООО «Верфь»',
      'Банк «Пример»',
      'Acme',
      'Мастерская',
    ]);
    expect(parsed.experience[3]).toEqual({
      title: 'Основатель',
      employer: 'Мастерская',
      startDate: 'Июль 2016',
      endDate: 'Октябрь 2019',
      current: false,
      responsibilities: ['Открыл две точки.'],
      achievements: [],
    });
    expect(parsed.experienceComplete).toBe(true);
    expect(parsed.rawText).toContain('Открыл две точки.');
  });

  it('пишет срок скрытого места на языке страницы и без конца у текущего', () => {
    const jobs = ['Acme', 'Bank', 'Depot'];
    const english = jobs.map((name) => card(name, 'Lead', 'April 2023 — present', 'Built it.'));
    const parsed = read(
      page(english, [
        ...jobs.map((name) => stated(name, 'Lead', '2023-04-01', '', 'Built it.')),
        stated('Shop', 'Owner', '2016-07-01', '', 'Ran it.'),
      ]),
    );
    expect(parsed.experience[3]).toMatchObject({ startDate: 'July 2016', current: true });
    expect(parsed.experience[3]?.endDate).toBeUndefined();
  });

  it.each([1, 2, 3])('без данных страницы чтение неполное: показано мест %i', (count) => {
    const parsed = read(page(SHOWN.slice(0, count)));
    expect(parsed.experience).toHaveLength(count);
    expect(parsed.experienceComplete).toBe(false);
  });

  it('видно меньше трёх: в данных должно быть ровно столько же', () => {
    const parsed = read(page(SHOWN.slice(0, 2), ALL.slice(0, 3)));
    expect(parsed.experience).toHaveLength(2);
    expect(parsed.experienceComplete).toBe(false);
    expect(read(page(SHOWN.slice(0, 2), ALL.slice(0, 2))).experienceComplete).toBe(true);
  });

  it('число не сходится: в данных мест меньше показанных', () => {
    const parsed = read(page(SHOWN, ALL.slice(0, 2)));
    expect(parsed.experience).toHaveLength(3);
    expect(parsed.experienceComplete).toBe(false);
  });

  it('показанные сверяются с первыми в данных, а не с любыми', () => {
    const shifted = [ALL[3]!, ...ALL.slice(0, 3)];
    const parsed = read(page(SHOWN, shifted));
    expect(parsed.experience).toHaveLength(3);
    expect(parsed.experienceComplete).toBe(false);
  });

  it('другой текст показанного места — чтение неполное, скрытое не добавляется', () => {
    const other = [{ ...ALL[0]!, description: 'Другой текст.' }, ...ALL.slice(1)];
    const parsed = read(page(SHOWN, other));
    expect(parsed.experience).toHaveLength(3);
    expect(parsed.experienceComplete).toBe(false);
  });

  it('резюме без мест: в данных пусто и на странице пусто', () => {
    expect(read(page([], [])).experienceComplete).toBe(true);
  });

  it('в данных места есть, а на странице ни одного — чтение неполное', () => {
    const parsed = read(page([], ALL));
    expect(parsed.experience).toHaveLength(0);
    expect(parsed.experienceComplete).toBe(false);
  });

  it('испорченные данные страницы не роняют разбор', () => {
    const broken = page(SHOWN).replace(
      '</main>',
      '<pre data-qa="oq-resume-places">%%</pre></main>',
    );
    expect(read(broken).experienceComplete).toBe(false);
  });
});
