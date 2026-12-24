import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { UnifiedVacancy } from '../domain/unifiedVacancy';
import { detailTextSourceFor, lateTextFamilies } from './detailTextSources';
import { readJobPostingMicrodata } from './freehire/jsonLdPosting';

const fixture = (name: string): string =>
  readFileSync(new URL(`./fixtures/fullText/${name}`, import.meta.url), 'utf8');

const card = (url: string): Pick<UnifiedVacancy, 'url'> => ({ url });

const read = (sourceId: string, payload: unknown): string =>
  detailTextSourceFor(sourceId)!.readText(payload);

afterEach(() => vi.unstubAllEnvs());

describe('SuccessFactors: весь блок описания (B911)', () => {
  const sourceId = 'ats-successfactors-careers.pitchblackcompany.com';
  const url =
    'https://careers.pitchblackcompany.com/rsp/job/Adelaide-Compositing-Artist-SA-5000/604340717/';

  it('доска без разметки описания: текст из блоков макета', () => {
    const [posting] = readJobPostingMicrodata(fixture('successfactors-layout.html'));
    expect(posting?.title).toBe('Compositing Artist');
    expect(posting?.description).toContain('Company Description');
    expect(posting?.description).toContain('Rising Sun Pictures');
    expect(posting!.description.length).toBeGreaterThan(1_500);
    expect(posting?.description).not.toContain('Apply now');
  });

  it('несколько блоков description читаются все, а не только первый', () => {
    const [posting] = readJobPostingMicrodata(fixture('successfactors-blocks.html'));
    const body = posting?.description ?? '';
    expect(body).toContain('Ihr Stellenangebot bei 50Hertz');
    expect(body).toContain('Dich elektrisiert');
    expect(body).toContain('Flexikompass');
  });

  it('дочитыватель берёт карточку только с хоста доски', () => {
    const source = detailTextSourceFor(sourceId)!;
    expect(source.detailUrl(sourceId, card(url))).toBe(url);
    expect(source.detailUrl(sourceId, card('https://evil.example.com/job/a/1/'))).toBeUndefined();
    expect(
      source.detailUrl(sourceId, card('https://careers.pitchblackcompany.com/search')),
    ).toBeUndefined();
    expect(source.detailUrl(sourceId, card(url.replace('.com/', '.com:8443/')))).toBeUndefined();
    expect(source.family?.id).toBe('ats-successfactors');
  });

  it('дочитыватель не выдаёт название за текст и не читает закрытую страницу', () => {
    const titleOnly =
      '<div class="jobDisplayShell" itemscope itemtype="http://schema.org/JobPosting">' +
      '<span itemprop="title">Clerk</span></div>';
    expect(read(sourceId, titleOnly)).toBe('');
    expect(read(sourceId, '<div class="jobDisplayShell"><p class="jobErrMsg">no</p></div>')).toBe(
      '',
    );
    expect(read(sourceId, fixture('successfactors-layout.html'))).toContain('Rising Sun');
  });
});

describe('SuccessFactors: защита от чужой страницы (B911)', () => {
  it('переадресации карточки проверяются на каждом шаге', () => {
    expect(detailTextSourceFor('ats-successfactors-jobs.acme.com')!.format).toBe('public');
  });

  it('тысячи незакрытых блоков не вешают разбор', () => {
    const page =
      '<div class="jobDisplayShell" itemscope itemtype="http://schema.org/JobPosting">' +
      '<span itemprop="title">Clerk</span>' +
      '<span class="jobdescription">'.repeat(20_000) +
      '<a '.repeat(20_000);
    const startedAt = performance.now();
    readJobPostingMicrodata(page);
    expect(performance.now() - startedAt).toBeLessThan(2_000);
  });

  it.each([
    ['атрибут повторён в незакрытом теге', `<a ${'class="jobdescription" '.repeat(20_000)}`],
    ['незакрытые теги того же имени', `<span class="jobdescription">${'<span '.repeat(40_000)}`],
    ['длинное имя тега', `<${'a-'.repeat(200_000)}`],
    ['страница у предела размера', `<span class="jobdescription">${'<span '.repeat(1_300_000)}`],
  ])('не виснет: %s', (_name, tail) => {
    const page =
      '<div class="jobDisplayShell" itemscope itemtype="http://schema.org/JobPosting">' +
      `<span itemprop="title">Clerk</span>${tail}`;
    const startedAt = performance.now();
    readJobPostingMicrodata(page);
    expect(performance.now() - startedAt).toBeLessThan(2_000);
  });
});

