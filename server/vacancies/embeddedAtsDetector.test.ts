import { describe, expect, it } from 'vitest';
import { detectEmbeddedAts } from './embeddedAtsDetector';

/** Фрагменты сняты с пустых сайтов компаний на проде 10.11 (B628). */
describe('B628 — доски ATS по адресам на странице', () => {
  it.each([
    ['https://3ap.bamboohr.com/careers', 'bamboohr', '3ap'],
    ['<script src="https://aflacni.bamboohr.com/js/embed.js"></script>', 'bamboohr', 'aflacni'],
    ['<a href="https://approvalmax.teamtailor.com/jobs">', 'teamtailor', 'approvalmax'],
    ['https://accurids-gmbh.jobs.personio.com/xml?language=en', 'personio', 'accurids-gmbh'],
    ['https://agile-robots-se.jobs.personio.de/?language=en', 'personio', 'agile-robots-se'],
    ['https://jobs-aligntech.pinpointhq.com', 'pinpoint', 'jobs-aligntech'],
    ['https://careers.smartrecruiters.com/AnalysysMason1', 'smartrecruiters', 'AnalysysMason1'],
    [
      'https://api.smartrecruiters.com/v1/companies/ACCESA/postings/744000067914275',
      'smartrecruiters',
      'ACCESA',
    ],
  ])('%s → %s/%s', (html, provider, orgId) => {
    expect(detectEmbeddedAts(html)).toMatchObject({ provider, orgId });
  });

  it('Workday: локаль в пути не становится сайтом', () => {
    expect(detectEmbeddedAts('https://ag.wd3.myworkdayjobs.com/en-US/Airbus/job/x')).toMatchObject({
      provider: 'workday',
      orgId: 'ag/Airbus',
    });
  });

  it('служебные поддомены и упоминания без адреса доски не считаются', () => {
    expect(detectEmbeddedAts('https://app.teamtailor.com/companies/x/dashboard')).toBeNull();
    expect(detectEmbeddedAts('https://app.pinpointhq.com/rails/active_storage/x')).toBeNull();
    expect(detectEmbeddedAts('class="group-hover:text-teamtailor-pink" BambooHR')).toBeNull();
    expect(detectEmbeddedAts('https://www.bamboohr.com/')).toBeNull();
  });
});

/**
 * B761: на странице в 4 МБ (cinesa-uci.jobtrain.co.uk) обслуживание стояло по 55–73 с подряд:
 * три выражения начинались с повторяемого класса знаков имени хоста и на длинной строке
 * из букв и цифр перебирали её с каждой позиции.
 */
describe('B761 — длинная строка из знаков хоста не держит поток', () => {
  const RUN = 400_000;
  const longRuns = [
    ['буквы и цифры', '1234567890abcdef'.repeat(RUN / 16)],
    ['дефисы', 'a-'.repeat(RUN / 2)],
    ['точки', 'a.'.repeat(RUN / 2)],
    ['подчёркивания', 'a_'.repeat(RUN / 2)],
  ] as const;

  it.each(longRuns)('%s: страница без адреса доски разбирается быстро', (_name, run) => {
    const started = performance.now();
    expect(detectEmbeddedAts(run)).toBeNull();
    expect(performance.now() - started).toBeLessThan(1500);
  });

  it.each(longRuns)('%s: адрес доски после длинной строки находится', (_name, run) => {
    const started = performance.now();
    expect(detectEmbeddedAts(`${run}\n<a href="https://acme.recruitee.com/o/x">`)).toMatchObject({
      provider: 'recruitee',
      orgId: 'acme',
    });
    expect(performance.now() - started).toBeLessThan(1500);
  });

  it('HRSmart: хост берётся целиком, до адреса доски', () => {
    expect(
      detectEmbeddedAts('x https://jobs.acme.hrdepartment.com/hrsmart/ats/JobSearch/viewAll y'),
    ).toMatchObject({ provider: 'hrsmart', orgId: 'jobs.acme.hrdepartment.com' });
    expect(
      detectEmbeddedAts('https://acme.hrdepartment.com/hrsmart/ats/Posting/view/123'),
    ).toMatchObject({
      provider: 'hrsmart',
      orgId: 'acme.hrdepartment.com',
    });
    expect(detectEmbeddedAts('.hrdepartment.com/hrsmart/ats/Posting/view/123')).toBeNull();
    expect(detectEmbeddedAts('acme.hrdepartment.com/hrsmart/other')).toBeNull();
  });

  it('Emply: метка слева от «.career.emply.com», точка метку не продолжает', () => {
    expect(detectEmbeddedAts('https://acme-group.career.emply.com/')).toMatchObject({
      provider: 'emply',
      orgId: 'acme-group',
    });
    expect(detectEmbeddedAts('https://www.acme.career.emply.com/')).toMatchObject({
      provider: 'emply',
      orgId: 'acme',
    });
    expect(detectEmbeddedAts('.career.emply.com')).toBeNull();
  });

  it('Recruitee: поддомен и путь, служебные слуги отбрасываются, пустое первое вхождение пропускается', () => {
    expect(detectEmbeddedAts('https://acme_co.recruitee.com/')).toMatchObject({ orgId: 'acme_co' });
    expect(detectEmbeddedAts('https://recruitee.com/acme-co/jobs')).toMatchObject({
      orgId: 'acme-co',
    });
    expect(detectEmbeddedAts('recruitee.com recruitee.com/ x.recruitee.com')).toMatchObject({
      orgId: 'x',
    });
    expect(detectEmbeddedAts('https://careers.recruitee.com/')).toBeNull();
    expect(detectEmbeddedAts('https://api.recruitee.com/c/1')).toBeNull();
    expect(detectEmbeddedAts('see recruitee.com')).toBeNull();
  });

  it('Workable: поддомен слева от «.workable.com», служебные отбрасываются', () => {
    expect(detectEmbeddedAts('https://acme-co.workable.com/')).toMatchObject({ provider: 'workable', orgId: 'acme-co' });
    expect(detectEmbeddedAts('https://www.workable.com/')).toBeNull();
    expect(detectEmbeddedAts('.workable.com')).toBeNull();
  });
});
