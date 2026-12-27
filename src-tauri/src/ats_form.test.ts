import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { JSDOM } from 'jsdom';

const source = readFileSync(join(__dirname, 'ats_form.js'), 'utf8')
  .replace('__OQ_ATS_OP__', '"read"')
  .replace('__OQ_ATS_ARG__', 'null');

function read(html: string, readyState: DocumentReadyState, status = 200) {
  const dom = new JSDOM(html, {
    runScripts: 'outside-only',
    url: 'https://job-boards.greenhouse.io/acme/jobs/1',
  });
  Object.defineProperty(dom.window.document, 'readyState', { value: readyState });
  // В jsdom размеров нет: видимым считается всё, у чего они заданы.
  dom.window.Element.prototype.getClientRects = () => [{}] as unknown as DOMRectList;
  dom.window.Element.prototype.getBoundingClientRect = () =>
    ({ width: 10, height: 10, top: 0, bottom: 10 }) as DOMRect;
  // Ответ той же страницы приходит к следующему чтению.
  dom.window.fetch = (() => ({
    then: (done: (answer: { status: number }) => void) => done({ status }),
  })) as never;
  dom.window.eval(source);
  return JSON.parse(dom.window.eval(source) as string) as { state: string; loaded?: boolean };
}

describe('чтение формы работодателя', () => {
  it('страница без формы говорит, догрузилась ли она', () => {
    const half = '<main><h1>VP of Engineering</h1></main>';
    expect(read(half, 'loading')).toMatchObject({ state: 'form_missing', loaded: false });
    expect(read(half, 'complete')).toMatchObject({ state: 'form_missing', loaded: true });
  });

  const PLAIN = '<main><h1>VP of Engineering</h1></main>';
  it.each([
    ['ответ 404', PLAIN, 404],
    ['ответ 410', PLAIN, 410],
    ['надпись площадки', '<h1>This job is no longer available.</h1>', 200],
    ['надпись Greenhouse', '<h2>The job you are looking for is no longer open.</h2>', 200],
    ['«не найдена» со ссылкой на список вакансий площадки', '<h1>Job not found</h1><a href="/acme">View all open positions</a>', 200],
  ])('вакансия закрыта: %s', (_name, html, status) => {
    expect(read(html, 'complete', status).state).toBe('vacancy_closed');
  });

  it.each([
    ['отказ 403', PLAIN, 403],
    ['сбой площадки', PLAIN, 503],
    ['просто нет формы', PLAIN, 200],
    ['слова о закрытии в описании', `${PLAIN}<p>This job is closed on Sundays</p>`, 200],
    ['проверка', '<iframe src="https://challenges.cloudflare.com/x"></iframe>', 404],
    ['«не найдена» без второго признака', '<h1>Job not found</h1><a href="/">Home</a>', 200],
    ['отказ с теми же словами', '<h1>Job not found</h1><a href="/acme">Jobs</a>', 403],
    ['отказ со словами о закрытии', '<h1>This job is closed</h1>', 403],
    ['отказ SmartRecruiters', '<title>Attention Required! | Cloudflare</title><h1>Sorry, you have been blocked</h1>', 403],
    ['отказ Dayforce', '<h1>Service Temporarily Unavailable</h1>', 403],
    ['отказ Paycom', '<title>An Error has Occurred</title><h1>Access is not authorized from your current location</h1>', 200],
    ['пустой отказ', '', 403],
  ])('это ещё не закрытая вакансия: %s', (_name, html, status) => {
    expect(read(html, 'complete', status).state).toBe('form_missing');
  });

  it('страница ещё грузится или просит войти — о вакансии ничего не известно', () => {
    expect(read(PLAIN, 'loading', 404).state).toBe('form_missing');
    expect(read('<input type="password">', 'complete', 404).state).toBe('account_required');
  });
});