describe('ADP: карточка вакансии по номеру (B911)', () => {
  const sourceId = 'ats-adp-0fd7741c-bc9b-41f0-b885-05d0937dc2f6:19000101_000001';
  const url =
    'https://workforcenow.adp.com/mascsr/default/mdf/recruitment/recruitment.html?cid=0fd7741c-bc9b-41f0-b885-05d0937dc2f6&ccId=19000101_000001&jobId=9201321502203_77&lang=en_US';

  it('адрес карточки строится из публичной ссылки той же доски', () => {
    const source = detailTextSourceFor(sourceId)!;
    expect(source.detailUrl(sourceId, card(url))).toBe(
      'https://workforcenow.adp.com/mascsr/default/careercenter/public/events/staffing/v1/job-requisitions/9201321502203_77?cid=0fd7741c-bc9b-41f0-b885-05d0937dc2f6&ccId=19000101_000001&lang=en_US&locale=en_US',
    );
    expect(source.detailUrl(sourceId, card(url.replace('0fd7741c', 'ffffffff')))).toBeUndefined();
    expect(
      source.detailUrl(sourceId, card(url.replace('workforcenow.adp.com', 'evil.com'))),
    ).toBeUndefined();
    expect(source.family).toMatchObject({ id: 'ats-adp', host: 'workforcenow.adp.com' });
  });

  it('читает requisitionDescription целиком', () => {
    const text = read(sourceId, JSON.parse(fixture('adp-card.json')));
    expect(text).toContain('99 Ranch Market');
    expect(text).toContain('E.E.O. employer');
    expect(read(sourceId, {})).toBe('');
  });

  it('MyJobs под этот чтец не попадает', () => {
    expect(detailTextSourceFor('ats-adpmyjobs-acme')).toBeUndefined();
  });
});

describe('Dayforce: шапка, описание и подвал, по умолчанию выключено (B911)', () => {
  const sourceId = 'ats-dayforce-kiddeglobal/candidateportal';
  const url = 'https://jobs.dayforcehcm.com/en-US/kiddeglobal/candidateportal/jobs/5747';

  it('без флага дочитывателя нет и очередь его не берёт', () => {
    expect(detailTextSourceFor(sourceId)).toBeUndefined();
    expect(lateTextFamilies()).not.toContain('ats-dayforce-');
  });

  it('с флагом читает все три части по публичной ссылке', () => {
    vi.stubEnv('OPENQAREER_DAYFORCE_CARDS', '1');
    const source = detailTextSourceFor(sourceId)!;
    expect(source.detailUrl(sourceId, card(url))).toBe(url);
    expect(source.detailUrl(sourceId, card(url.replace('kiddeglobal', 'czs')))).toBeUndefined();
    expect(lateTextFamilies()).toContain('ats-dayforce-');
    const text = source.readText(fixture('dayforce-card.html'));
    expect(text).toContain('The Next Level of Fire');
    expect(text).toContain('Ferramenteiro');
    expect(text).toContain('Compensation and Benefits');
    expect(source.readText('<html></html>')).toBe('');
  });
});

describe('площадки с поздним чтецом (B911)', () => {
  it('SuccessFactors и ADP стоят в проходе по площадкам', () => {
    expect(lateTextFamilies()).toEqual(expect.arrayContaining(['ats-successfactors-', 'ats-adp-']));
  });
});
